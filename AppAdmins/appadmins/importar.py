"""Conversión de planes (plantilla o PlanM) al modelo de la vista Control (ADR-0014, ADR-0031).

La iteración 3 agrega la lectura de los PlanM de la carpeta y la sincronización.
"""
from __future__ import annotations

import json

from . import db

ETAPAS = ["plan", "lev", "ana", "pm", "qa", "ent", "dec", "eje", "cie"]
COLORES = ["#0000FF", "#E4032E", "#F7931E", "#2E9E44", "#7A3EB1", "#00A3E0", "#C9A400", "#6B6F86"]


def plataforma(codigo: str, nombre: str, analista: str, csm: str, admin: str, color: str,
               vendor: str = "", tipo: str = "") -> dict:
    pid = codigo.lower()
    return {
        "id": pid, "name": nombre, "short": codigo, "vendor": vendor, "kind": tipo,
        "analyst": analista, "csm": csm, "admin": admin, "color": color, "official": None,
        "stages": {k: {"st": "pend", "start": None, "end": None, "val": None, "valBy": None, "valDate": None, "note": ""}
                   for k in ETAPAS},
        "qa": {}, "planned": {"start": None, "end": None}, "notes": "",
    }


def plan(pid: str, src: dict, grupos: dict, responsable: str) -> dict:
    """Plan de la vista Control a partir de un plan de plantilla o de PlanM."""
    fase = int(src.get("phase") or 1)
    return {
        "key": f"{pid}:{src['code']}", "platform": pid, "code": src["code"], "srcKey": src.get("id") or src["code"],
        "title": src["title"], "sev": src["sev"], "phase": fase if fase in (1, 2, 3) else 1,
        "area": (grupos.get(src.get("grupo")) or {}).get("nombre", ""), "sec": src.get("sec") or "",
        "cur": src.get("cur") or "", "rec": src.get("rec") or "", "risk": src.get("risk") or "",
        "biz": src.get("biz") or "", "chgImpact": src.get("chgImpact") or "", "why": src.get("why") or "",
        "s1": src.get("s1") or "", "refs": src.get("refs") or {}, "impact": src.get("impact") or "",
        "effort": src.get("effort") or "", "benefit": src.get("benefit") or "", "ms": src.get("ms"),
        "decision": "pendiente", "decDate": None, "decHist": [], "state": "porprog", "owner": responsable,
        "planStart": None, "planEnd": None, "chg": None, "evidence": "", "doneDate": None, "verifDate": None,
        "verifBy": None, "revDate": None, "cycles": [], "notes": "",
        "steps": [{"t": t, "done": False, "doneDate": None} for t in (src.get("steps") or [])],
    }


def guardar_doc(con, cid: str, col: str, doc_id: str, doc: dict, plataforma_id: str | None, por: str) -> None:
    ahora = db.iso(db.ahora())
    con.execute(
        "INSERT OR REPLACE INTO control_doc (cliente_id, coleccion, doc_id, plataforma, datos, actualizado, actualizado_por) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (cid, col, doc_id, plataforma_id, json.dumps(doc, ensure_ascii=False), ahora, por),
    )
