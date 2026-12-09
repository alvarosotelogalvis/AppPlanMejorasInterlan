"""API de la vista Control por cliente (ADR-0031).

GET    /api/v1/clientes                                   clientes del alcance del usuario
GET    /api/v1/clientes/<cliente>/control                 todo el control del cliente (filtrado por alcance)
PUT    /api/v1/clientes/<cliente>/control/<col>/<doc>     crea o reemplaza un documento
DELETE /api/v1/clientes/<cliente>/control/<col>/<doc>     elimina un documento

El alcance (ADR-0038): el Administrador ve y edita todos los clientes; la CSM solo consulta
los clientes que tiene asignados (tabla cliente_csm), con todas sus plataformas.
"""
from __future__ import annotations

import json

from flask import Blueprint, g, request

from . import bitacora, db, reglas
from .seguridad import error, login_requerido, ok, permiso_requerido

bp = Blueprint("control", __name__, url_prefix="/api/v1/clientes")

COLECCIONES = ("platforms", "plans", "reviews", "acts", "audit", "meta")
TODOS = "*"


def plataformas(con, cid: str) -> dict:
    return {r["doc_id"]: json.loads(r["datos"]) for r in con.execute(
        "SELECT doc_id, datos FROM control_doc WHERE cliente_id = ? AND coleccion = 'platforms'", (cid,))}


def alcance(con, usuario: dict, cid: str):
    """TODOS, el conjunto de plataformas asignadas, o None si el cliente no existe o no le corresponde."""
    if not con.execute("SELECT 1 FROM cliente WHERE id = ?", (cid,)).fetchone():
        return None
    if usuario["rol"] == "administrador":
        return TODOS
    asignado = con.execute("SELECT 1 FROM cliente_csm WHERE cliente_id = ? AND usuario_id = ?", (cid, usuario["id"])).fetchone()
    return TODOS if asignado else None


def _visible(scope, pid) -> bool:
    return scope == TODOS or pid in scope


def _plataforma_de(col: str, doc_id: str, doc: dict | None):
    if col == "platforms":
        return doc_id
    if col == "meta":
        return None
    return (doc or {}).get("platform")


@bp.get("")
@permiso_requerido("planes.listar")
def listar_clientes():
    con = db.obtener()
    filas = con.execute("SELECT id, nombre, corto FROM cliente ORDER BY nombre").fetchall()
    res = []
    for c in filas:
        scope = alcance(con, g.usuario, c["id"])
        if scope is None:
            continue
        plats = plataformas(con, c["id"])
        res.append({"id": c["id"], "nombre": c["nombre"], "corto": c["corto"],
                    "plataformas": sorted(p.get("short") or pid for pid, p in plats.items() if _visible(scope, pid))})
    return ok(res)


@bp.get("/<cid>/control")
@permiso_requerido("planes.cargar")
def leer(cid: str):
    con = db.obtener()
    scope = alcance(con, g.usuario, cid)
    if scope is None:
        return error("no_encontrado", "Cliente no encontrado.", 404)
    rev = con.execute("SELECT rev FROM cliente WHERE id = ?", (cid,)).fetchone()["rev"]
    etag = f'"{rev}-{g.usuario["id"][:8]}"'
    if request.headers.get("If-None-Match") == etag:
        return "", 304, {"ETag": etag}
    data = {c: {} for c in COLECCIONES if c != "meta"}
    data["meta"] = None
    for r in con.execute("SELECT coleccion, doc_id, plataforma, datos FROM control_doc WHERE cliente_id = ?", (cid,)):
        col, pid = r["coleccion"], r["plataforma"]
        if col == "meta":
            data["meta"] = json.loads(r["datos"])
        elif (col == "audit" and pid is None) or _visible(scope, pid):
            data[col][r["doc_id"]] = json.loads(r["datos"])
    resp, status = ok(data)
    resp.headers["ETag"] = etag
    return resp, status


def _cargar(con, cid, col, doc_id):
    r = con.execute("SELECT datos FROM control_doc WHERE cliente_id = ? AND coleccion = ? AND doc_id = ?",
                    (cid, col, doc_id)).fetchone()
    return json.loads(r["datos"]) if r else None


def _preparar(cid: str, col: str):
    """Comprobaciones comunes a escribir y borrar. Devuelve (con, scope, ctx) o una respuesta de error."""
    if col not in COLECCIONES:
        return None, error("no_encontrado", "Colección no válida.", 404)
    con = db.obtener()
    scope = alcance(con, g.usuario, cid)
    if scope is None:
        return None, error("no_encontrado", "Cliente no encontrado.", 404)
    return (con, scope), None


@bp.put("/<cid>/control/<col>/<doc_id>")
@login_requerido
def guardar(cid: str, col: str, doc_id: str):
    prep, err = _preparar(cid, col)
    if err:
        return err
    con, scope = prep
    doc = request.get_json(silent=True)
    con.execute("BEGIN IMMEDIATE")
    try:
        plats = plataformas(con, cid)
        conocidas = dict(plats)
        if col == "platforms" and isinstance(doc, dict):
            conocidas.setdefault(doc_id, doc)
        reglas.validar_formato(col, doc_id, doc, conocidas)
        pid = _plataforma_de(col, doc_id, doc)
        if pid is not None and not _visible(scope, pid) and not (col == "platforms" and g.usuario["rol"] == "administrador"):
            raise reglas.Denegado("No está asignado a esa plataforma.")
        prev = _cargar(con, cid, col, doc_id)
        ctx = reglas.Contexto(nombre=g.usuario["nombre"], rol=g.usuario["rol"], plataformas=plats)
        reglas.comprobar_escritura(ctx, col, prev, doc)
        ahora = db.iso(db.ahora())
        if col != "audit":
            doc["updatedAt"] = ahora
            doc["updatedBy"] = g.usuario["nombre"]
        con.execute(
            "INSERT INTO control_doc (cliente_id, coleccion, doc_id, plataforma, datos, actualizado, actualizado_por) "
            "VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (cliente_id, coleccion, doc_id) DO UPDATE SET "
            "plataforma = excluded.plataforma, datos = excluded.datos, actualizado = excluded.actualizado, "
            "actualizado_por = excluded.actualizado_por",
            (cid, col, doc_id, pid, json.dumps(doc, ensure_ascii=False), ahora, g.usuario["usuario"]),
        )
        rev = con.execute("UPDATE cliente SET rev = rev + 1 WHERE id = ? RETURNING rev", (cid,)).fetchone()["rev"]
        if col != "audit":
            bitacora.registrar("control.guardado", ref=f"{cid}/{col}/{doc_id}", detalle={"antes": prev, "despues": doc})
        con.execute("COMMIT")
    except reglas.Invalido as e:
        con.execute("ROLLBACK")
        return error("datos_invalidos", str(e), 400)
    except reglas.Denegado as e:
        con.execute("ROLLBACK")
        bitacora.registrar("control.denegado", ref=f"{cid}/{col}/{doc_id}", detalle={"motivo": str(e)})
        return error("prohibido", str(e), 403)
    except Exception:
        con.execute("ROLLBACK")
        raise
    return ok({"doc": doc, "rev": rev})


@bp.delete("/<cid>/control/<col>/<doc_id>")
@login_requerido
def eliminar(cid: str, col: str, doc_id: str):
    prep, err = _preparar(cid, col)
    if err:
        return err
    con, scope = prep
    con.execute("BEGIN IMMEDIATE")
    try:
        prev = _cargar(con, cid, col, doc_id)
        if prev is None or not (_visible(scope, _plataforma_de(col, doc_id, prev)) or col == "meta"):
            con.execute("ROLLBACK")
            return error("no_encontrado", "Registro no encontrado.", 404)
        ctx = reglas.Contexto(nombre=g.usuario["nombre"], rol=g.usuario["rol"], plataformas=plataformas(con, cid))
        reglas.comprobar_borrado(ctx, col, prev)
        con.execute("DELETE FROM control_doc WHERE cliente_id = ? AND coleccion = ? AND doc_id = ?", (cid, col, doc_id))
        con.execute("UPDATE cliente SET rev = rev + 1 WHERE id = ?", (cid,))
        bitacora.registrar("control.eliminado", ref=f"{cid}/{col}/{doc_id}", detalle={"antes": prev})
        con.execute("COMMIT")
    except reglas.Denegado as e:
        con.execute("ROLLBACK")
        bitacora.registrar("control.denegado", ref=f"{cid}/{col}/{doc_id}", detalle={"motivo": str(e)})
        return error("prohibido", str(e), 403)
    except Exception:
        con.execute("ROLLBACK")
        raise
    return ok({"eliminado": doc_id})
