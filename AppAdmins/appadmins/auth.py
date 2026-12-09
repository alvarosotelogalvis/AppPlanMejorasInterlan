"""Login con usuario + código de acceso por correo (ADR-0008).

POST   /api/v1/codigos-acceso     pide un código (respuesta igual exista o no el usuario)
POST   /api/v1/sesiones           entra con usuario + código
GET    /api/v1/sesiones/actual    usuario de la sesión
DELETE /api/v1/sesiones/actual    sale
"""
from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from datetime import timedelta

from flask import Blueprint, current_app, g, request, session

from . import bitacora, db
from .correo import MensajeCodigo
from .seguridad import cerrar_sesion, error, iniciar_sesion, login_requerido, ok

bp = Blueprint("auth", __name__, url_prefix="/api/v1")

ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # sin 0/O ni 1/I/L
LARGO = 6
RE_USUARIO = db.RX_USUARIO
MSG_ENVIADO = "Si el correo corresponde a un usuario activo, le enviamos un código. Vence en 5 minutos."
MSG_CODIGO = "Código incorrecto o vencido. Revisa el código o solicita uno nuevo."


def generar_codigo() -> str:
    return "".join(secrets.choice(ALFABETO) for _ in range(LARGO))


def normalizar(codigo: str) -> str:
    return re.sub(r"[\s-]", "", codigo or "").upper()


def hash_codigo(codigo: str, usuario_id: str) -> str:
    clave = current_app.config["CODIGO_KEY"].encode()
    return hmac.new(clave, f"{usuario_id}:{normalizar(codigo)}".encode(), hashlib.sha256).hexdigest()


def _cuerpo() -> dict:
    datos = request.get_json(silent=True)
    return datos if isinstance(datos, dict) else {}


def _usuario_valido(valor) -> str | None:
    if not (isinstance(valor, str) and RE_USUARIO.match(valor.strip())):
        return None
    return _completar_dominio(valor.strip())


def _completar_dominio(usuario: str) -> str:
    """En la entrada basta escribir lo que va antes de la arroba: se completa con el dominio corporativo
    (ADR-0034). Si existe un usuario con ese texto exacto (usuarios de prueba sin dominio), se usa tal cual.
    La respuesta al usuario no cambia en ningún caso."""
    if "@" in usuario:
        return usuario
    if db.obtener().execute("SELECT 1 FROM usuario WHERE usuario = ?", (usuario,)).fetchone():
        return usuario
    return f"{usuario}@{current_app.config['DOMINIOS_USUARIO'][0]}"


@bp.post("/codigos-acceso")
def solicitar_codigo():
    usuario = _usuario_valido(_cuerpo().get("usuario"))
    if not usuario:
        return error("datos_invalidos", "Escribe tu correo.", 400)

    cfg = current_app.config
    con = db.obtener()
    ahora = db.ahora()
    hace_hora = db.iso(ahora - timedelta(hours=1))
    ip = bitacora.ip_cliente()

    con.execute("BEGIN IMMEDIATE")
    try:
        por_ip = con.execute(
            "SELECT COUNT(*) FROM solicitud_codigo WHERE ip = ? AND ts > ?", (ip, hace_hora)
        ).fetchone()[0]
        if por_ip >= cfg["ENVIO_MAX_HORA_IP"]:
            con.execute("COMMIT")
            bitacora.registrar("codigo.limite_ip", ref=usuario)
            return error("demasiadas_solicitudes", "Demasiadas solicitudes desde esta red. Intenta más tarde.", 429)

        u = con.execute(
            "SELECT id, usuario, nombre, correo, activo, bloqueado_hasta FROM usuario WHERE usuario = ?",
            (usuario,),
        ).fetchone()
        motivo = None
        if not u or not u["activo"]:
            motivo = "usuario_desconocido_o_inactivo"
        elif u["bloqueado_hasta"] and db.de_iso(u["bloqueado_hasta"]) > ahora:
            motivo = "usuario_bloqueado"
        else:
            # Los límites por usuario cuentan códigos enviados, no solicitudes.
            ultimas = con.execute(
                "SELECT creado FROM codigo_acceso WHERE usuario_id = ? AND creado > ? ORDER BY creado DESC",
                (u["id"], hace_hora),
            ).fetchall()
            if len(ultimas) >= cfg["ENVIO_MAX_HORA_USUARIO"]:
                motivo = "limite_hora_usuario"
            elif ultimas and ahora - db.de_iso(ultimas[0]["creado"]) < cfg["ENVIO_ESPERA"]:
                motivo = "espera_entre_envios"

        con.execute(
            "INSERT INTO solicitud_codigo (ts, ip, usuario_id) VALUES (?, ?, ?)",
            (db.iso(ahora), ip, u["id"] if u else None),
        )
        codigo = None
        if motivo is None:
            con.execute(
                "UPDATE codigo_acceso SET estado = 'reemplazado' WHERE usuario_id = ? AND estado = 'vigente'",
                (u["id"],),
            )
            codigo = generar_codigo()
            con.execute(
                "INSERT INTO codigo_acceso (id, usuario_id, hash, creado, expira) VALUES (?, ?, ?, ?, ?)",
                (db.nuevo_id(), u["id"], hash_codigo(codigo, u["id"]),
                 db.iso(ahora), db.iso(ahora + cfg["CODIGO_VIGENCIA"])),
            )
        con.execute("COMMIT")
    except Exception:
        con.execute("ROLLBACK")
        raise

    if codigo:
        minutos = int(cfg["CODIGO_VIGENCIA"].total_seconds() // 60)
        try:
            current_app.extensions["appadmins.correo"].enviar_codigo(MensajeCodigo(
                para=u["correo"], nombre=u["nombre"], codigo=codigo,
                fecha=ahora.strftime("%Y-%m-%d %H:%M"), ip=ip, minutos=minutos,
            ))
            bitacora.registrar("codigo.enviado", ref=u["usuario"], usuario=dict(u))
        except Exception as e:  # la respuesta no cambia: no revela si el usuario existe
            current_app.logger.error("No se pudo enviar el código a %s: %s", u["usuario"], type(e).__name__)
            bitacora.registrar("codigo.error_envio", ref=u["usuario"], detalle={"error": type(e).__name__}, usuario=dict(u))
    else:
        bitacora.registrar("codigo.no_enviado", ref=usuario, detalle={"motivo": motivo})
    return ok({"mensaje": MSG_ENVIADO}, 202)


@bp.post("/sesiones")
def entrar():
    datos = _cuerpo()
    usuario = _usuario_valido(datos.get("usuario"))
    codigo = normalizar(datos.get("codigo") if isinstance(datos.get("codigo"), str) else "")
    if not usuario or len(codigo) != LARGO:
        return error("datos_invalidos", "Escribe tu correo y el código de 6 caracteres.", 400)

    cfg = current_app.config
    con = db.obtener()
    ahora = db.ahora()
    resultado, u = "fallido", None
    con.execute("BEGIN IMMEDIATE")
    try:
        u = con.execute("SELECT * FROM usuario WHERE usuario = ?", (usuario,)).fetchone()
        if not u or not u["activo"]:
            resultado = "usuario_desconocido_o_inactivo"
        elif u["bloqueado_hasta"] and db.de_iso(u["bloqueado_hasta"]) > ahora:
            resultado = "usuario_bloqueado"
        else:
            c = con.execute(
                "SELECT * FROM codigo_acceso WHERE usuario_id = ? AND estado = 'vigente' ORDER BY creado DESC LIMIT 1",
                (u["id"],),
            ).fetchone()
            if not c:
                resultado = "sin_codigo_vigente"
            elif db.de_iso(c["expira"]) <= ahora:
                con.execute("UPDATE codigo_acceso SET estado = 'vencido' WHERE id = ?", (c["id"],))
                resultado = "codigo_vencido"
            elif hmac.compare_digest(c["hash"], hash_codigo(codigo, u["id"])):
                con.execute("UPDATE codigo_acceso SET estado = 'usado' WHERE id = ?", (c["id"],))
                con.execute(
                    "UPDATE usuario SET fallos_consecutivos = 0, bloqueado_hasta = NULL WHERE id = ?", (u["id"],)
                )
                resultado = "ok"
            else:
                intentos = c["intentos"] + 1
                if intentos >= cfg["CODIGO_MAX_INTENTOS"]:
                    con.execute("UPDATE codigo_acceso SET intentos = ?, estado = 'agotado' WHERE id = ?",
                                (intentos, c["id"]))
                    fallos = u["fallos_consecutivos"] + 1
                    bloqueo = min(cfg["BLOQUEO_BASE"] * (2 ** (fallos - 1)), cfg["BLOQUEO_MAXIMO"])
                    con.execute(
                        "UPDATE usuario SET fallos_consecutivos = ?, bloqueado_hasta = ? WHERE id = ?",
                        (fallos, db.iso(ahora + bloqueo), u["id"]),
                    )
                    resultado = "codigo_agotado_usuario_bloqueado"
                else:
                    con.execute("UPDATE codigo_acceso SET intentos = ? WHERE id = ?", (intentos, c["id"]))
                    resultado = "codigo_incorrecto"
        con.execute("COMMIT")
    except Exception:
        con.execute("ROLLBACK")
        raise

    if resultado != "ok":
        bitacora.registrar("sesion.fallida", ref=usuario, detalle={"motivo": resultado},
                           usuario=dict(u) if u else None)
        return error("codigo_invalido", MSG_CODIGO, 401)

    iniciar_sesion(u)
    g.usuario = {k: u[k] for k in ("id", "usuario", "nombre", "correo", "rol")}
    bitacora.registrar("sesion.iniciada")
    return ok(_datos_sesion(g.usuario))


def _datos_sesion(u: dict) -> dict:
    perms = db.permisos_de(db.obtener(), u["id"], u["rol"])
    return {
        "usuario": u["usuario"], "nombre": u["nombre"], "rol": u["rol"],
        "rolNombre": db.ROLES.get(u["rol"], u["rol"]), "permisos": sorted(perms),
        "csrf": session.get("csrf"),
    }


@bp.get("/sesiones/actual")
@login_requerido
def actual():
    return ok(_datos_sesion(g.usuario))


@bp.delete("/sesiones/actual")
def salir():
    if g.get("usuario"):
        bitacora.registrar("sesion.cerrada")
    cerrar_sesion()
    return ok({"mensaje": "Sesión cerrada."})
