"""Páginas HTML: entrada, lista de clientes y vista Control de un cliente (ADR-0031)."""
from __future__ import annotations

import json
from datetime import datetime

from flask import Blueprint, abort, current_app, g, redirect, render_template, url_for
from markupsafe import Markup

from . import control, db, planm
from .seguridad import login_requerido, permiso_requerido, token_csrf

bp = Blueprint("web", __name__)

# La vista Control usa estilos en línea (atributos style): se permiten solo los estilos.
CSP_CONTROL = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
               "font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")


def _json_seguro(obj) -> Markup:
    """JSON para un <script type="application/json">: sin '<' para que no cierre la etiqueta."""
    return Markup(json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026"))


@bp.get("/")
@login_requerido
def inicio():
    con = db.obtener()
    clientes = _mis_clientes(con) if "planes.listar" in g.permisos else []
    carpeta_info, csms = None, []
    if g.usuario["rol"] == "administrador":
        carpeta_info = planm.clientes_nuevos(con)
        csms = [dict(r) for r in con.execute("SELECT id, nombre FROM usuario WHERE activo = 1 AND rol = 'csm' ORDER BY nombre")]
        for c in carpeta_info["clientesNuevos"]:
            palabras = [w for w in c["nombre"].split() if len(w) > 2] or c["nombre"].split()
            c["sigla"] = "".join(w[0] for w in palabras).upper()[:12] if len(palabras) > 1 else c["nombre"][:12].upper()
    hay_pendientes = bool(carpeta_info and (carpeta_info["clientesNuevos"] or carpeta_info["errores"]))
    tiene_accesos = bool({"usuarios.gestionar", "auditoria.ver"} & g.permisos)
    if len(clientes) == 1 and not hay_pendientes and not tiene_accesos:
        return redirect(url_for("web.cliente", cid=clientes[0]["id"]))
    return render_template("inicio.html", u=g.usuario, rol=db.ROLES.get(g.usuario["rol"]),
                           clientes=clientes, carpeta=carpeta_info, csms=csms, permisos=g.permisos, csrf=token_csrf(),
                           leida=datetime.now().strftime("%H:%M"))


def _mis_clientes(con) -> list[dict]:
    """Clientes que ve el usuario, con un botón por solución: planes, aprobados y estado frente a la carpeta."""
    try:
        archivos = planm.fuente().listar()
    except Exception:  # sin carpeta (o Graph caído) la lista igual se muestra, sin los avisos
        archivos = None
    res = []
    for c in con.execute("SELECT id, nombre, corto FROM cliente ORDER BY nombre"):
        scope = control.alcance(con, g.usuario, c["id"])
        if scope is None:
            continue
        plats = control.plataformas(con, c["id"])
        cuentas = {r[0]: (r[1], r[2] or 0) for r in con.execute(
            "SELECT json_extract(datos, '$.platform'), COUNT(*), SUM(json_extract(datos, '$.decision') = 'aprobado') "
            "FROM control_doc WHERE cliente_id = ? AND coleccion = 'plans' GROUP BY 1", (c["id"],))}
        estados = {}
        if archivos is not None:
            estados = {s["solucion"]: s["estado"] for s in planm._estado(con, c["id"], scope, archivos)["soluciones"]}
        soluciones = []
        for pid, p in sorted(plats.items(), key=lambda x: x[1].get("short") or x[0]):
            if scope != control.TODOS and pid not in scope:
                continue
            sol = p.get("short") or pid
            total, aprobados = cuentas.get(pid, (0, 0))
            soluciones.append({"solucion": sol, "plataforma": pid, "nombre": p.get("name") or sol, "planes": total,
                               "aprobados": aprobados, "estado": estados.get(sol, "al_dia")})
        for sol, est in sorted(estados.items()):
            if est == "sin_importar":
                soluciones.append({"solucion": sol, "plataforma": None, "nombre": sol, "planes": 0, "aprobados": 0,
                                   "estado": est})
        res.append({**dict(c), "soluciones": soluciones})
    return res


@bp.get("/clientes/<cid>")
@permiso_requerido("planes.cargar")
def cliente(cid: str):
    con = db.obtener()
    if control.alcance(con, g.usuario, cid) is None:
        abort(404)
    c = con.execute("SELECT id, nombre, corto FROM cliente WHERE id = ?", (cid,)).fetchone()
    usuarios = [
        {"usuario": r["usuario"], "nombre": r["nombre"], "rol": r["rol"], "rolNombre": db.ROLES.get(r["rol"], r["rol"])}
        for r in con.execute("SELECT usuario, nombre, rol FROM usuario WHERE activo = 1 ORDER BY nombre")
    ]
    u = g.usuario
    arranque = {
        "cliente": dict(c),
        "usuario": {"usuario": u["usuario"], "nombre": u["nombre"], "rol": u["rol"], "rolNombre": db.ROLES.get(u["rol"])},
        "usuarios": usuarios,
        "csrf": token_csrf(),
    }
    html = render_template("control.html", cliente=dict(c), arranque=_json_seguro(arranque))
    return html, 200, {"Content-Security-Policy": CSP_CONTROL}


@bp.get("/usuarios")
@permiso_requerido("usuarios.gestionar")
def usuarios():
    return render_template("usuarios.html", csrf=token_csrf())


@bp.get("/bitacora")
@permiso_requerido("auditoria.ver")
def bitacora_pagina():
    return render_template("bitacora.html", csrf=token_csrf())


@bp.get("/entrar")
def entrar():
    if g.get("usuario"):
        return redirect(url_for("web.inicio"))
    return render_template("entrar.html", csrf=token_csrf(), vencida=g.get("sesion_vencida", False),
                           dominio=current_app.config["DOMINIOS_USUARIO"][0])


@bp.get("/favicon.ico")
def favicon():
    return "", 204


@bp.get("/salud")
def salud():
    db.obtener().execute("SELECT 1").fetchone()
    return {"estado": "ok"}
