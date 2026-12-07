"""Páginas HTML: entrada y, por ahora, una página de inicio provisional.

La vista Control genérica reemplaza la página de inicio en la iteración 2 (ADR-0031).
"""
from __future__ import annotations

from flask import Blueprint, g, redirect, render_template, url_for

from . import db
from .seguridad import login_requerido, token_csrf

bp = Blueprint("web", __name__)


@bp.get("/")
@login_requerido
def inicio():
    return render_template("inicio.html", u=g.usuario, rol=db.ROLES.get(g.usuario["rol"]),
                           permisos=sorted(g.permisos), csrf=token_csrf())


@bp.get("/entrar")
def entrar():
    if g.get("usuario"):
        return redirect(url_for("web.inicio"))
    return render_template("entrar.html", csrf=token_csrf(), vencida=g.get("sesion_vencida", False))


@bp.get("/salud")
def salud():
    db.obtener().execute("SELECT 1").fetchone()
    return {"estado": "ok"}
