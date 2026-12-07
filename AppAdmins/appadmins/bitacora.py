"""Bitácora de auditoría (ADR-0013, ADR-0031): solo se agregan filas; nunca guarda códigos de acceso."""
from __future__ import annotations

import json

from flask import g, has_request_context, request

from . import db


def ip_cliente() -> str:
    # Detrás del reverse proxy, ProxyFix (configurado en create_app) ya ajusta remote_addr.
    return (request.remote_addr or "desconocida") if has_request_context() else "local"


def registrar(accion: str, ref: str | None = None, detalle: dict | None = None,
              usuario: dict | None = None) -> None:
    con = db.obtener()
    u = usuario if usuario is not None else (g.get("usuario") if has_request_context() else None)
    con.execute(
        "INSERT INTO bitacora (ts, usuario_id, usuario, accion, ref, detalle, ip, correlacion) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (
            db.iso(db.ahora()),
            u["id"] if u else None,
            u["usuario"] if u else None,
            accion,
            ref,
            json.dumps(detalle, ensure_ascii=False, sort_keys=True) if detalle else None,
            ip_cliente(),
            g.get("correlacion") if has_request_context() else None,
        ),
    )
