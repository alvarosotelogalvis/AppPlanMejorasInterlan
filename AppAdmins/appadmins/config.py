"""Configuración de AppAdmins desde variables de entorno (ADR-0002, ADR-0008).

Nunca hay secretos en el código: en producción `APPADMINS_SECRET_KEY` y
`APPADMINS_CODIGO_KEY` son obligatorias.
"""
from __future__ import annotations

import os
from datetime import timedelta
from pathlib import Path

ENTORNOS = ("desarrollo", "pruebas", "produccion")


class ConfigError(RuntimeError):
    """La configuración no permite arrancar de forma segura."""


def _bool(valor: str | None, defecto: bool) -> bool:
    if valor is None or valor == "":
        return defecto
    return valor.strip().lower() in ("1", "true", "si", "sí", "yes")


def cargar(instance_path: str, extra: dict | None = None) -> dict:
    """Arma la configuración. `extra` (pruebas) tiene prioridad sobre el entorno."""
    extra = dict(extra or {})
    env = os.environ
    entorno = extra.get("ENTORNO") or env.get("APPADMINS_ENTORNO", "desarrollo")
    if entorno not in ENTORNOS:
        raise ConfigError(f"APPADMINS_ENTORNO debe ser uno de {ENTORNOS}.")
    produccion = entorno == "produccion"

    secret = extra.get("SECRET_KEY") or env.get("APPADMINS_SECRET_KEY")
    codigo_key = extra.get("CODIGO_KEY") or env.get("APPADMINS_CODIGO_KEY")
    if produccion and (not secret or not codigo_key):
        raise ConfigError("En producción se requieren APPADMINS_SECRET_KEY y APPADMINS_CODIGO_KEY.")
    if not secret:
        # Solo desarrollo/pruebas: clave aleatoria por proceso (las sesiones no sobreviven reinicios).
        secret = os.urandom(32).hex()
    if not codigo_key:
        codigo_key = secret

    correo = extra.get("CORREO") or env.get("APPADMINS_CORREO", "consola")
    if produccion and correo == "consola":
        raise ConfigError("El envío de códigos por consola no se permite en producción (ADR-0010).")

    cfg = {
        "ENTORNO": entorno,
        "SECRET_KEY": secret,
        "CODIGO_KEY": codigo_key,
        "BASE_DATOS": env.get("APPADMINS_BASE_DATOS") or str(Path(instance_path) / "appadmins.db"),
        "CORREO": correo,
        # Carpeta de planes sincronizada con OneDrive (ADR-0015); Graph en la iteración 4.
        "CARPETA_PLANES": env.get("APPADMINS_CARPETA_PLANES", ""),
        # Sesión (ADR-0008)
        "SESSION_COOKIE_NAME": "appadmins_sesion",
        "SESSION_COOKIE_HTTPONLY": True,
        "SESSION_COOKIE_SAMESITE": "Lax",
        "SESSION_COOKIE_SECURE": _bool(env.get("APPADMINS_COOKIE_SEGURA"), produccion),
        "SESION_INACTIVIDAD": timedelta(minutes=int(env.get("APPADMINS_SESION_INACTIVIDAD_MIN", "30"))),
        "SESION_MAXIMA": timedelta(hours=int(env.get("APPADMINS_SESION_MAXIMA_H", "10"))),
        "PERMANENT_SESSION_LIFETIME": timedelta(hours=int(env.get("APPADMINS_SESION_MAXIMA_H", "10"))),
        # Código de acceso (ADR-0008)
        "CODIGO_VIGENCIA": timedelta(minutes=5),
        "CODIGO_MAX_INTENTOS": 5,
        "ENVIO_ESPERA": timedelta(seconds=60),
        "ENVIO_MAX_HORA_USUARIO": 5,
        "ENVIO_MAX_HORA_IP": 20,
        "BLOQUEO_BASE": timedelta(minutes=5),
        "BLOQUEO_MAXIMO": timedelta(hours=24),
        "MAX_CONTENT_LENGTH": 2 * 1024 * 1024,
    }
    cfg.update(extra)
    return cfg
