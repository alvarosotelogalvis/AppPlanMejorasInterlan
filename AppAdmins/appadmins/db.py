"""Acceso a SQLite (ADR-0003, ADR-0013): WAL, foreign keys y una conexión por petición."""
from __future__ import annotations

import re
import secrets
import sqlite3
from datetime import datetime, timezone
from importlib import resources
from pathlib import Path

from flask import current_app, g

ESQUEMA_VERSION = 1

# Forma general del usuario al entrar (sin distinguir mayúsculas).
RX_USUARIO = re.compile(r"^[A-Za-z0-9._@+-]{1,120}$")
RX_CORREO = re.compile(r"^[a-z0-9._%+-]{1,64}@([a-z0-9-]+\.)+[a-z]{2,}$")


class UsuarioInvalido(ValueError):
    pass


def usuario_corporativo(valor: str, dominios: list[str]) -> str:
    """El usuario es el correo corporativo de la persona; ahí llega el código (ADR-0034). Devuelve el correo en minúsculas."""
    correo = (valor or "").strip().lower()
    if not RX_CORREO.match(correo) or len(correo) > 120:
        raise UsuarioInvalido("El usuario es el correo corporativo de la persona, por ejemplo nombre@" + dominios[0] + ".")
    if correo.split("@", 1)[1] not in dominios:
        raise UsuarioInvalido("El correo debe ser del dominio " + " o ".join("@" + d for d in dominios) + ".")
    return correo

ROLES = {
    "jefe": "Jefe de Customer Success",
    "csm": "Customer Success Manager",
    "analista": "Analista de ciberseguridad",
    "admin": "Administrador de la plataforma",
    "auditor": "Auditor",
    "admin_app": "Administrador de AppAdmins",
}

PERMISOS = {
    "planes.listar": "Ver los clientes y planes de su alcance",
    "planes.cargar": "Abrir el control de planes de un cliente",
    "planes.sincronizar": "Aplicar los cambios de un PlanM nuevo",
    "datos.exportar": "Exportar desde la vista Control",
    "auditoria.ver": "Ver la bitácora",
    "usuarios.gestionar": "Gestionar usuarios, roles, permisos y alcances",
}

ROL_PERMISOS = {
    "jefe": set(PERMISOS),
    "csm": {"planes.listar", "planes.cargar", "datos.exportar"},
    "analista": {"planes.listar", "planes.cargar", "datos.exportar"},
    "admin": {"planes.listar", "planes.cargar", "planes.sincronizar", "datos.exportar"},
    "auditor": {"planes.listar", "planes.cargar", "datos.exportar", "auditoria.ver"},
    # Solo gestiona usuarios y permisos; no ve clientes ni planes (ADR-0032).
    "admin_app": {"usuarios.gestionar"},
}


def ahora() -> datetime:
    """Hora actual en UTC; las pruebas la reemplazan con `app.config['RELOJ']`."""
    reloj = current_app.config.get("RELOJ")
    return reloj() if reloj else datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def de_iso(s: str) -> datetime:
    return datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def nuevo_id() -> str:
    return secrets.token_urlsafe(12)


def conectar(ruta: str) -> sqlite3.Connection:
    Path(ruta).parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(ruta, timeout=5, isolation_level=None)  # autocommit; transacciones explícitas
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    con.execute("PRAGMA journal_mode = WAL")
    con.execute("PRAGMA busy_timeout = 5000")
    return con


def obtener() -> sqlite3.Connection:
    if "db" not in g:
        g.db = conectar(current_app.config["BASE_DATOS"])
    return g.db


def cerrar(_exc=None) -> None:
    con = g.pop("db", None)
    if con is not None:
        con.close()


def inicializar(con: sqlite3.Connection) -> None:
    """Crea las tablas y carga roles y permisos. Es idempotente."""
    sql = resources.files("appadmins").joinpath("esquema.sql").read_text(encoding="utf-8")
    con.executescript(sql)
    con.execute("BEGIN")
    try:
        con.executemany("INSERT OR REPLACE INTO rol (clave, nombre) VALUES (?, ?)", ROLES.items())
        con.executemany("INSERT OR REPLACE INTO permiso (clave, descripcion) VALUES (?, ?)", PERMISOS.items())
        con.execute("DELETE FROM rol_permiso")
        con.executemany(
            "INSERT INTO rol_permiso (rol, permiso) VALUES (?, ?)",
            [(r, p) for r, ps in ROL_PERMISOS.items() for p in sorted(ps)],
        )
        if con.execute("SELECT COUNT(*) FROM esquema_version").fetchone()[0] == 0:
            con.execute("INSERT INTO esquema_version (version) VALUES (?)", (ESQUEMA_VERSION,))
        con.execute("COMMIT")
    except Exception:
        con.execute("ROLLBACK")
        raise


def permisos_de(con: sqlite3.Connection, usuario_id: str, rol: str) -> set[str]:
    """Permisos efectivos: los del rol + concedidos − revocados (revocar prevalece)."""
    base = {r["permiso"] for r in con.execute("SELECT permiso FROM rol_permiso WHERE rol = ?", (rol,))}
    for r in con.execute("SELECT permiso, conceder FROM usuario_permiso WHERE usuario_id = ?", (usuario_id,)):
        if r["conceder"]:
            base.add(r["permiso"])
    for r in con.execute("SELECT permiso FROM usuario_permiso WHERE usuario_id = ? AND conceder = 0", (usuario_id,)):
        base.discard(r["permiso"])
    return base
