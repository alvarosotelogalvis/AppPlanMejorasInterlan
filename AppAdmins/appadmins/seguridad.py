"""Sesión, CSRF, permisos, respuestas JSON y cabeceras de seguridad (ADR-0008, ADR-0016)."""
from __future__ import annotations

import hmac
import secrets
import uuid
from functools import wraps

from flask import Flask, current_app, g, jsonify, redirect, request, session, url_for
from werkzeug.exceptions import HTTPException

from . import db

METODOS_SEGUROS = {"GET", "HEAD", "OPTIONS"}


# ---------- Respuestas (formato de la guía: {"success": …}) ----------
def ok(data=None, status: int = 200):
    return jsonify({"success": True, "data": data}), status


def error(codigo: str, mensaje: str, status: int):
    return jsonify({"success": False, "error": {"codigo": codigo, "mensaje": mensaje}}), status


def _es_api() -> bool:
    return request.path.startswith("/api/")


# ---------- CSRF ----------
def token_csrf() -> str:
    if "csrf" not in session:
        session["csrf"] = secrets.token_urlsafe(32)
    return session["csrf"]


def _csrf_valido() -> bool:
    esperado = session.get("csrf")
    recibido = request.headers.get("X-CSRF-Token", "")
    return bool(esperado) and hmac.compare_digest(esperado, recibido)


# ---------- Sesión ----------
def iniciar_sesion(usuario) -> None:
    """Nueva sesión: se descarta la anterior para evitar fijación de sesión."""
    session.clear()
    session.permanent = True
    ahora = db.iso(db.ahora())
    session["uid"] = usuario["id"]
    session["inicio"] = ahora
    session["ultimo"] = ahora
    session["csrf"] = secrets.token_urlsafe(32)


def cerrar_sesion() -> None:
    session.clear()


def _cargar_usuario() -> None:
    g.usuario = None
    uid = session.get("uid")
    if not uid:
        return
    cfg = current_app.config
    ahora = db.ahora()
    try:
        inicio, ultimo = db.de_iso(session["inicio"]), db.de_iso(session["ultimo"])
    except (KeyError, ValueError):
        session.clear()
        return
    if ahora - ultimo > cfg["SESION_INACTIVIDAD"] or ahora - inicio > cfg["SESION_MAXIMA"]:
        session.clear()
        g.sesion_vencida = True
        return
    fila = db.obtener().execute(
        "SELECT id, usuario, nombre, correo, rol, activo FROM usuario WHERE id = ?", (uid,)
    ).fetchone()
    if not fila or not fila["activo"]:
        session.clear()
        return
    g.usuario = dict(fila)
    g.permisos = db.permisos_de(db.obtener(), fila["id"], fila["rol"])
    session["ultimo"] = db.iso(ahora)


# ---------- Decoradores ----------
def login_requerido(vista):
    @wraps(vista)
    def envoltura(*a, **kw):
        if not g.get("usuario"):
            if _es_api():
                return error("no_autenticado", "Inicia sesión para continuar.", 401)
            return redirect(url_for("web.entrar"))
        return vista(*a, **kw)
    return envoltura


def permiso_requerido(clave: str):
    def deco(vista):
        @login_requerido
        @wraps(vista)
        def envoltura(*a, **kw):
            if clave not in g.permisos:
                return error("prohibido", "No tienes permiso para esta acción.", 403)
            return vista(*a, **kw)
        return envoltura
    return deco


# ---------- Registro en la app ----------
def instalar(app: Flask) -> None:
    @app.before_request
    def _antes():
        g.correlacion = request.headers.get("X-Correlation-Id") or uuid.uuid4().hex
        _cargar_usuario()
        if request.method not in METODOS_SEGUROS and not _csrf_valido():
            return error("csrf", "La sesión expiró o la solicitud no es válida. Recarga la página.", 403)
        return None

    @app.after_request
    def _despues(resp):
        resp.headers["X-Correlation-Id"] = g.get("correlacion", "")
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Referrer-Policy"] = "same-origin"
        resp.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; img-src 'self' data:; font-src 'self' data:; "
            "frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
        )
        # Ninguna página ni respuesta de la API se guarda en el navegador: muestran datos de clientes y deben
        # reflejar la carpeta de planes al recargar. Solo los archivos estáticos se pueden guardar.
        if not request.path.startswith("/static/"):
            resp.headers["Cache-Control"] = "no-store"
        if current_app.config["SESSION_COOKIE_SECURE"]:
            resp.headers["Strict-Transport-Security"] = "max-age=31536000"
        return resp

    @app.errorhandler(HTTPException)
    def _http(e: HTTPException):
        if _es_api():
            return error(e.name.lower().replace(" ", "_"), e.description or e.name, e.code or 500)
        return e

    @app.errorhandler(Exception)
    def _interno(e: Exception):
        current_app.logger.exception("Error no controlado (correlación %s)", g.get("correlacion"))
        if _es_api():
            return error("interno", "Ocurrió un error. Indica este código al soporte: " + g.get("correlacion", ""), 500)
        return "Ocurrió un error. Código: " + g.get("correlacion", ""), 500
