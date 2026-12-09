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
    clientes = []
    if "planes.listar" in g.permisos:
        for c in con.execute("SELECT id, nombre, corto FROM cliente ORDER BY nombre"):
            scope = control.alcance(con, g.usuario, c["id"])
            if scope is not None:
                plats = control.plataformas(con, c["id"])
                clientes.append({**dict(c), "plataformas": sorted(
                    p.get("short") or pid for pid, p in plats.items() if scope == control.TODOS or pid in scope)})
    carpeta_info, equipo = None, {}
    if g.usuario["rol"] == "jefe":
        carpeta_info = planm.clientes_nuevos(con)
        for r in con.execute("SELECT nombre, rol FROM usuario WHERE activo = 1 ORDER BY nombre"):
            equipo.setdefault(r["rol"], []).append(r["nombre"])
        for c in carpeta_info["clientesNuevos"]:
            palabras = [w for w in c["nombre"].split() if len(w) > 2] or c["nombre"].split()
            c["sigla"] = "".join(w[0] for w in palabras).upper()[:12] if len(palabras) > 1 else c["nombre"][:12].upper()
    hay_pendientes = bool(carpeta_info and (carpeta_info["clientesNuevos"] or carpeta_info["errores"]))
    tiene_accesos = bool({"usuarios.gestionar", "auditoria.ver"} & g.permisos)
    if len(clientes) == 1 and not hay_pendientes and not tiene_accesos:
        return redirect(url_for("web.cliente", cid=clientes[0]["id"]))
    return render_template("inicio.html", u=g.usuario, rol=db.ROLES.get(g.usuario["rol"]),
                           clientes=clientes, carpeta=carpeta_info, equipo=equipo, permisos=g.permisos, csrf=token_csrf(),
                           leida=datetime.now().strftime("%H:%M"))


@bp.get("/clientes/<cid>")
@permiso_requerido("planes.cargar")
def cliente(cid: str):
    con = db.obtener()
    if control.alcance(con, g.usuario, cid) is None:
        abort(404)
    c = con.execute("SELECT id, nombre, corto FROM cliente WHERE id = ?", (cid,)).fetchone()
    usuarios = [
        {"usuario": r["usuario"], "nombre": r["nombre"], "rol": r["rol"], "rolNombre": db.ROLES.get(r["rol"], r["rol"])}
        # El equipo de la vista Control: sin Auditor ni Administrador de AppAdmins (no trabajan en plataformas).
        for r in con.execute("SELECT usuario, nombre, rol FROM usuario WHERE activo = 1 "
                             "AND rol NOT IN ('auditor', 'admin_app') ORDER BY nombre")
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
