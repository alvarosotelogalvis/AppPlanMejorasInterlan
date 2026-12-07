"""Gestión de usuarios por la jefatura (ADR-0016, ADR-0031, iteración 4).

GET   /api/v1/usuarios                     usuarios, roles y permisos
POST  /api/v1/usuarios                     crea un usuario
PATCH /api/v1/usuarios/<id>                cambia nombre, correo, rol o estado; desbloquea
PUT   /api/v1/usuarios/<id>/permisos       excepciones por usuario: conceder / revocar (revocar prevalece)

La vista Control identifica a las personas por su nombre:
- cambiar el nombre actualiza las asignaciones y registros de la persona en los datos de Control;
- cambiar el rol o desactivar a alguien con plataformas asignadas se bloquea hasta reasignarlas.
"""
from __future__ import annotations

import json
import re

from flask import Blueprint, g, request

from . import bitacora, db
from .seguridad import error, ok, permiso_requerido

bp = Blueprint("usuarios", __name__, url_prefix="/api/v1/usuarios")

RX_USUARIO = re.compile(r"^[A-Za-z0-9._-]{1,64}$")
RX_CORREO = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$")
# Campos de los documentos de Control que guardan el nombre de una persona.
CAMPOS_PERSONA = {"analyst", "csm", "admin", "owner", "appliedBy", "verifBy", "by", "respBy", "updatedBy", "valBy"}
# Campo de la plataforma que corresponde a cada rol.
CAMPO_ROL = {"analista": "analyst", "csm": "csm", "admin": "admin"}


class Rechazo(Exception):
    def __init__(self, status: int, mensaje: str):
        super().__init__(mensaje)
        self.status, self.mensaje = status, mensaje


def _cuerpo() -> dict:
    d = request.get_json(silent=True)
    return d if isinstance(d, dict) else {}


def asignaciones(con, nombre: str) -> list[dict]:
    """Plataformas donde la persona es analista, CSM o administrador."""
    res = []
    for r in con.execute(
        "SELECT d.cliente_id, c.nombre AS cliente, d.doc_id, d.datos FROM control_doc d JOIN cliente c ON c.id = d.cliente_id "
        "WHERE d.coleccion = 'platforms' ORDER BY c.nombre, d.doc_id"
    ):
        p = json.loads(r["datos"])
        for campo in ("analyst", "csm", "admin"):
            if p.get(campo) == nombre:
                res.append({"cliente": r["cliente"], "clienteId": r["cliente_id"], "plataforma": p.get("short") or r["doc_id"],
                            "campo": campo})
    return res


def _renombrar_en(valor, viejo: str, nuevo: str):
    """Reemplaza el nombre en los campos de persona, en cualquier nivel del documento."""
    cambios = 0
    if isinstance(valor, dict):
        for k, v in valor.items():
            if k in CAMPOS_PERSONA and v == viejo:
                valor[k] = nuevo
                cambios += 1
            else:
                cambios += _renombrar_en(v, viejo, nuevo)
    elif isinstance(valor, list):
        for v in valor:
            cambios += _renombrar_en(v, viejo, nuevo)
    return cambios


def _propagar_nombre(con, viejo: str, nuevo: str) -> int:
    total, clientes = 0, set()
    for r in con.execute("SELECT cliente_id, coleccion, doc_id, datos FROM control_doc").fetchall():
        doc = json.loads(r["datos"])
        n = _renombrar_en(doc, viejo, nuevo)
        if r["coleccion"] == "meta" and isinstance(doc.get("alloc"), dict) and viejo in doc["alloc"]:
            doc["alloc"][nuevo] = doc["alloc"].pop(viejo)
            n += 1
        if n:
            con.execute("UPDATE control_doc SET datos = ? WHERE cliente_id = ? AND coleccion = ? AND doc_id = ?",
                        (json.dumps(doc, ensure_ascii=False), r["cliente_id"], r["coleccion"], r["doc_id"]))
            total += n
            clientes.add(r["cliente_id"])
    for cid in clientes:
        con.execute("UPDATE cliente SET rev = rev + 1 WHERE id = ?", (cid,))
    return total


def _excepciones(con, uid: str) -> dict:
    filas = con.execute("SELECT permiso, conceder FROM usuario_permiso WHERE usuario_id = ? ORDER BY permiso", (uid,)).fetchall()
    return {"conceder": [f["permiso"] for f in filas if f["conceder"]], "revocar": [f["permiso"] for f in filas if not f["conceder"]]}


def _vista(con, u) -> dict:
    return {
        "id": u["id"], "usuario": u["usuario"], "nombre": u["nombre"], "correo": u["correo"], "rol": u["rol"],
        "rolNombre": db.ROLES.get(u["rol"], u["rol"]), "activo": bool(u["activo"]),
        "bloqueadoHasta": u["bloqueado_hasta"] if u["bloqueado_hasta"] and db.de_iso(u["bloqueado_hasta"]) > db.ahora() else None,
        "excepciones": _excepciones(con, u["id"]),
        "permisos": sorted(db.permisos_de(con, u["id"], u["rol"])),
        "asignaciones": asignaciones(con, u["nombre"]),
    }


def _jefes_activos(con, excepto: str | None = None) -> int:
    return con.execute("SELECT COUNT(*) FROM usuario WHERE rol = 'jefe' AND activo = 1 AND id != ?", (excepto or "",)).fetchone()[0]


def _manejar(fn):
    from functools import wraps

    @wraps(fn)
    def envoltura(*a, **kw):
        try:
            return fn(*a, **kw)
        except Rechazo as e:
            con = db.obtener()
            if con.in_transaction:
                con.execute("ROLLBACK")
            return error("datos_invalidos" if e.status == 400 else "conflicto" if e.status == 409 else "no_encontrado",
                         e.mensaje, e.status)
    return envoltura


@bp.get("")
@permiso_requerido("usuarios.gestionar")
def listar():
    con = db.obtener()
    filas = con.execute("SELECT * FROM usuario ORDER BY activo DESC, nombre").fetchall()
    return ok({
        "usuarios": [_vista(con, u) for u in filas],
        "roles": [{"clave": k, "nombre": v} for k, v in db.ROLES.items()],
        "permisos": [{"clave": k, "descripcion": v} for k, v in db.PERMISOS.items()],
        "rolPermisos": {r: sorted(p) for r, p in db.ROL_PERMISOS.items()},
    })


def _validar_basicos(d: dict, parcial: bool) -> dict:
    res = {}
    if "nombre" in d or not parcial:
        nombre = re.sub(r"\s+", " ", str(d.get("nombre") or "")).strip()
        if not (3 <= len(nombre) <= 80):
            raise Rechazo(400, "Escribe el nombre completo (3 a 80 caracteres).")
        res["nombre"] = nombre
    if "correo" in d or not parcial:
        correo = str(d.get("correo") or "").strip()
        if not RX_CORREO.match(correo):
            raise Rechazo(400, "Correo no válido.")
        res["correo"] = correo
    if "rol" in d or not parcial:
        if d.get("rol") not in db.ROLES:
            raise Rechazo(400, "Rol no válido.")
        res["rol"] = d["rol"]
    return res


@bp.post("")
@permiso_requerido("usuarios.gestionar")
@_manejar
def crear():
    d = _cuerpo()
    usuario = str(d.get("usuario") or "").strip()
    if not RX_USUARIO.match(usuario):
        raise Rechazo(400, "El usuario solo admite letras, números, punto, guion y guion bajo (máx. 64).")
    datos = _validar_basicos(d, parcial=False)
    con = db.obtener()
    con.execute("BEGIN IMMEDIATE")
    if con.execute("SELECT 1 FROM usuario WHERE usuario = ?", (usuario,)).fetchone():
        raise Rechazo(409, f"El usuario «{usuario}» ya existe.")
    if con.execute("SELECT 1 FROM usuario WHERE nombre = ?", (datos["nombre"],)).fetchone():
        raise Rechazo(409, f"Ya hay una persona llamada «{datos['nombre']}»: los nombres identifican a las personas en la vista Control.")
    ahora = db.iso(db.ahora())
    uid = db.nuevo_id()
    con.execute("INSERT INTO usuario (id, usuario, nombre, correo, rol, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (uid, usuario, datos["nombre"], datos["correo"], datos["rol"], ahora, ahora))
    bitacora.registrar("usuario.creado", ref=usuario, detalle=datos)
    con.execute("COMMIT")
    return ok(_vista(con, con.execute("SELECT * FROM usuario WHERE id = ?", (uid,)).fetchone()), 201)


@bp.patch("/<uid>")
@permiso_requerido("usuarios.gestionar")
@_manejar
def editar(uid: str):
    d = _cuerpo()
    con = db.obtener()
    con.execute("BEGIN IMMEDIATE")
    u = con.execute("SELECT * FROM usuario WHERE id = ?", (uid,)).fetchone()
    if not u:
        raise Rechazo(404, "Usuario no encontrado.")
    cambios = _validar_basicos(d, parcial=True)
    if "activo" in d:
        if not isinstance(d["activo"], bool):
            raise Rechazo(400, "Estado no válido.")
        cambios["activo"] = 1 if d["activo"] else 0
    cambios = {k: v for k, v in cambios.items() if u[k] != v}
    desbloquear = d.get("desbloquear") is True

    es_yo = uid == g.usuario["id"]
    if es_yo and ("rol" in cambios or cambios.get("activo") == 0):
        raise Rechazo(409, "No puedes cambiar tu propio rol ni desactivarte.")
    deja_de_ser_jefe = u["rol"] == "jefe" and u["activo"] and ("rol" in cambios or cambios.get("activo") == 0)
    if deja_de_ser_jefe and _jefes_activos(con, excepto=uid) == 0:
        raise Rechazo(409, "Debe quedar al menos un Jefe de Customer Success activo.")
    if "rol" in cambios or cambios.get("activo") == 0:
        asig = [a for a in asignaciones(con, u["nombre"]) if a["campo"] == CAMPO_ROL.get(u["rol"])]
        if asig:
            lista = ", ".join(f"{a['plataforma']} de {a['cliente']}" for a in asig[:5])
            raise Rechazo(409, f"{u['nombre']} está asignado a {lista}. Reasigna esas plataformas antes de cambiar su rol o desactivarlo.")
    if "nombre" in cambios and con.execute(
            "SELECT 1 FROM usuario WHERE nombre = ? AND id != ?", (cambios["nombre"], uid)).fetchone():
        raise Rechazo(409, f"Ya hay una persona llamada «{cambios['nombre']}».")

    renombrados = 0
    if cambios:
        sets = ", ".join(f"{k} = ?" for k in cambios)
        con.execute(f"UPDATE usuario SET {sets}, actualizado = ? WHERE id = ?",
                    (*cambios.values(), db.iso(db.ahora()), uid))
        if "nombre" in cambios:
            renombrados = _propagar_nombre(con, u["nombre"], cambios["nombre"])
        if "rol" in cambios or cambios.get("activo") == 0:
            con.execute("DELETE FROM codigo_acceso WHERE usuario_id = ? AND estado = 'vigente'", (uid,))
    if desbloquear:
        con.execute("UPDATE usuario SET bloqueado_hasta = NULL, fallos_consecutivos = 0 WHERE id = ?", (uid,))
    if cambios or desbloquear:
        antes = {k: u[k] for k in cambios}
        bitacora.registrar("usuario.editado", ref=u["usuario"],
                           detalle={"antes": antes, "despues": cambios, "desbloqueado": desbloquear,
                                    "registrosRenombrados": renombrados})
    con.execute("COMMIT")
    return ok(_vista(con, con.execute("SELECT * FROM usuario WHERE id = ?", (uid,)).fetchone()))


@bp.put("/<uid>/permisos")
@permiso_requerido("usuarios.gestionar")
@_manejar
def excepciones(uid: str):
    d = _cuerpo()
    conceder, revocar = d.get("conceder") or [], d.get("revocar") or []
    if not isinstance(conceder, list) or not isinstance(revocar, list) or \
            any(p not in db.PERMISOS for p in [*conceder, *revocar]) or set(conceder) & set(revocar):
        raise Rechazo(400, "Permisos no válidos.")
    con = db.obtener()
    con.execute("BEGIN IMMEDIATE")
    u = con.execute("SELECT * FROM usuario WHERE id = ?", (uid,)).fetchone()
    if not u:
        raise Rechazo(404, "Usuario no encontrado.")
    if uid == g.usuario["id"] and "usuarios.gestionar" in revocar:
        raise Rechazo(409, "No puedes quitarte el permiso de gestionar usuarios.")
    antes = _excepciones(con, uid)
    con.execute("DELETE FROM usuario_permiso WHERE usuario_id = ?", (uid,))
    con.executemany("INSERT INTO usuario_permiso (usuario_id, permiso, conceder) VALUES (?, ?, ?)",
                    [(uid, p, 1) for p in sorted(set(conceder))] + [(uid, p, 0) for p in sorted(set(revocar))])
    bitacora.registrar("usuario.permisos", ref=u["usuario"], detalle={"antes": antes, "despues": _excepciones(con, uid)})
    con.execute("COMMIT")
    return ok(_vista(con, u))
