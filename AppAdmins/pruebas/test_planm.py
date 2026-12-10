"""Portafolio por cliente desde los PlanM y sincronización (ADR-0031, iteración 3).

Las muestras de PlanM salen del núcleo real de AppTecnicos (generar_muestras.js).
"""
from __future__ import annotations

import copy
import json
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from base import PruebaApp

from appadmins import carpeta, create_app, db
from appadmins.correo import MemoriaSender

RAIZ = Path(__file__).resolve().parents[2]
GENERADOR = RAIZ / "AppTecnicos" / "pruebas" / "contrato" / "generar_muestras.js"
CLAVE = "clientedepruebanandu"


def firmar(datos: dict) -> dict:
    datos["integridad"] = {"algoritmo": "SHA-256", "hash": carpeta.hash_canonico(datos)}
    return datos


@unittest.skipIf(shutil.which("node") is None, "Node.js no está instalado")
class PruebaPlanM(PruebaApp):
    @classmethod
    def setUpClass(cls):
        cls.muestras = tempfile.TemporaryDirectory()
        r = subprocess.run(["node", str(GENERADOR), cls.muestras.name], capture_output=True, text=True,
                           encoding="utf-8", check=False)
        if r.returncode != 0:
            raise RuntimeError(r.stderr)

    @classmethod
    def tearDownClass(cls):
        cls.muestras.cleanup()

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.carpeta = Path(self.tmp.name) / "planes"
        shutil.copytree(self.muestras.name, self.carpeta)
        (self.carpeta / ".planm-carpeta.json").write_text("{}", encoding="utf-8")
        self.reloj = __import__("base").Reloj()
        self.correo = MemoriaSender()
        self.app = create_app({
            "ENTORNO": "pruebas", "SECRET_KEY": "s" * 32, "CODIGO_KEY": "c" * 32,
            "BASE_DATOS": str(Path(self.tmp.name) / "t.db"), "CORREO": "memoria", "CORREO_SENDER": self.correo,
            "RELOJ": self.reloj, "SESSION_COOKIE_SECURE": False, "CARPETA_PLANES": str(self.carpeta),
        })
        self.cli = self.app.test_client()
        self.crear_usuario("jefe.demo", "administrador")
        assert self.app.test_cli_runner().invoke(args=["cargar-demo"]).exit_code == 0  # equipo ficticio
        self.sesiones = {}

    # --- ayudas ---
    def como(self, usuario):
        if usuario not in self.sesiones:
            c = self.app.test_client()
            token = re.search(r'name="csrf-token" content="([^"]+)"', c.get("/entrar").get_data(as_text=True)).group(1)
            c.post("/api/v1/codigos-acceso", json={"usuario": usuario}, headers={"X-CSRF-Token": token})
            r = c.post("/api/v1/sesiones", json={"usuario": usuario, "codigo": self.ultimo_codigo()},
                       headers={"X-CSRF-Token": token})
            assert r.status_code == 200, r.get_json()
            self.sesiones[usuario] = (c, r.get_json()["data"]["csrf"])
        return self.sesiones[usuario]

    def get(self, usuario, url):
        c, _ = self.como(usuario)
        return c.get(url)

    def post(self, usuario, url, cuerpo):
        c, t = self.como(usuario)
        return c.post(url, json=cuerpo, headers={"X-CSRF-Token": t})

    def muestra(self, sol="SES") -> tuple[Path, dict]:
        f = next(self.carpeta.glob(f"PlanM-{sol}-*.json"))
        return f, json.loads(f.read_text(encoding="utf-8"))

    def id_de(self, usuario):
        with self.app.app_context():
            return db.obtener().execute("SELECT id FROM usuario WHERE usuario = ?", (usuario,)).fetchone()[0]

    def crear_cliente(self, csms=("carla.csm",)):
        r = self.post("jefe.demo", "/api/v1/clientes", {
            "clave": CLAVE, "nombre": "Cliente de Prueba Ñandú", "corto": "ÑANDÚ", "csms": [self.id_de(u) for u in csms],
        })
        self.assertEqual(r.status_code, 201, r.get_json())
        return r.get_json()["data"]["id"]

    def control(self, cid, usuario="jefe.demo"):
        return self.get(usuario, f"/api/v1/clientes/{cid}/control").get_json()["data"]

    def nuevo_planm(self, mutar, sol="SES", generado="2026-12-03T10:00:00.000Z", nombre=None):
        _f, d = self.muestra(sol)
        d = copy.deepcopy(d)
        mutar(d)
        d["generadoEn"] = generado
        firmar(d)
        nombre = nombre or f"PlanM-{sol}-ClienteDePruebaNandu-JosePerez-03122026.json"
        (self.carpeta / nombre).write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        return nombre


class Carpeta(PruebaPlanM):
    def test_lista_el_cliente_nuevo_con_sus_soluciones(self):
        r = self.get("jefe.demo", "/api/v1/carpeta")
        d = r.get_json()["data"]
        self.assertTrue(d["configurada"])
        self.assertGreaterEqual(d["validos"], 2)
        self.assertEqual([c["clave"] for c in d["clientesNuevos"]], [CLAVE])
        self.assertEqual(d["clientesNuevos"][0]["nombre"], "Cliente de Prueba Ñandú")
        self.assertEqual([s["solucion"] for s in d["clientesNuevos"][0]["soluciones"]], ["ESC", "SES"])

    def test_el_inicio_tiene_boton_para_volver_a_leer_la_carpeta(self):
        html = self.get("jefe.demo", "/").get_data(as_text=True)
        self.assertIn("Volver a leer la carpeta", html)
        self.assertIn("Leída a las", html)
        self.assertIn("Cliente de Prueba Ñandú", html)

    def test_solo_el_administrador(self):
        self.assertEqual(self.get("carla.csm", "/api/v1/carpeta").status_code, 403)
        r = self.post("carla.csm", "/api/v1/clientes", {"clave": CLAVE, "nombre": "X", "corto": "XX"})
        self.assertEqual(r.status_code, 403)

    def test_archivo_alterado_se_reporta_y_no_se_usa(self):
        f, d = self.muestra()
        d["meta"]["tecnico"] = "Otro"
        (self.carpeta / "PlanM-SES-Alterado-X-01012026.json").write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        (self.carpeta / "PlanM-roto.json").write_text("{no es json", encoding="utf-8")
        d2 = self.get("jefe.demo", "/api/v1/carpeta").get_json()["data"]
        errores = {e["archivo"]: e["error"] for e in d2["errores"]}
        self.assertIn("integridad", errores["PlanM-SES-Alterado-X-01012026.json"])
        self.assertIn("JSON", errores["PlanM-roto.json"])

    def test_variantes_del_nombre_del_cliente_se_agrupan(self):
        def otra_forma(d):
            d["meta"]["cliente"] = "CLIENTE DE PRUEBA ÑANDU"
        self.nuevo_planm(otra_forma)
        d = self.get("jefe.demo", "/api/v1/carpeta").get_json()["data"]
        self.assertEqual(len(d["clientesNuevos"]), 1)
        self.assertEqual(len(d["clientesNuevos"][0]["nombres"]), 2)


class CrearCliente(PruebaPlanM):
    def test_las_csm_asignadas_deben_ser_csm_activas(self):
        r = self.post("jefe.demo", "/api/v1/clientes", {"clave": CLAVE, "nombre": "Cliente", "corto": "CLI",
                                                        "csms": [self.id_de("andres.admin")]})
        self.assertEqual(r.status_code, 400)
        r = self.post("jefe.demo", "/api/v1/clientes", {"clave": CLAVE, "nombre": "Cliente", "corto": "CLI", "csms": ["no-existe"]})
        self.assertEqual(r.status_code, 400)

    def test_solo_la_csm_asignada_ve_el_cliente_nuevo(self):
        cid = self.crear_cliente()
        self.assertEqual(set(self.control(cid, "carla.csm")["platforms"]), {"ses", "esc"})
        self.assertEqual(self.get("diana.csm", f"/api/v1/clientes/{cid}/control").status_code, 404)

    def test_crea_plataformas_y_planes_desde_el_planm(self):
        cid = self.crear_cliente()
        self.assertEqual(cid, "cliente-de-prueba-nandu")
        d = self.control(cid)
        self.assertEqual(set(d["platforms"]), {"ses", "esc"})
        ses = d["platforms"]["ses"]
        self.assertEqual((ses["analyst"], ses["csm"], ses["admin"]), ("Persona jefe.demo",) * 3)
        self.assertEqual(ses["planm"]["tecnico"], "José Pérez")
        _f, src = self.muestra("SES")
        aplicables = [p for p in src["planes"] if not p.get("noAplica")]
        planes_ses = [p for p in d["plans"].values() if p["platform"] == "ses"]
        self.assertEqual(len(planes_ses), len(aplicables))
        a = d["plans"]["ses~" + src["planes"][0]["code"]]
        self.assertEqual(a["decision"], "aprobado")
        self.assertEqual(a["state"], "porprog")
        self.assertIn("Validado con el cliente", a["notes"])
        self.assertTrue(any(p.get("custom") for p in planes_ses))  # plan adicional del ingeniero
        self.assertNotIn("ses~" + src["planes"][2]["code"], d["plans"])  # "No aplica"
        self.assertTrue(any("plataforma creada" in x["what"] for x in d["audit"].values()))
        # Ya no aparece como cliente nuevo
        self.assertEqual(self.get("jefe.demo", "/api/v1/carpeta").get_json()["data"]["clientesNuevos"], [])

    def test_la_vista_valida_lo_importado(self):
        """Lo importado pasa las validaciones de formato del servidor al volver a guardarlo."""
        cid = self.crear_cliente()
        d = self.control(cid)
        c, t = self.como("andres.admin")
        for key, p in list(d["plans"].items())[:5]:
            if p["platform"] != "ses":
                continue
            p["notes"] = "ok"
            r = c.put(f"/api/v1/clientes/{cid}/control/plans/{key}", json=p, headers={"X-CSRF-Token": t})
            self.assertEqual(r.status_code, 200, r.get_json())


class Sincronizacion(PruebaPlanM):
    def setUp(self):
        super().setUp()
        self.cid = self.crear_cliente()
        _f, self.src = self.muestra("SES")
        self.codigos = [p["code"] for p in self.src["planes"]]

    def url(self, pid="ses"):
        return f"/api/v1/clientes/{self.cid}/plataformas/{pid}/sincronizacion"

    def estado(self, usuario="jefe.demo"):
        return {s["solucion"]: s for s in
                self.get(usuario, f"/api/v1/clientes/{self.cid}/planm").get_json()["data"]["soluciones"]}

    def cambio_tipico(self, d):
        p = d["planes"]
        p[1]["decision"] = "aprobado"  # antes rechazado
        p[1]["decHist"].append({"de": "rechazado", "a": "aprobado", "fecha": "2026-12-02T10:00:00.000Z"})
        p[1]["decDate"] = "2026-12-02"
        p[4]["rec"] = "Recomendación corregida por el ingeniero"
        p[5]["noAplica"] = True
        p[5]["observaciones"] = "No hay equipos de ese tipo."
        nuevo = copy.deepcopy(p[6])
        nuevo.update(id="ses.extra", code="PM-90", title="Plan nuevo del PlanM", decision="pendiente", decDate=None,
                     decHist=[], doneDate=None, state=None)
        p.append(nuevo)

    def test_al_dia_y_luego_actualizable(self):
        self.assertEqual(self.estado()["SES"]["estado"], "al_dia")
        self.nuevo_planm(self.cambio_tipico)
        self.assertEqual(self.estado()["SES"]["estado"], "actualizable")
        self.assertEqual(self.estado()["ESC"]["estado"], "al_dia")

    def test_la_csm_asignada_ve_todas_las_soluciones(self):
        self.assertEqual(set(self.estado("carla.csm")), {"SES", "ESC"})

    def test_vista_previa_de_cambios(self):
        self.nuevo_planm(self.cambio_tipico)
        d = self.get("carla.csm", self.url()).get_json()["data"]
        self.assertFalse(d["puedeAplicar"])
        c = d["cambios"]
        self.assertEqual([n["code"] for n in c["nuevos"]], ["PM-90"])
        self.assertEqual([(x["code"], x["de"], x["a"]) for x in c["decisiones"]], [(self.codigos[1], "rechazado", "aprobado")])
        self.assertIn(self.codigos[4], [t["code"] for t in c["textos"]])
        self.assertIn(self.codigos[5], [x["code"] for x in c["retirados"]])
        self.assertTrue(self.get("andres.admin", self.url()).get_json()["data"]["puedeAplicar"])

    def test_la_csm_no_aplica(self):
        archivo = self.nuevo_planm(self.cambio_tipico)
        h = self.get("jefe.demo", self.url()).get_json()["data"]["planm"]["hash"]
        r = self.post("carla.csm", self.url(), {"archivo": archivo, "hash": h, "decisiones": [], "textos": True})
        self.assertEqual(r.status_code, 403)

    def test_aplicar_respeta_el_seguimiento(self):
        # Seguimiento previo en un plan aprobado
        d = self.control(self.cid)
        key = "ses~" + self.codigos[4]
        p = d["plans"][key]
        p.update(notes="Seguimiento del analista", owner="Andrés Administrador")
        c, t = self.como("andres.admin")
        self.assertEqual(c.put(f"/api/v1/clientes/{self.cid}/control/plans/{key}", json=p,
                               headers={"X-CSRF-Token": t}).status_code, 200)

        archivo = self.nuevo_planm(self.cambio_tipico)
        prev = self.get("andres.admin", self.url()).get_json()["data"]
        cuerpo = {"archivo": archivo, "hash": prev["planm"]["hash"], "decisiones": [self.codigos[1]], "textos": True}
        self.assertEqual(self.post("andres.admin", self.url(), cuerpo).status_code, 400)  # falta la referencia
        cuerpo["ref"] = "Correo del cliente del 2-dic"
        r = self.post("andres.admin", self.url(), cuerpo)
        self.assertEqual(r.status_code, 200, r.get_json())
        self.assertEqual(r.get_json()["data"], {"nuevos": 1, "decisiones": 1, "textos": 1})

        d = self.control(self.cid)
        b = d["plans"]["ses~" + self.codigos[1]]
        self.assertEqual(b["decision"], "aprobado")
        self.assertEqual(b["decHist"][-1]["ref"], "Correo del cliente del 2-dic")
        e = d["plans"][key]
        self.assertEqual(e["rec"], "Recomendación corregida por el ingeniero")
        self.assertEqual(e["notes"], "Seguimiento del analista")
        self.assertIn("ses~PM-90", d["plans"])
        self.assertIn("ses~" + self.codigos[5], d["plans"])  # retirado: se informa, no se borra
        self.assertEqual(d["platforms"]["ses"]["planm"]["archivo"], archivo)
        self.assertEqual(self.estado()["SES"]["estado"], "al_dia")
        self.assertTrue(any("sincronizado" in x["what"] for x in d["audit"].values()))

    def test_decision_no_elegida_no_se_aplica(self):
        archivo = self.nuevo_planm(self.cambio_tipico)
        h = self.get("jefe.demo", self.url()).get_json()["data"]["planm"]["hash"]
        r = self.post("andres.admin", self.url(), {"archivo": archivo, "hash": h, "decisiones": [], "textos": False})
        self.assertEqual(r.get_json()["data"], {"nuevos": 1, "decisiones": 0, "textos": 0})
        self.assertEqual(self.control(self.cid)["plans"]["ses~" + self.codigos[1]]["decision"], "rechazado")

    def test_conflicto_si_llega_otro_planm(self):
        archivo = self.nuevo_planm(self.cambio_tipico)
        h = self.get("jefe.demo", self.url()).get_json()["data"]["planm"]["hash"]
        self.nuevo_planm(self.cambio_tipico, generado="2026-12-04T10:00:00.000Z",
                         nombre="PlanM-SES-ClienteDePruebaNandu-JosePerez-04122026.json")
        r = self.post("andres.admin", self.url(), {"archivo": archivo, "hash": h, "decisiones": [], "textos": False})
        self.assertEqual(r.status_code, 409)

    def test_importar_una_solucion_nueva(self):
        def otra_solucion(d):
            d["meta"].update(solucion="EDR", solucionNombre="EDR de prueba")
            d["plantilla"]["codigoSolucion"] = "EDR"
        self.nuevo_planm(otra_solucion, nombre="PlanM-EDR-ClienteDePruebaNandu-JosePerez-03122026.json")
        self.assertEqual(self.estado()["EDR"]["estado"], "sin_importar")
        url = f"/api/v1/clientes/{self.cid}/plataformas"
        self.assertEqual(self.post("carla.csm", url, {"solucion": "EDR"}).status_code, 403)
        r = self.post("andres.admin", url, {"solucion": "EDR"})
        self.assertEqual(r.status_code, 201, r.get_json())
        self.assertIn("edr", self.control(self.cid)["platforms"])
        self.assertEqual(self.post("jefe.demo", url, {"solucion": "EDR"}).status_code, 409)



class MisClientes(PruebaPlanM):
    """Inicio: buscador, un botón por solución y avisos de PlanM por importar o nuevos."""

    def setUp(self):
        super().setUp()
        self.cid = self.crear_cliente()

    cambio_tipico = Sincronizacion.cambio_tipico

    def html(self, usuario):
        r = self.get(usuario, "/")
        self.assertEqual(r.status_code, 200)
        return r.get_data(as_text=True)

    def otra_solucion(self, d):
        d["meta"].update(solucion="EDR", solucionNombre="EDR de prueba")
        d["plantilla"]["codigoSolucion"] = "EDR"

    def test_boton_por_solucion_con_sus_planes(self):
        html = self.html("jefe.demo")
        self.assertIn('id="buscar"', html)
        self.assertIn(f'/clientes/{self.cid}#plataforma/ses', html)
        self.assertIn(f'/clientes/{self.cid}#plataforma/esc', html)
        planes = [p for p in self.control(self.cid)["plans"].values() if p["platform"] == "ses"]
        aprobados = sum(1 for p in planes if p["decision"] == "aprobado")
        self.assertIn(f"{len(planes)} planes · {aprobados} aprobado", html)

    def test_solucion_por_importar(self):
        self.nuevo_planm(self.otra_solucion, nombre="PlanM-EDR-ClienteDePruebaNandu-JosePerez-03122026.json")
        html = self.html("jefe.demo")
        self.assertIn('data-solucion="EDR"', html)
        self.assertIn("Por importar", html)
        carla = self.html("carla.csm")
        self.assertIn("Por importar · la importa el Administrador", carla)
        self.assertNotIn('data-solucion="EDR"', carla)

    def test_aviso_de_planm_nuevo(self):
        self.nuevo_planm(self.cambio_tipico)
        html = self.html("jefe.demo")
        self.assertIn("PlanM nuevo de SES · Ver cambios", html)
        self.assertIn(f'/clientes/{self.cid}#datos', html)
        self.assertIn("PlanM nuevo de SES: lo revisa el Administrador", self.html("carla.csm"))

    def test_sin_carpeta_la_lista_igual_se_muestra(self):
        shutil.rmtree(self.carpeta)
        self.assertIn(f'/clientes/{self.cid}#plataforma/ses', self.html("jefe.demo"))


if __name__ == "__main__":
    unittest.main()
