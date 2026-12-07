"""Microsoft Graph: envío del código por correo (ADR-0010) y lectura de los PlanM en SharePoint (ADR-0015).

- Autenticación de aplicación (client credentials) con `msal`. El secreto se guarda en el Administrador de
  credenciales de Windows (ADR-0032); también admite certificado.
- Timeout de 10 s; reintentos con espera exponencial solo ante 429 y 5xx, respetando Retry-After; máximo 3 intentos.
- `Mail.Send` limitado por TI a un solo buzón remitente (RBAC for Applications de Exchange Online).
- `Sites.Selected` de solo lectura sobre el sitio de la carpeta de planes.
- Nunca se registra el código de acceso.
"""
from __future__ import annotations

import logging
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import quote

from . import carpeta
from .correo import MensajeCodigo, cuerpo

log = logging.getLogger("appadmins.graph")
GRAPH = "https://graph.microsoft.com/v1.0"
ALCANCE = ["https://graph.microsoft.com/.default"]
TIMEOUT = 10
INTENTOS = 3


class GraphError(RuntimeError):
    def __init__(self, mensaje: str, status: int | None = None, request_id: str | None = None):
        super().__init__(mensaje)
        self.status, self.request_id = status, request_id


@dataclass(frozen=True)
class ConfigGraph:
    tenant: str
    client_id: str
    secreto: str | None = None
    cert_ruta: str | None = None
    cert_huella: str | None = None

    @classmethod
    def desde(cls, cfg: dict, leer_credencial=None) -> "ConfigGraph":
        """Origen del secreto, en orden: Administrador de credenciales de Windows (ADR-0032), certificado,
        variable de entorno."""
        secreto = cfg.get("GRAPH_CLIENT_SECRET") or None
        destino = cfg.get("GRAPH_SECRETO_WINCRED")
        if destino:
            if leer_credencial is None:
                from .credenciales_windows import leer as leer_credencial
            secreto = leer_credencial(destino)
        c = cls(cfg.get("GRAPH_TENANT_ID") or "", cfg.get("GRAPH_CLIENT_ID") or "", secreto,
                cfg.get("GRAPH_CERT_RUTA") or None, cfg.get("GRAPH_CERT_HUELLA") or None)
        faltan = [n for n, v in (("APPADMINS_GRAPH_TENANT_ID", c.tenant), ("APPADMINS_GRAPH_CLIENT_ID", c.client_id)) if not v]
        if not c.secreto and not (c.cert_ruta and c.cert_huella):
            faltan.append("APPADMINS_GRAPH_SECRETO_WINCRED (o APPADMINS_GRAPH_CERT_RUTA y APPADMINS_GRAPH_CERT_HUELLA)")
        if faltan:
            raise ValueError("Falta configurar Microsoft Graph: " + ", ".join(faltan))
        return c


class ClienteGraph:
    """Peticiones a Graph con token de aplicación, timeout y reintentos."""

    def __init__(self, cfg: ConfigGraph, sesion=None, app_msal=None, dormir=time.sleep):
        self.cfg = cfg
        self._dormir = dormir
        self._lock = threading.Lock()
        if sesion is None:
            import requests
            sesion = requests.Session()
        self.sesion = sesion
        if app_msal is None:
            import msal
            credencial = cfg.secreto or {
                "private_key": Path(cfg.cert_ruta).read_text(encoding="utf-8"), "thumbprint": cfg.cert_huella,
            }
            app_msal = msal.ConfidentialClientApplication(
                cfg.client_id, authority=f"https://login.microsoftonline.com/{cfg.tenant}", client_credential=credencial)
        self.app = app_msal  # msal guarda el token en memoria hasta que vence

    def _token(self) -> str:
        with self._lock:
            r = self.app.acquire_token_for_client(scopes=ALCANCE)
        if "access_token" not in r:
            raise GraphError(f"No se obtuvo el token de Graph: {r.get('error')}: {str(r.get('error_description', ''))[:200]}")
        return r["access_token"]

    def pedir(self, metodo: str, url: str, **kw):
        url = url if url.startswith("https://") else GRAPH + url
        espera = 1.0
        for intento in range(1, INTENTOS + 1):
            cab = {"Authorization": f"Bearer {self._token()}", **kw.pop("headers", {})}
            try:
                r = self.sesion.request(metodo, url, headers=cab, timeout=TIMEOUT, **kw)
            except Exception as e:  # red, DNS, timeout
                if intento == INTENTOS:
                    raise GraphError(f"No hay conexión con Microsoft Graph: {type(e).__name__}") from e
                self._dormir(espera)
                espera *= 2
                continue
            rid = r.headers.get("request-id")
            if r.status_code == 429 or r.status_code >= 500:
                if intento == INTENTOS:
                    raise GraphError(f"Graph respondió {r.status_code}", r.status_code, rid)
                try:
                    pausa = min(float(r.headers.get("Retry-After", espera)), 30.0)
                except ValueError:
                    pausa = espera
                self._dormir(pausa)
                espera *= 2
                continue
            if r.status_code >= 400:
                raise GraphError(f"Graph respondió {r.status_code}", r.status_code, rid)
            return r
        raise GraphError("Sin respuesta de Graph")  # pragma: no cover


class GraphSender:
    """Envía el código de acceso desde el buzón remitente (ADR-0010)."""

    def __init__(self, cliente: ClienteGraph, remitente: str):
        if not remitente:
            raise ValueError("Falta APPADMINS_CORREO_REMITENTE (buzón remitente autorizado por TI).")
        self.cliente, self.remitente = cliente, remitente

    def enviar_codigo(self, m: MensajeCodigo) -> None:
        mensaje = {
            "message": {
                "subject": "Tu código para entrar a AppAdmins",
                "body": {"contentType": "Text", "content": cuerpo(m)},
                "toRecipients": [{"emailAddress": {"address": m.para}}],
            },
            "saveToSentItems": False,
        }
        try:
            r = self.cliente.pedir("POST", f"/users/{quote(self.remitente)}/sendMail", json=mensaje)
            log.info("Código enviado a %s (request-id %s, HTTP %s)", m.para, r.headers.get("request-id"), r.status_code)
        except GraphError as e:
            log.error("No se envió el código a %s: %s (request-id %s)", m.para, e, e.request_id)
            raise


class FuenteGraph:
    """Lee los PlanM de la carpeta de SharePoint con Graph (Sites.Selected, solo lectura). Misma interfaz que FuenteCarpeta."""

    def __init__(self, cliente: ClienteGraph, sitio: str, unidad: str, ruta: str):
        self.cliente, self.sitio, self.unidad, self.ruta = cliente, sitio, unidad, ruta.strip("/")
        self._cache: dict[str, tuple[str, carpeta.PlanM]] = {}
        self._lock = threading.Lock()

    @property
    def configurada(self) -> bool:
        return bool(self.sitio and self.unidad)

    def _base(self) -> str:
        return f"/sites/{quote(self.sitio, safe=',')}/drives/{quote(self.unidad)}"

    def _hijos(self) -> list[dict]:
        url = (f"{self._base()}/root:/{quote(self.ruta)}:/children" if self.ruta else f"{self._base()}/root/children")
        url += "?$select=id,name,size,eTag,file&$top=200"
        items = []
        while url:
            d = self.cliente.pedir("GET", url).json()
            items.extend(d.get("value", []))
            url = d.get("@odata.nextLink")
        return items

    def listar(self) -> list[carpeta.PlanM]:
        if not self.configurada:
            return []
        res = []
        with self._lock:
            try:
                items = self._hijos()
            except GraphError as e:
                log.error("No se pudo listar la carpeta de planes en SharePoint: %s (request-id %s)", e, e.request_id)
                return [carpeta.PlanM("(carpeta de SharePoint)", "", False, f"No se pudo leer la carpeta: {e}")]
            vistos = set()
            for it in items:
                nombre = it.get("name", "")
                if "file" not in it or not carpeta.RX_ARCHIVO.match(nombre):
                    continue
                vistos.add(nombre)
                etag = it.get("eTag", "")
                en_cache = self._cache.get(nombre)
                if not en_cache or en_cache[0] != etag:
                    if (it.get("size") or 0) > carpeta.MAX_BYTES:
                        self._cache[nombre] = (etag, carpeta.PlanM(nombre, "", False, "El archivo supera 8 MB."))
                    else:
                        try:
                            crudo = self.cliente.pedir("GET", f"{self._base()}/items/{quote(it['id'])}/content").content
                        except GraphError as e:
                            res.append(carpeta.PlanM(nombre, "", False, f"No se pudo descargar: {e}"))
                            continue
                        self._cache[nombre] = (etag, carpeta.validar(nombre, crudo))
                res.append(self._cache[nombre][1])
            for n in set(self._cache) - vistos:
                del self._cache[n]
        return res

    def obtener(self, archivo: str) -> carpeta.PlanM | None:
        return next((p for p in self.listar() if p.archivo == archivo), None)
