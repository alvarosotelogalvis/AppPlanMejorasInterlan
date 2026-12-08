"""Consulta de la bitácora del servidor (ADR-0016: permiso auditoria.ver; iteración 4).

GET /api/v1/bitacora?desde=AAAA-MM-DD&hasta=AAAA-MM-DD&usuario=&accion=&ref=&pagina=1
GET /api/v1/bitacora?…&formato=csv      (máximo 10 000 filas)
"""
from __future__ import annotations

import csv
import io
import re

from flask import Blueprint, Response, request

from . import bitacora, db
from .seguridad import error, ok, permiso_requerido

bp = Blueprint("auditoria", __name__, url_prefix="/api/v1/bitacora")

POR_PAGINA = 50
MAX_CSV = 10000
RX_FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _filtros():
    a = request.args
    where, params = [], []
    for campo, op in (("desde", ">="), ("hasta", "<")):
        v = a.get(campo, "")
        if v:
            if not RX_FECHA.match(v):
                return None, None, "Fecha no válida (AAAA-MM-DD)."
            where.append(f"ts {op} ?")
            params.append(v + ("T00:00:00Z" if campo == "desde" else "T23:59:59Z~"))
    if a.get("usuario"):
        where.append("usuario = ?")
        params.append(a["usuario"][:120])
    if a.get("accion"):
        where.append("accion = ?")
        params.append(a["accion"][:64])
    if a.get("ref"):
        where.append("ref LIKE ? ESCAPE '\\'")
        params.append("%" + re.sub(r"([%_\\])", r"\\\1", a["ref"][:120]) + "%")
    return (" WHERE " + " AND ".join(where)) if where else "", params, None


@bp.get("")
@permiso_requerido("auditoria.ver")
def consultar():
    where, params, err = _filtros()
    if err:
        return error("datos_invalidos", err, 400)
    con = db.obtener()
    if request.args.get("formato") == "csv":
        filas = con.execute(f"SELECT ts, usuario, accion, ref, ip, correlacion, detalle FROM bitacora{where} "
                            f"ORDER BY id DESC LIMIT {MAX_CSV}", params).fetchall()
        buf = io.StringIO()
        w = csv.writer(buf, delimiter=";", quoting=csv.QUOTE_ALL, lineterminator="\r\n")
        w.writerow(["Fecha (UTC)", "Usuario", "Acción", "Referencia", "IP", "Correlación", "Detalle"])
        for f in filas:
            w.writerow([f["ts"], f["usuario"] or "", f["accion"], f["ref"] or "", f["ip"] or "", f["correlacion"] or "",
                        f["detalle"] or ""])
        bitacora.registrar("bitacora.exportada", detalle={"filas": len(filas), "filtros": dict(request.args)})
        return Response("﻿" + buf.getvalue(), mimetype="text/csv; charset=utf-8",
                        headers={"Content-Disposition": f"attachment; filename=bitacora_{db.iso(db.ahora())[:10]}.csv"})
    try:
        pagina = max(1, int(request.args.get("pagina", "1")))
    except ValueError:
        pagina = 1
    total = con.execute(f"SELECT COUNT(*) FROM bitacora{where}", params).fetchone()[0]
    filas = con.execute(f"SELECT id, ts, usuario, accion, ref, ip, correlacion, detalle FROM bitacora{where} "
                        "ORDER BY id DESC LIMIT ? OFFSET ?", [*params, POR_PAGINA, (pagina - 1) * POR_PAGINA]).fetchall()
    acciones = [r["accion"] for r in con.execute("SELECT DISTINCT accion FROM bitacora ORDER BY accion")]
    return ok({
        "filas": [dict(f) for f in filas], "total": total, "pagina": pagina,
        "paginas": max(1, -(-total // POR_PAGINA)), "acciones": acciones,
    })
