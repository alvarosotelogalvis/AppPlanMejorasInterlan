"""Portafolio por cliente desde los PlanM y sincronización (ADR-0031, iteración 3).

GET  /api/v1/carpeta                                          clientes de la carpeta aún sin crear (Jefe)
POST /api/v1/clientes                                         crea un cliente desde la carpeta e importa sus soluciones (Jefe)
GET  /api/v1/clientes/<c>/planm                               estado de los PlanM por solución
POST /api/v1/clientes/<c>/plataformas                         importa una solución nueva como plataforma (Jefe)
GET  /api/v1/clientes/<c>/plataformas/<p>/sincronizacion      cambios del PlanM más reciente
POST /api/v1/clientes/<c>/plataformas/<p>/sincronizacion      aplica los cambios elegidos (Administrador de la plataforma o Jefe)
"""
from __future__ import annotations

import json
import re
import secrets
from collections import Counter

from flask import Blueprint, current_app, g, request

from . import bitacora, carpeta, control, db, importar
from .seguridad import error, login_requerido, ok, permiso_requerido

bp = Blueprint("planm", __name__, url_prefix="/api/v1")

RX_SIGLA = re.compile(r"^[A-Za-z0-9ÁÉÍÓÚÑáéíóúñ .&-]{2,12}$")


class Rechazo(Exception):
    def __init__(self, status: int, codigo: str, mensaje: str):
        super().__init__(mensaje)
        self.status, self.codigo, self.mensaje = status, codigo, mensaje


def fuente() -> carpeta.FuenteCarpeta:
    return current_app.extensions["appadmins.fuente"]


def _cuerpo() -> dict:
    d = request.get_json(silent=True)
    return d if isinstance(d, dict) else {}


def _solo_jefe():
    if g.usuario["rol"] != "administrador":
        raise Rechazo(403, "prohibido", "Solo el Administrador puede hacer esto.")


def _claves_de(con, cid: str) -> set[str]:
    return {r["clave"] for r in con.execute("SELECT clave FROM cliente_alias WHERE cliente_id = ?", (cid,))}


def _planm_del_cliente(con, cid: str) -> list[carpeta.PlanM]:
    claves = _claves_de(con, cid)
    return [p for p in fuente().listar() if p.valido and p.clave in claves]


def _csms(con, ids) -> list[str]:
    """CSM que se asignan al cliente al crearlo (opcional, ADR-0038). Devuelve los ids de usuario."""
    if ids is None:
        return []
    if not isinstance(ids, list) or not all(isinstance(i, str) for i in ids):
        raise Rechazo(400, "datos_invalidos", "La lista de CSM no es válida.")
    validos = {r["id"] for r in con.execute(
        "SELECT id FROM usuario WHERE rol = 'csm' AND activo = 1 AND id IN (%s)" % ",".join("?" * len(ids)), ids)} if ids else set()
    if set(ids) - validos:
        raise Rechazo(400, "datos_invalidos", "Alguna de las personas elegidas no es una CSM activa.")
    return sorted(validos)


def _rev(con, cid: str) -> None:
    con.execute("UPDATE cliente SET rev = rev + 1 WHERE id = ?", (cid,))


def _historial(con, cid: str, pid: str, texto: str) -> None:
    """Registro en el historial de la vista Control (colección audit), además de la bitácora del servidor."""
    aid = "L" + secrets.token_hex(6)
    doc = {"id": aid, "ts": db.iso(db.ahora()), "by": g.usuario["nombre"], "what": texto[:400], "ref": None, "platform": pid}
    importar.guardar_doc(con, cid, "audit", aid, doc, pid, g.usuario["usuario"])


def _importar_plataforma(con, cid: str, p: carpeta.PlanM, analista: str, csm: str, admin: str, color: str) -> int:
    meta = p.meta
    plat = importar.plataforma(meta["solucion"], meta["solucionNombre"], analista, csm, admin, color)
    plat["planm"] = {"archivo": p.archivo, "hash": p.hash_archivo, "generadoEn": p.generado, "tecnico": meta.get("tecnico", "")}
    pid = plat["id"]
    importar.guardar_doc(con, cid, "platforms", pid, plat, pid, g.usuario["usuario"])
    grupos = importar.grupos_de(p.datos)
    n = 0
    for src in importar.planes_aplicables(p.datos):
        q = importar.plan_desde_planm(pid, src, grupos, analista, p.archivo)
        importar.guardar_doc(con, cid, "plans", q["key"].replace(":", "~"), q, pid, g.usuario["usuario"])
        n += 1
    con.execute(
        "INSERT INTO planm_importado (cliente_id, plataforma, archivo, hash, generado_en, importado, por, resumen) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (cid, pid, p.archivo, p.hash_archivo, p.generado, db.iso(db.ahora()), g.usuario["usuario"],
         json.dumps({"importacion": True, "planes": n})),
    )
    _historial(con, cid, pid, f"{meta['solucion']}: plataforma creada desde {p.archivo} ({n} planes, ingeniero {meta.get('tecnico', '')})")
    return n


def _equipo() -> tuple[str, str, str]:
    """Responsables internos de la plataforma en la vista Control. Con dos roles (ADR-0038) los gestiona el
    Administrador que la importa; la CSM no se asigna por plataforma sino por cliente (cliente_csm)."""
    n = g.usuario["nombre"]
    return n, n, n


def _responder(fn):
    """Convierte Rechazo en respuesta de error y maneja la transacción."""
    from functools import wraps

    @wraps(fn)
    def envoltura(*a, **kw):
        try:
            return fn(*a, **kw)
        except Rechazo as e:
            con = db.obtener()
            if con.in_transaction:
                con.execute("ROLLBACK")
            if e.status == 403:
                bitacora.registrar("planm.denegado", ref=request.path, detalle={"motivo": e.mensaje})
            return error(e.codigo, e.mensaje, e.status)
    return envoltura


# ------------------------------------------------------------------ carpeta y clientes nuevos
def clientes_nuevos(con) -> dict:
    vinculadas = {r["clave"] for r in con.execute("SELECT clave FROM cliente_alias")}
    archivos = fuente().listar()
    grupos: dict[str, list[carpeta.PlanM]] = {}
    for p in archivos:
        if p.valido and p.clave and p.clave not in vinculadas:
            grupos.setdefault(p.clave, []).append(p)
    res = []
    for clave, lista in sorted(grupos.items()):
        nombre = Counter(p.cliente for p in lista).most_common(1)[0][0]
        res.append({
            "clave": clave, "nombre": nombre, "nombres": sorted({p.cliente for p in lista}),
            "soluciones": [p.resumen() for _s, p in sorted(carpeta.ultimos_por_solucion(lista).items())],
        })
    errores = [p.resumen() for p in archivos if not p.valido]
    return {"configurada": fuente().configurada, "clientesNuevos": res, "errores": errores,
            "validos": sum(1 for p in archivos if p.valido)}


@bp.get("/carpeta")
@login_requerido
@_responder
def ver_carpeta():
    _solo_jefe()
    return ok(clientes_nuevos(db.obtener()))


@bp.post("/clientes")
@login_requerido
@_responder
def crear_cliente():
    _solo_jefe()
    d = _cuerpo()
    con = db.obtener()
    clave, nombre, corto = d.get("clave"), (d.get("nombre") or "").strip(), (d.get("corto") or "").strip()
    if not isinstance(clave, str) or not clave:
        raise Rechazo(400, "datos_invalidos", "Falta el cliente de la carpeta.")
    if not (2 <= len(nombre) <= 120) or not RX_SIGLA.match(corto):
        raise Rechazo(400, "datos_invalidos", "Escribe el nombre (2 a 120 caracteres) y una sigla de 2 a 12 caracteres.")
    lista = [p for p in fuente().listar() if p.valido and p.clave == clave]
    if not lista:
        raise Rechazo(404, "no_encontrado", "No hay PlanM válidos de ese cliente en la carpeta.")
    ultimos = carpeta.ultimos_por_solucion(lista)
    csms = _csms(con, d.get("csms"))

    con.execute("BEGIN IMMEDIATE")
    if con.execute("SELECT 1 FROM cliente_alias WHERE clave = ?", (clave,)).fetchone():
        raise Rechazo(409, "conflicto", "Ese cliente ya se creó.")
    base = carpeta.id_cliente(nombre)
    cid, i = base, 2
    while con.execute("SELECT 1 FROM cliente WHERE id = ?", (cid,)).fetchone():
        cid, i = f"{base}-{i}", i + 1
    con.execute("INSERT INTO cliente (id, nombre, corto, creado) VALUES (?, ?, ?, ?)", (cid, nombre, corto, db.iso(db.ahora())))
    con.execute("INSERT INTO cliente_alias (clave, cliente_id) VALUES (?, ?)", (clave, cid))
    total = 0
    for n, (sol, p) in enumerate(sorted(ultimos.items())):
        a, c, ad = _equipo()
        total += _importar_plataforma(con, cid, p, a, c, ad, importar.COLORES[n % len(importar.COLORES)])
    con.executemany("INSERT INTO cliente_csm (cliente_id, usuario_id) VALUES (?, ?)", [(cid, u) for u in csms])
    _rev(con, cid)
    bitacora.registrar("cliente.creado", ref=cid, detalle={"clave": clave, "soluciones": sorted(ultimos), "planes": total, "csms": csms})
    con.execute("COMMIT")
    return ok({"id": cid, "planes": total}, 201)


# ------------------------------------------------------------------ estado por solución
def _estado(con, cid: str, scope, archivos: list[carpeta.PlanM] | None = None) -> dict:
    """Estado de cada solución del cliente frente a la carpeta. `archivos` evita volver a leer la carpeta."""
    plats = control.plataformas(con, cid)
    claves = _claves_de(con, cid)
    todos = [p for p in (fuente().listar() if archivos is None else archivos) if p.clave in claves]
    ultimos = carpeta.ultimos_por_solucion(todos)
    filas = []
    for sol in sorted(set(ultimos) | {p.get("short") for p in plats.values() if p.get("planm")}):
        pid = sol.lower()
        if pid in plats and not (scope == control.TODOS or pid in scope):
            continue
        if pid not in plats and scope != control.TODOS:
            continue
        ult = ultimos.get(sol)
        imp = (plats.get(pid) or {}).get("planm")
        if pid not in plats:
            estado = "sin_importar"
        elif ult and imp and ult.hash_archivo != imp.get("hash") and ult.generado >= (imp.get("generadoEn") or ""):
            estado = "actualizable"
        else:
            estado = "al_dia"
        filas.append({"solucion": sol, "plataforma": pid if pid in plats else None,
                      "ultimo": ult.resumen() if ult else None, "importado": imp, "estado": estado})
    errores = [p.resumen() for p in todos if not p.valido]
    return {"configurada": fuente().configurada, "soluciones": filas, "errores": errores}


@bp.get("/clientes/<cid>/planm")
@permiso_requerido("planes.cargar")
@_responder
def estado_planm(cid: str):
    con = db.obtener()
    scope = control.alcance(con, g.usuario, cid)
    if scope is None:
        raise Rechazo(404, "no_encontrado", "Cliente no encontrado.")
    return ok(_estado(con, cid, scope))


@bp.post("/clientes/<cid>/plataformas")
@login_requerido
@_responder
def importar_solucion(cid: str):
    _solo_jefe()
    con = db.obtener()
    if control.alcance(con, g.usuario, cid) is None:
        raise Rechazo(404, "no_encontrado", "Cliente no encontrado.")
    d = _cuerpo()
    sol = d.get("solucion")
    p = carpeta.ultimos_por_solucion(_planm_del_cliente(con, cid)).get(sol)
    if not p:
        raise Rechazo(404, "no_encontrado", "No hay un PlanM válido de esa solución para este cliente.")
    con.execute("BEGIN IMMEDIATE")
    plats = control.plataformas(con, cid)
    if sol.lower() in plats:
        raise Rechazo(409, "conflicto", "Esa solución ya es una plataforma del cliente: usa la sincronización.")
    a, c, ad = _equipo()
    n = _importar_plataforma(con, cid, p, a, c, ad, importar.COLORES[len(plats) % len(importar.COLORES)])
    _rev(con, cid)
    bitacora.registrar("planm.importado", ref=f"{cid}/{sol.lower()}", detalle={"archivo": p.archivo, "planes": n})
    con.execute("COMMIT")
    return ok({"plataforma": sol.lower(), "planes": n}, 201)


# ------------------------------------------------------------------ sincronización
def _contexto_sync(con, cid: str, pid: str):
    scope = control.alcance(con, g.usuario, cid)
    plats = control.plataformas(con, cid)
    if scope is None or pid not in plats or not (scope == control.TODOS or pid in scope):
        raise Rechazo(404, "no_encontrado", "Plataforma no encontrada.")
    plat = plats[pid]
    ult = carpeta.ultimos_por_solucion(_planm_del_cliente(con, cid)).get(plat.get("short"))
    if not ult:
        raise Rechazo(404, "no_encontrado", "No hay un PlanM válido de esta solución en la carpeta.")
    planes = {r["doc_id"]: json.loads(r["datos"]) for r in con.execute(
        "SELECT doc_id, datos FROM control_doc WHERE cliente_id = ? AND coleccion = 'plans' AND plataforma = ?", (cid, pid))}
    return plat, ult, {p["key"]: p for p in planes.values()}


@bp.get("/clientes/<cid>/plataformas/<pid>/sincronizacion")
@permiso_requerido("planes.cargar")
@_responder
def ver_sincronizacion(cid: str, pid: str):
    con = db.obtener()
    plat, ult, planes = _contexto_sync(con, cid, pid)
    puede = g.usuario["rol"] == "administrador"
    return ok({
        "planm": ult.resumen(), "importado": plat.get("planm"),
        "puedeAplicar": puede and "planes.sincronizar" in g.permisos,
        "cambios": importar.diferencias(pid, planes, ult.datos),
    })


@bp.post("/clientes/<cid>/plataformas/<pid>/sincronizacion")
@login_requerido
@_responder
def aplicar_sincronizacion(cid: str, pid: str):
    con = db.obtener()
    d = _cuerpo()
    con.execute("BEGIN IMMEDIATE")
    plat, ult, planes = _contexto_sync(con, cid, pid)
    es_admin = g.usuario["rol"] == "administrador"
    if not es_admin or "planes.sincronizar" not in g.permisos:
        raise Rechazo(403, "prohibido", "La sincronización con el PlanM la aplica el Administrador.")
    if d.get("archivo") != ult.archivo or d.get("hash") != ult.hash_archivo:
        raise Rechazo(409, "conflicto", "Llegó un PlanM más reciente o el archivo cambió. Revisa los cambios de nuevo.")
    ref = (d.get("ref") or "").strip()
    elegidas = set(d.get("decisiones") or [])
    if elegidas and len(ref) < 6:
        raise Rechazo(400, "datos_invalidos", "Escribe la referencia del acta o del correo del cliente (mínimo 6 caracteres).")

    cambios = importar.diferencias(pid, planes, ult.datos)
    fuente_planes = {p["code"]: p for p in importar.planes_aplicables(ult.datos)}
    grupos = importar.grupos_de(ult.datos)
    hoy = db.iso(db.ahora())[:10]
    por_code = {p["code"]: p for p in planes.values()}
    hechos = {"nuevos": 0, "decisiones": 0, "textos": 0}

    for n in cambios["nuevos"]:
        q = importar.plan_desde_planm(pid, fuente_planes[n["code"]], grupos, plat.get("analyst", ""), ult.archivo)
        q.update(updatedAt=hoy, updatedBy=g.usuario["nombre"])
        importar.guardar_doc(con, cid, "plans", q["key"].replace(":", "~"), q, pid, g.usuario["usuario"])
        hechos["nuevos"] += 1
    for c in cambios["decisiones"]:
        if c["code"] not in elegidas:
            continue
        q = dict(por_code[c["code"]])
        fecha = c.get("fecha") or hoy
        hist = q.get("decHist") or ([{"st": q["decision"], "date": q.get("decDate")}] if q.get("decDate") else [])
        q.update(decision=c["a"], decDate=fecha, decRef=ref, decHist=[*hist, {"st": c["a"], "date": fecha, "ref": ref}],
                 updatedAt=hoy, updatedBy=g.usuario["nombre"])
        if c["a"] != "aprobado" and q.get("state") == "prog":
            q["state"] = "porprog"
        por_code[c["code"]] = q
        hechos["decisiones"] += 1
    if d.get("textos"):
        for t in cambios["textos"]:
            q = dict(por_code[t["code"]])
            q.update({k: v for k, v in importar._textos(fuente_planes[t["code"]], grupos).items() if k in t["campos"]})
            q.update(updatedAt=hoy, updatedBy=g.usuario["nombre"])
            por_code[t["code"]] = q
            hechos["textos"] += 1
    for code, q in por_code.items():
        if q is not planes.get(q["key"]):
            importar.guardar_doc(con, cid, "plans", q["key"].replace(":", "~"), q, pid, g.usuario["usuario"])

    plat = dict(plat)
    plat["planm"] = {"archivo": ult.archivo, "hash": ult.hash_archivo, "generadoEn": ult.generado,
                     "tecnico": ult.meta.get("tecnico", "")}
    importar.guardar_doc(con, cid, "platforms", pid, plat, pid, g.usuario["usuario"])
    con.execute(
        "INSERT INTO planm_importado (cliente_id, plataforma, archivo, hash, generado_en, importado, por, resumen) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (cid, pid, ult.archivo, ult.hash_archivo, ult.generado, db.iso(db.ahora()), g.usuario["usuario"], json.dumps(hechos)),
    )
    _historial(con, cid, pid, f"{plat.get('short')}: sincronizado con {ult.archivo}: {hechos['nuevos']} planes nuevos, "
                              f"{hechos['decisiones']} decisiones, {hechos['textos']} textos actualizados"
                              + (f" · {ref}" if ref else ""))
    _rev(con, cid)
    bitacora.registrar("planm.sincronizado", ref=f"{cid}/{pid}", detalle={"archivo": ult.archivo, **hechos,
                                                                          "decisionesElegidas": sorted(elegidas)})
    con.execute("COMMIT")
    return ok(hechos)
