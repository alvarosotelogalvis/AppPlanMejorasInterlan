"""Reglas de escritura de la vista Control, comprobadas en el servidor (ADR-0031).

Port de wPlan, wPlat, wRev, wAct/dAct y wMeta de la vista (static/control/app.js) y de las
transiciones de estado de su núcleo (canMove en nucleo.js). Si cambian allá, cambian aquí.
Las identidades son los nombres de las personas, como en la vista (usuario.nombre es único).
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass

RX_PLATAFORMA = re.compile(r"^[a-z0-9]{2,12}$")
RX_CLAVE_PLAN = re.compile(r"^([a-z0-9]{2,12}):([A-Z]{2,5}-\d{2,3})$")
RX_ID = re.compile(r"^[A-Za-z0-9_-]{2,40}$")
RX_FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")

SEV = {"crit", "high", "med", "low"}
FASES = {1, 2, 3}
DEC = {"pendiente", "aprobado", "diferido", "rechazado"}
ST = {"porprog", "prog", "ejec", "aplic", "verif", "rev"}
NEXT = {"porprog": ["prog"], "prog": ["ejec", "porprog"], "ejec": ["aplic", "rev", "prog"],
        "aplic": ["verif", "rev", "ejec"], "verif": ["rev"], "rev": ["prog", "ejec"]}
NEXT_OUT = {"porprog": [], "prog": ["porprog"], "ejec": ["rev"], "aplic": ["rev"], "verif": ["rev"], "rev": ["porprog"]}
ST_L = {"porprog": "Por programar", "prog": "Programado", "ejec": "En ejecución", "aplic": "Aplicado",
        "verif": "Verificado", "rev": "Revertido"}
# Etapas del assessment y quién las gestiona (STAGES de nucleo.js)
ETAPAS = [("plan", "analista", "Planeación"), ("lev", "analista", "Levantamiento"),
          ("ana", "analista", "Análisis y línea base"), ("pm", "analista", "Planes de mejora"),
          ("qa", "csm", "Control de calidad CSM"), ("ent", "csm", "Entrega oficial"),
          ("dec", "admin", "Decisión del cliente"), ("eje", "analista", "Ejecución y seguimiento"),
          ("cie", "admin", "Cierre")]
CAMPOS_PLATAFORMA_JEFE = ["id", "name", "short", "vendor", "kind", "color", "official", "analyst", "csm", "admin", "planm"]
CAMPOS_PLAN_ADMIN = ["decision", "decDate", "decHist", "decRef", "verifDate", "verifBy", "evidence"]
CAMPOS_RESPUESTA = {"response", "respBy", "respDate", "updatedAt", "updatedBy"}
MAX_DOC = 256 * 1024


class Denegado(Exception):
    """Escritura no permitida: el mensaje se muestra al usuario (403)."""


class Invalido(Exception):
    """Documento con formato no válido (400)."""


def _j(v) -> str:
    return json.dumps(v, sort_keys=True, ensure_ascii=False)


def cambiados(a: dict | None, b: dict | None, claves) -> list[str]:
    a, b = a or {}, b or {}
    return [k for k in claves if _j(a.get(k)) != _j(b.get(k))]


@dataclass
class Contexto:
    nombre: str
    rol: str
    plataformas: dict  # id → documento de la plataforma (todas las del cliente)

    # --- roles por plataforma (como en la vista) ---
    @property
    def es_jefe(self) -> bool:
        """Administrador (ADR-0038): hace todo lo que antes hacía la jefatura y cada rol de la plataforma."""
        return self.rol == "administrador"

    def plat(self, pid) -> dict | None:
        return self.plataformas.get(pid)

    def es_csm_de(self, pid) -> bool:
        p = self.plat(pid)
        return self.es_jefe or (self.rol == "csm" and bool(p) and p.get("csm") == self.nombre)

    def es_analista_de(self, pid) -> bool:
        return self.es_jefe

    def es_admin_de(self, pid) -> bool:
        p = self.plat(pid)
        return self.es_jefe or (self.rol == "admin" and bool(p) and p.get("admin") == self.nombre)

    def puede_ejecutar(self, pid) -> bool:
        return self.es_analista_de(pid) or self.es_admin_de(pid)

    def puede_trabajar(self, pid) -> bool:
        return self.es_csm_de(pid) or self.es_analista_de(pid) or self.es_admin_de(pid)

    def nombre_plat(self, pid) -> str:
        p = self.plat(pid)
        return (p or {}).get("short") or str(pid)


# ---------------------------------------------------------------- validación de formato
def _fecha_ok(v) -> bool:
    return v is None or (isinstance(v, str) and bool(RX_FECHA.match(v)))


def validar_formato(col: str, doc_id: str, doc, cliente_plataformas: dict) -> None:
    if not isinstance(doc, dict):
        raise Invalido("El documento debe ser un objeto JSON.")
    if len(_j(doc).encode()) > MAX_DOC:
        raise Invalido("El documento supera el tamaño permitido.")
    if col == "platforms":
        if not RX_PLATAFORMA.match(doc_id) or doc.get("id") != doc_id:
            raise Invalido("Identificador de plataforma no válido.")
        if not isinstance(doc.get("stages"), dict):
            raise Invalido("La plataforma no tiene etapas válidas.")
    elif col == "plans":
        m = RX_CLAVE_PLAN.match(doc.get("key") or "")
        if not m or doc_id != doc["key"].replace(":", "~") or doc.get("platform") != m.group(1) or doc.get("code") != m.group(2):
            raise Invalido("Clave de plan no válida para la plataforma.")
        if doc.get("platform") not in cliente_plataformas:
            raise Invalido("La plataforma del plan no existe.")
        if doc.get("sev") not in SEV or doc.get("state") not in ST or doc.get("decision") not in DEC or doc.get("phase") not in FASES:
            raise Invalido("Prioridad, estado, decisión o fase no válidos.")
        if not isinstance(doc.get("title"), str) or not doc["title"].strip() or len(doc["title"]) > 200:
            raise Invalido("Título no válido.")
        pasos = doc.get("steps")
        if not isinstance(pasos, list) or any(not isinstance(s, dict) or not isinstance(s.get("t"), str)
                                              or not isinstance(s.get("done"), bool) or not _fecha_ok(s.get("doneDate"))
                                              for s in pasos):
            raise Invalido("Pasos no válidos.")
        for k in ("planStart", "planEnd", "doneDate", "verifDate", "revDate", "decDate"):
            if not _fecha_ok(doc.get(k)):
                raise Invalido(f"Fecha {k} no válida.")
    elif col in ("reviews", "acts", "audit"):
        if not RX_ID.match(doc_id) or doc.get("id") != doc_id:
            raise Invalido("Identificador no válido.")
        pid = doc.get("platform")
        if col != "audit" and pid not in cliente_plataformas:
            raise Invalido("La plataforma no existe.")
        if col == "audit" and pid is not None and pid not in cliente_plataformas:
            raise Invalido("La plataforma no existe.")
        if col == "acts":
            h = doc.get("hours")
            if not isinstance(h, (int, float)) or not (0 < h <= 12) or round(h * 4) != h * 4 or not _fecha_ok(doc.get("date")) or not doc.get("date"):
                raise Invalido("Horas o fecha no válidas.")
    elif col == "meta":
        if doc_id != "settings":
            raise Invalido("Solo existe meta/settings.")
    else:
        raise Invalido("Colección no válida.")


# ---------------------------------------------------------------- transiciones de estado
def _transicion(prev: dict, nuevo: dict) -> None:
    de, a = prev.get("state"), nuevo.get("state")
    if de == a:
        return
    if prev.get("decision") != "aprobado":
        if a not in NEXT_OUT.get(de, []):
            raise Denegado(f"El cliente no ha aprobado este punto: desde «{ST_L.get(de, de)}» no puede pasar a «{ST_L.get(a, a)}».")
    elif a not in NEXT.get(de, []):
        raise Denegado(f"No se puede pasar de «{ST_L.get(de, de)}» a «{ST_L.get(a, a)}».")
    if nuevo.get("decision") == "aprobado":
        if a == "prog" and (not nuevo.get("planStart") or not nuevo.get("planEnd")):
            raise Denegado("Defina las fechas de inicio y fin antes de programar.")
        if a == "prog" and not nuevo.get("owner"):
            raise Denegado("Asigne un responsable antes de programar.")
        if a == "ejec" and not nuevo.get("chg"):
            raise Denegado("Registre el número de control de cambios aprobado antes de ejecutar.")
        if a == "aplic" and any(not s.get("done") for s in nuevo.get("steps") or []):
            raise Denegado("Complete todos los pasos del plan de acción antes de marcarlo como aplicado.")
        if a == "verif" and not (nuevo.get("evidence") or "").strip():
            raise Denegado("Registre la evidencia de verificación en consola antes de marcarlo como verificado.")
    if a == "rev" and not nuevo.get("revDate"):
        raise Denegado("Indique el motivo y la fecha de la reversión.")


# ---------------------------------------------------------------- reglas por colección
def w_plan(ctx: Contexto, prev: dict | None, p: dict) -> None:
    pid = p["platform"]
    if prev and prev.get("platform") != pid:
        raise Denegado("No se puede cambiar la plataforma de un plan.")
    if not prev and not p.get("custom") and not ctx.es_jefe:
        raise Denegado("Solo se registran planes nuevos con el formulario de registro.")
    if not ctx.puede_ejecutar(pid):
        p_ = ctx.plat(pid) or {}
        raise Denegado(f"Los planes de {ctx.nombre_plat(pid)} los ejecutan {p_.get('analyst', 'el analista')} (analista) "
                       f"y {p_.get('admin', 'el administrador')} (administrador); la CSM hace seguimiento al assessment.")
    if not ctx.es_admin_de(pid):
        if prev and cambiados(prev, p, CAMPOS_PLAN_ADMIN):
            raise Denegado("La autorización del cliente y la aprobación final (verificado) las registra el administrador de la plataforma.")
        if not prev and (p.get("decision") != "pendiente" or p.get("state") != "porprog"):
            raise Denegado("Un plan nuevo inicia pendiente de decisión y por programar.")
    if p.get("state") == "verif" and (not prev or prev.get("state") != "verif"):
        if not ctx.es_admin_de(pid):
            raise Denegado("La aprobación final (verificado en consola) la registra el administrador de la plataforma.")
        if p.get("appliedBy") and p.get("appliedBy") == ctx.nombre:
            raise Denegado("Quien aplicó el cambio no puede verificarlo (separación de funciones).")
    if prev and not ctx.es_jefe:
        _transicion(prev, p)


def w_plat(ctx: Contexto, prev: dict | None, p: dict) -> None:
    pid = p["id"]
    if not prev:
        if not ctx.es_jefe:
            raise Denegado("Las plataformas se crean al importar los PlanM del cliente.")
        return
    if not ctx.puede_trabajar(pid):
        raise Denegado(f"Solo el equipo asignado puede modificar {ctx.nombre_plat(pid)}.")
    if not ctx.es_jefe and cambiados(prev, p, CAMPOS_PLATAFORMA_JEFE):
        raise Denegado("Los datos y asignaciones de la plataforma los cambia el Administrador.")
    ea, eb = prev.get("stages") or {}, p.get("stages") or {}
    for k, quien, nombre in ETAPAS:
        a, b = ea.get(k) or {}, eb.get(k) or {}
        if (not ctx.es_csm_de(pid) and quien == "analista" and b.get("val") is not None
                and cambiados(a, b, ["val", "valBy", "valDate"])):
            raise Denegado("La validación de las etapas del analista la hace la CSM.")
        if quien == "csm" and not ctx.es_csm_de(pid) and cambiados(a, b, ["st", "start", "end", "val"]):
            raise Denegado(f"La etapa «{nombre}» la gestiona la CSM.")
        if quien == "admin" and not ctx.es_admin_de(pid) and cambiados(a, b, ["st", "start", "end", "val"]):
            raise Denegado(f"La etapa «{nombre}» la gestiona el administrador de la plataforma.")
    if not ctx.es_csm_de(pid) and _j(prev.get("qa")) != _j(p.get("qa")):
        raise Denegado("El control de calidad lo registra la CSM.")


def w_rev(ctx: Contexto, prev: dict | None, r: dict) -> None:
    pid = r["platform"]
    if prev and prev.get("platform") != pid:
        raise Denegado("No se puede cambiar la plataforma de una revisión.")
    if not ctx.puede_trabajar(pid):
        raise Denegado(f"Solo el equipo asignado puede modificar {ctx.nombre_plat(pid)}.")
    if not ctx.es_csm_de(pid):
        if not prev:
            raise Denegado("Las revisiones las registra la CSM de la plataforma.")
        if cambiados(prev, r, [k for k in set(prev) | set(r) if k not in CAMPOS_RESPUESTA]):
            raise Denegado("El analista solo registra la respuesta a la observación.")
    elif prev and _j(prev.get("response")) != _j(r.get("response")) and not ctx.es_jefe:
        raise Denegado("La respuesta la registra el analista de la plataforma.")
    if r.get("status") == "cerrada" and prev and prev.get("status") != "cerrada" and prev.get("dict") != "conforme":
        if not r.get("response"):
            raise Denegado("No se puede cerrar una observación sin respuesta del analista.")
        if r.get("respBy") == ctx.nombre:
            raise Denegado("Quien respondió la observación no puede cerrarla.")


def _propia(ctx: Contexto, a: dict | None) -> None:
    if not a or ctx.es_jefe:
        return
    if not ctx.puede_trabajar(a.get("platform")):
        raise Denegado(f"No está asignado a {ctx.nombre_plat(a.get('platform'))}: registre las horas en su plataforma.")
    if a.get("by") == ctx.nombre:
        return
    if ctx.rol == "csm" and ctx.es_csm_de(a.get("platform")):
        return
    raise Denegado("Solo puede modificar sus propias actividades.")


def w_act(ctx: Contexto, prev: dict | None, a: dict) -> None:
    _propia(ctx, a)
    _propia(ctx, prev)


def d_act(ctx: Contexto, prev: dict | None) -> None:
    _propia(ctx, prev)


def w_meta(ctx: Contexto, _prev, _m) -> None:
    if not ctx.es_jefe:
        raise Denegado("Solo el Administrador puede hacer este cambio.")


def w_audit(ctx: Contexto, prev: dict | None, a: dict) -> None:
    if prev:
        raise Denegado("El historial de cambios no se modifica.")
    if a.get("by") != ctx.nombre:
        raise Denegado("El historial de cambios se registra a nombre de quien hace el cambio.")
    if a.get("platform") and not (ctx.es_jefe or ctx.puede_trabajar(a["platform"])):
        raise Denegado("No está asignado a esa plataforma.")


ESCRITURA = {"plans": w_plan, "platforms": w_plat, "reviews": w_rev, "acts": w_act, "meta": w_meta, "audit": w_audit}


SOLO_LECTURA = "La CSM consulta los assessments de sus clientes; los cambios los hace el Administrador."


def comprobar_escritura(ctx: Contexto, col: str, prev, nuevo) -> None:
    if not ctx.es_jefe:
        raise Denegado(SOLO_LECTURA)
    ESCRITURA[col](ctx, prev, nuevo)


def comprobar_borrado(ctx: Contexto, col: str, prev) -> None:
    if not ctx.es_jefe:
        raise Denegado(SOLO_LECTURA)
    if col == "audit":
        raise Denegado("El historial de cambios no se borra.")
    if col == "acts":
        d_act(ctx, prev)
        return
    if not ctx.es_jefe:
        raise Denegado("Solo el Administrador puede eliminar estos registros.")
