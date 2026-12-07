"""Conversión de planes (plantilla o PlanM) al modelo de la vista Control y sincronización (ADR-0014, ADR-0031).

Reglas de la sincronización con un PlanM nuevo:
- Planes nuevos del PlanM: se agregan pendientes de programar.
- Decisión del cliente: el administrador de la plataforma elige cuáles cambios aplica.
- Textos del plan (título, actual, recomendación, riesgo…): se actualizan si el administrador lo acepta.
- Nunca se toca el seguimiento: estado, pasos, fechas, horas, revisiones, evidencia.
- Planes que ya no están o que el técnico marcó "No aplica": solo se informan; no se borran.
"""
from __future__ import annotations

import json

from . import db

ETAPAS = ["plan", "lev", "ana", "pm", "qa", "ent", "dec", "eje", "cie"]
COLORES = ["#0000FF", "#E4032E", "#F7931E", "#2E9E44", "#7A3EB1", "#00A3E0", "#C9A400", "#6B6F86"]
DECISIONES = {"pendiente", "aprobado", "diferido", "rechazado"}
CAMPOS_TEXTO = ["title", "sev", "phase", "area", "sec", "cur", "rec", "risk", "biz", "chgImpact", "why", "s1",
                "refs", "impact", "effort", "benefit", "ms"]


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


def _textos(src: dict, grupos: dict) -> dict:
    fase = int(src.get("phase") or 1)
    return {
        "title": src["title"], "sev": src["sev"], "phase": fase if fase in (1, 2, 3) else 1,
        "area": src.get("area") or (grupos.get(src.get("grupo")) or {}).get("nombre", ""), "sec": src.get("sec") or "",
        "cur": src.get("cur") or "", "rec": src.get("rec") or "", "risk": src.get("risk") or "",
        "biz": src.get("biz") or "", "chgImpact": src.get("chgImpact") or "", "why": src.get("why") or "",
        "s1": src.get("s1") or "", "refs": src.get("refs") or {}, "impact": src.get("impact") or "",
        "effort": src.get("effort") or "", "benefit": src.get("benefit") or "", "ms": src.get("ms") or None,
    }


def plan(pid: str, src: dict, grupos: dict, responsable: str) -> dict:
    """Plan de la vista Control a partir de un plan de plantilla o de PlanM (sin decisión)."""
    return {
        "key": f"{pid}:{src['code']}", "platform": pid, "code": src["code"], "srcKey": src.get("id") or src["code"],
        **_textos(src, grupos),
        "decision": "pendiente", "decDate": None, "decHist": [], "state": "porprog", "owner": responsable,
        "planStart": None, "planEnd": None, "chg": None, "evidence": "", "doneDate": None, "verifDate": None,
        "verifBy": None, "revDate": None, "cycles": [], "notes": "",
        "steps": [{"t": t, "done": False, "doneDate": None} for t in (src.get("steps") or [])],
    }


def _hist_planm(src: dict) -> list[dict]:
    return [{"st": h["a"], "date": str(h["fecha"])[:10]} for h in (src.get("decHist") or []) if h.get("a") in DECISIONES]


def plan_desde_planm(pid: str, src: dict, grupos: dict, responsable: str, archivo: str) -> dict:
    q = plan(pid, src, grupos, responsable)
    q["origenPlanM"] = True
    if src.get("origen") == "propio":
        q["custom"] = True
    if src.get("decision") in DECISIONES and src["decision"] != "pendiente":
        q["decision"] = src["decision"]
        q["decDate"] = src.get("decDate")
        q["decHist"] = _hist_planm(src) or ([{"st": src["decision"], "date": src["decDate"]}] if src.get("decDate") else [])
        q["decRef"] = f"PlanM {archivo}"
    if src.get("observaciones"):
        q["notes"] = f"Observaciones del ingeniero: {src['observaciones']}"
    return q


def planes_aplicables(datos: dict) -> list[dict]:
    return [p for p in datos.get("planes") or [] if not p.get("noAplica")]


def grupos_de(datos: dict) -> dict:
    return {g["id"]: g for g in datos.get("grupos") or []}


def _j(v) -> str:
    return json.dumps(v, sort_keys=True, ensure_ascii=False)


def diferencias(pid: str, planes_control: dict, datos: dict) -> dict:
    """Qué cambia en la plataforma si se sincroniza con este PlanM. `planes_control`: key → plan."""
    grupos = grupos_de(datos)
    fuente = {p["code"]: p for p in planes_aplicables(datos)}
    no_aplica = {p["code"]: p for p in datos.get("planes") or [] if p.get("noAplica")}
    actuales = {p["code"]: p for p in planes_control.values() if p.get("platform") == pid}

    nuevos, decisiones, textos, aplicados, retirados = [], [], [], [], []
    for code, src in fuente.items():
        q = actuales.get(code)
        if not q:
            nuevos.append({"code": code, "title": src["title"], "sev": src["sev"], "decision": src.get("decision")})
            continue
        if src.get("decision") in DECISIONES and src["decision"] != q.get("decision"):
            decisiones.append({
                "code": code, "title": q.get("title"), "de": q.get("decision"), "a": src["decision"],
                "fecha": src.get("decDate"), "estado": q.get("state"),
                "enCurso": src["decision"] != "aprobado" and q.get("state") not in ("porprog", "prog"),
            })
        t = _textos(src, grupos)
        campos = [k for k in CAMPOS_TEXTO if _j(t.get(k)) != _j(q.get(k))]
        if campos:
            textos.append({"code": code, "title": q.get("title"), "campos": campos})
        if src.get("state") == "aplic" and q.get("state") not in ("aplic", "verif"):
            aplicados.append({"code": code, "title": q.get("title"), "doneDate": src.get("doneDate"), "estado": q.get("state")})
    for code, q in actuales.items():
        if q.get("origenPlanM") and code not in fuente:
            motivo = "El ingeniero lo marcó «No aplica»" if code in no_aplica else "Ya no está en el PlanM"
            if code in no_aplica and no_aplica[code].get("observaciones"):
                motivo += f": {no_aplica[code]['observaciones']}"
            retirados.append({"code": code, "title": q.get("title"), "motivo": motivo, "estado": q.get("state")})
    return {"nuevos": nuevos, "decisiones": decisiones, "textos": textos, "aplicados": aplicados, "retirados": retirados}


def guardar_doc(con, cid: str, col: str, doc_id: str, doc: dict, plataforma_id: str | None, por: str) -> None:
    ahora = db.iso(db.ahora())
    con.execute(
        "INSERT OR REPLACE INTO control_doc (cliente_id, coleccion, doc_id, plataforma, datos, actualizado, actualizado_por) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (cid, col, doc_id, plataforma_id, json.dumps(doc, ensure_ascii=False), ahora, por),
    )
