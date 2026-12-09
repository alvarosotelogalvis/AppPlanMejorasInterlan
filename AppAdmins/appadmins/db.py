"""Acceso a SQLite (ADR-0003, ADR-0013): WAL, foreign keys y una conexión por petición."""
from __future__ import annotations

import re
import secrets
import sqlite3
from datetime import datetime, timezone
from importlib import resources
from pathlib import Path

from flask import current_app, g

ESQUEMA_VERSION = 2  # 2: dos roles (Administrador y CSM) y CSM asignadas por cliente (ADR-0038)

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

# Dos roles (ADR-0038): el Administrador gestiona usuarios y ve y edita todos los assessments;
# la CSM solo consulta los clientes que tiene asignados.
ROLES = {
    "administrador": "Administrador",
    "csm": "Customer Success Manager",
}
# Roles anteriores a ADR-0038 → rol nuevo; None: el usuario queda desactivado como CSM.
ROLES_ANTERIORES = {"jefe": "administrador", "admin_app": "administrador", "analista": None, "admin": None, "auditor": None}

PERMISOS = {
    "planes.listar": "Ver los clientes y planes de su alcance",
    "planes.cargar": "Abrir el control de planes de un cliente",
    "planes.sincronizar": "Aplicar los cambios de un PlanM nuevo",
    "datos.exportar": "Exportar desde la vista Control",
    "auditoria.ver": "Ver la bitácora",
    "usuarios.gestionar": "Gestionar usuarios, roles, permisos y alcances",
}

ROL_PERMISOS = {
    "administrador": set(PERMISOS),
    "csm": {"planes.listar", "planes.cargar", "datos.exportar"},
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
        fila = con.execute("SELECT version FROM esquema_version").fetchone()
        if fila is None:
            con.execute("INSERT INTO esquema_version (version) VALUES (?)", (ESQUEMA_VERSION,))
        elif fila[0] < 2:
            _migrar_a_dos_roles(con)
            con.execute("UPDATE esquema_version SET version = ?", (ESQUEMA_VERSION,))
        con.execute("DELETE FROM rol WHERE clave NOT IN (%s)" % ",".join("?" * len(ROLES)), list(ROLES))
        con.execute("COMMIT")
    except Exception:
        con.execute("ROLLBACK")
        raise


def _migrar_a_dos_roles(con: sqlite3.Connection) -> None:
    """ADR-0038: Jefe y Administrador de AppAdmins → Administrador; Analista, Administrador de la plataforma y
    Auditor quedan desactivados (como CSM, para poder reactivarlos). Cada CSM queda asignada a los clientes
    donde figuraba como CSM de alguna plataforma. Cada cambio queda en la bitácora."""
    import json
    ts = iso(datetime.now(timezone.utc))

    def bitacora(u, accion, detalle):
        con.execute("INSERT INTO bitacora (ts, usuario_id, usuario, accion, ref, detalle, ip) VALUES (?, ?, NULL, ?, ?, ?, 'local')",
                    (ts, None, accion, u["id"], json.dumps(detalle, ensure_ascii=False, sort_keys=True)))

    for u in con.execute("SELECT id, nombre, rol, activo FROM usuario").fetchall():
        if u["rol"] not in ROLES_ANTERIORES:
            continue
        nuevo = ROLES_ANTERIORES[u["rol"]]
        if nuevo:
            con.execute("UPDATE usuario SET rol = ?, actualizado = ? WHERE id = ?", (nuevo, ts, u["id"]))
            bitacora(u, "usuario.migrado", {"rolAnterior": u["rol"], "rol": nuevo})
        else:
            con.execute("UPDATE usuario SET rol = 'csm', activo = 0, actualizado = ? WHERE id = ?", (ts, u["id"]))
            bitacora(u, "usuario.migrado", {"rolAnterior": u["rol"], "rol": "csm", "activo": False})
    csm = {r["nombre"].casefold(): r["id"] for r in con.execute("SELECT id, nombre FROM usuario WHERE rol = 'csm' AND activo = 1")}
    for r in con.execute("SELECT cliente_id, datos FROM control_doc WHERE coleccion = 'platforms'").fetchall():
        nombre = (json.loads(r["datos"]).get("csm") or "").casefold()
        if nombre in csm:
            con.execute("INSERT OR IGNORE INTO cliente_csm (cliente_id, usuario_id) VALUES (?, ?)", (r["cliente_id"], csm[nombre]))


def clientes_de_csm(con: sqlite3.Connection, usuario_id: str) -> list[str]:
    return [r[0] for r in con.execute("SELECT cliente_id FROM cliente_csm WHERE usuario_id = ? ORDER BY cliente_id", (usuario_id,))]


def permisos_de(con: sqlite3.Connection, usuario_id: str, rol: str) -> set[str]:
    """Permisos efectivos: los del rol + concedidos − revocados (revocar prevalece)."""
    base = {r["permiso"] for r in con.execute("SELECT permiso FROM rol_permiso WHERE rol = ?", (rol,))}
    for r in con.execute("SELECT permiso, conceder FROM usuario_permiso WHERE usuario_id = ?", (usuario_id,)):
        if r["conceder"]:
            base.add(r["permiso"])
    for r in con.execute("SELECT permiso FROM usuario_permiso WHERE usuario_id = ? AND conceder = 0", (usuario_id,)):
        base.discard(r["permiso"])
    return base
