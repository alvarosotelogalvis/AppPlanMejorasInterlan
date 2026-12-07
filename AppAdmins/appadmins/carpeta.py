"""Lectura de los PlanM de la carpeta de planes (ADR-0013, ADR-0014, ADR-0015, ADR-0031).

Fuente intercambiable: `FuenteCarpeta` lee la carpeta sincronizada con OneDrive (desarrollo y
mientras TI entrega el permiso de Graph); `Sites.Selected` con Graph llega en la iteración 4.
Los archivos nunca se modifican.
"""
from __future__ import annotations

import hashlib
import json
import re
import threading
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

from jsonschema import Draft202012Validator

ESQUEMA = Path(__file__).resolve().parents[2] / "shared" / "esquemas" / "plan-publicado.schema.json"
RX_ARCHIVO = re.compile(r"^PlanM-.+\.json$", re.IGNORECASE)
MAX_BYTES = 8 * 1024 * 1024


def clave_cliente(nombre: str) -> str:
    """Clave para agrupar los PlanM de un cliente: sin tildes, mayúsculas, espacios ni signos."""
    sin_tildes = unicodedata.normalize("NFKD", nombre or "").encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]", "", sin_tildes.lower())


def id_cliente(nombre: str) -> str:
    """Identificador legible para la URL: «Cliente de Prueba Ñandú» → «cliente-de-prueba-nandu»."""
    sin_tildes = unicodedata.normalize("NFKD", nombre or "").encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", sin_tildes.lower()).strip("-")[:40] or "cliente"


def hash_canonico(obj: dict) -> str:
    """Misma regla que AppTecnicos (nucleo.js): JSON con claves ordenadas, sin espacios, UTF-8."""
    sin = {k: v for k, v in obj.items() if k != "integridad"}
    texto = json.dumps(sin, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()


@dataclass
class PlanM:
    archivo: str
    hash_archivo: str
    valido: bool
    error: str | None = None
    datos: dict | None = field(default=None, repr=False)

    @property
    def meta(self) -> dict:
        return (self.datos or {}).get("meta") or {}

    @property
    def solucion(self) -> str:
        return self.meta.get("solucion", "")

    @property
    def cliente(self) -> str:
        return self.meta.get("cliente", "")

    @property
    def clave(self) -> str:
        return clave_cliente(self.cliente)

    @property
    def generado(self) -> str:
        return (self.datos or {}).get("generadoEn", "")

    def resumen(self) -> dict:
        return {
            "archivo": self.archivo, "valido": self.valido, "error": self.error,
            "solucion": self.solucion, "solucionNombre": self.meta.get("solucionNombre", ""),
            "cliente": self.cliente, "tecnico": self.meta.get("tecnico", ""), "generadoEn": self.generado,
            "hash": self.hash_archivo,
        }


_validador = None


def validar(nombre: str, crudo: bytes) -> PlanM:
    """Valida un PlanM (formato y firma de integridad). Sirve para la carpeta local y para Graph."""
    global _validador
    if _validador is None:
        esquema = json.loads(ESQUEMA.read_text(encoding="utf-8"))
        _validador = Draft202012Validator(esquema, format_checker=Draft202012Validator.FORMAT_CHECKER)
    h = hashlib.sha256(crudo).hexdigest()
    if len(crudo) > MAX_BYTES:
        return PlanM(nombre, h, False, "El archivo supera 8 MB.")
    try:
        datos = json.loads(crudo.decode("utf-8-sig"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return PlanM(nombre, h, False, "No es un JSON válido.")
    errores = sorted(_validador.iter_errors(datos), key=lambda e: list(e.absolute_path))
    if errores:
        e = errores[0]
        ruta = "/".join(map(str, e.absolute_path)) or "(raíz)"
        return PlanM(nombre, h, False, f"No cumple el formato del plan: {ruta}: {e.message[:160]}", datos)
    if datos["integridad"]["hash"] != hash_canonico(datos):
        return PlanM(nombre, h, False, "La firma de integridad no coincide: el archivo se modificó fuera de la app.", datos)
    return PlanM(nombre, h, True, None, datos)


class FuenteCarpeta:
    """Lee los PlanM de una carpeta local. Guarda en memoria lo ya leído (por tamaño y fecha)."""

    def __init__(self, ruta: str | None):
        self.ruta = Path(ruta) if ruta else None
        self._cache: dict[str, tuple[tuple[int, int], PlanM]] = {}
        self._lock = threading.Lock()

    @property
    def configurada(self) -> bool:
        return bool(self.ruta) and self.ruta.is_dir()

    def _leer(self, p: Path) -> PlanM:
        return validar(p.name, p.read_bytes())

    def listar(self) -> list[PlanM]:
        if not self.configurada:
            return []
        res = []
        with self._lock:
            vistos = set()
            for p in sorted(self.ruta.iterdir()):
                if not p.is_file() or not RX_ARCHIVO.match(p.name):
                    continue
                st = p.stat()
                firma = (st.st_size, st.st_mtime_ns)
                vistos.add(p.name)
                en_cache = self._cache.get(p.name)
                if not en_cache or en_cache[0] != firma:
                    try:
                        self._cache[p.name] = (firma, self._leer(p))
                    except OSError as e:  # archivo en sincronización o bloqueado
                        res.append(PlanM(p.name, "", False, f"No se pudo leer: {e.strerror or e}"))
                        continue
                res.append(self._cache[p.name][1])
            for n in set(self._cache) - vistos:
                del self._cache[n]
        return res

    def obtener(self, archivo: str) -> PlanM | None:
        return next((p for p in self.listar() if p.archivo == archivo), None)


def ultimos_por_solucion(planes: list[PlanM]) -> dict[str, PlanM]:
    """El PlanM válido más reciente de cada solución."""
    res: dict[str, PlanM] = {}
    for p in planes:
        if p.valido and (p.solucion not in res or p.generado > res[p.solucion].generado):
            res[p.solucion] = p
    return res
