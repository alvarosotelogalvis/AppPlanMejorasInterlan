"""API de la vista Control y reglas por rol en el servidor (ADR-0031)."""
from __future__ import annotations

import copy
import json
import unittest

from base import PruebaApp

from appadmins import db

URL = "/api/v1/clientes/demo/control"


class Control(PruebaApp):
    def setUp(self):
        super().setUp()
        self.crear_usuario("jefe.demo", "administrador")
        r = self.app.test_cli_runner().invoke(args=["cargar-demo"])
        self.assertEqual(r.exit_code, 0, r.output)
        self.sesiones = {}

    # --- ayudas ---
    def como(self, usuario):
        """Cliente HTTP con sesión del usuario y su token CSRF."""
        if usuario not in self.sesiones:
            c = self.app.test_client()
            import re
            html = c.get("/entrar").get_data(as_text=True)
            token = re.search(r'name="csrf-token" content="([^"]+)"', html).group(1)
            c.post("/api/v1/codigos-acceso", json={"usuario": usuario}, headers={"X-CSRF-Token": token})
            r = c.post("/api/v1/sesiones", json={"usuario": usuario, "codigo": self.ultimo_codigo()},
                       headers={"X-CSRF-Token": token})
            self.assertEqual(r.status_code, 200, r.get_json())
            self.sesiones[usuario] = (c, r.get_json()["data"]["csrf"])
        return self.sesiones[usuario]

    def leer(self, usuario):
        c, _ = self.como(usuario)
        r = c.get(URL)
        self.assertEqual(r.status_code, 200)
        return r.get_json()["data"]

    def put(self, usuario, col, doc_id, doc):
        c, t = self.como(usuario)
        return c.put(f"{URL}/{col}/{doc_id}", json=doc, headers={"X-CSRF-Token": t})

    def borrar(self, usuario, col, doc_id):
        c, t = self.como(usuario)
        return c.delete(f"{URL}/{col}/{doc_id}", headers={"X-CSRF-Token": t})

    def plan(self, key="ses:PM-01"):
        return copy.deepcopy(self.leer("jefe.demo")["plans"][key.replace(":", "~")])

    def guardar_plan(self, usuario, p):
        return self.put(usuario, "plans", p["key"].replace(":", "~"), p)

    def aprobar(self, key="ses:PM-01"):
        p = self.plan(key)
        p.update(decision="aprobado", decDate="2026-12-01", decHist=[{"st": "aprobado", "date": "2026-12-01"}])
        r = self.guardar_plan("andres.admin", p)
        self.assertEqual(r.status_code, 200, r.get_json())
        return self.plan(key)


class Lectura(Control):
    def test_alcance_por_cliente_asignado(self):
        self.assertEqual(set(self.leer("jefe.demo")["platforms"]), {"ses", "esc"})
        carla = self.leer("carla.csm")
        self.assertEqual(set(carla["platforms"]), {"ses", "esc"})
        self.assertTrue(carla["plans"])

    def test_sin_asignacion_no_ve_el_cliente(self):
        c, _ = self.como("diana.csm")
        self.assertEqual(c.get(URL).status_code, 404)
        self.assertEqual(c.get("/api/v1/clientes").get_json()["data"], [])
        self.assertEqual(c.get("/clientes/demo").status_code, 404)

    def test_etag_devuelve_304_sin_cambios(self):
        c, _ = self.como("carla.csm")
        r = c.get(URL)
        etag = r.headers["ETag"]
        self.assertEqual(c.get(URL, headers={"If-None-Match": etag}).status_code, 304)
        self.aprobar()
        self.assertEqual(c.get(URL, headers={"If-None-Match": etag}).status_code, 200)

    def test_pagina_de_la_vista_sin_scripts_en_linea(self):
        c, _ = self.como("carla.csm")
        r = c.get("/clientes/demo")
        self.assertEqual(r.status_code, 200)
        csp = r.headers["Content-Security-Policy"]
        self.assertIn("script-src 'self'", csp)
        self.assertNotIn("unsafe-inline'; img", csp.split("script-src")[1].split(";")[0])
        html = r.get_data(as_text=True)
        arranque = json.loads(html.split('id="arranque">')[1].split("</script>")[0])
        self.assertEqual(arranque["usuario"]["nombre"], "Carla CSM")
        self.assertEqual(arranque["usuario"]["rol"], "csm")


class LaCsmSoloConsulta(Control):
    def test_no_escribe_en_ninguna_coleccion(self):
        p = self.plan()
        p["notes"] = "x"
        r = self.guardar_plan("carla.csm", p)
        self.assertEqual(r.status_code, 403)
        self.assertIn("consulta", r.get_json()["error"]["mensaje"])
        plat = copy.deepcopy(self.leer("jefe.demo")["platforms"]["ses"])
        plat["stages"]["plan"].update(st="hecho", val="conforme")
        self.assertEqual(self.put("carla.csm", "platforms", "ses", plat).status_code, 403)
        rev = {"id": "R1abc", "platform": "ses", "scope": "general", "ref": None, "dict": "observacion",
               "obs": "Falta evidencia", "date": "2026-12-01", "status": "abierta", "by": "Carla CSM"}
        self.assertEqual(self.put("carla.csm", "reviews", "R1abc", rev).status_code, 403)
        act = {"id": "A1abc", "platform": "ses", "plan": None, "date": "2026-12-01", "hours": 2, "type": "reunion",
               "desc": "Reunión", "by": "Carla CSM"}
        self.assertEqual(self.put("carla.csm", "acts", "A1abc", act).status_code, 403)
        self.assertEqual(self.put("carla.csm", "meta", "settings", {"mode": "oficial", "cutoff": "", "alloc": {}}).status_code, 403)
        self.assertEqual(self.put("andres.admin", "acts", "A1abc", act).status_code, 200)
        self.assertEqual(self.borrar("carla.csm", "acts", "A1abc").status_code, 403)

    def test_queda_en_la_bitacora_como_denegado(self):
        p = self.plan()
        p["notes"] = "x"
        self.guardar_plan("carla.csm", p)
        self.assertTrue(any(x["accion"] == "control.denegado" for x in self.bitacora()))


class ReglasDelAdministrador(Control):
    def test_registra_la_decision_y_el_servidor_firma(self):
        p = self.plan()
        p.update(notes="nota", updatedBy="Otra Persona")
        r = self.guardar_plan("andres.admin", p)
        self.assertEqual(r.status_code, 200, r.get_json())
        self.assertEqual(r.get_json()["data"]["doc"]["updatedBy"], "Andrés Administrador")
        self.assertEqual(self.aprobar()["decision"], "aprobado")

    def _aplicado_por(self, usuario, nombre):
        p = self.aprobar()
        p.update(state="prog", planStart="2026-12-02", planEnd="2026-12-20", owner=nombre)
        self.assertEqual(self.guardar_plan(usuario, p).status_code, 200)
        p = self.plan()
        p.update(state="ejec", chg="CHG-100")
        self.assertEqual(self.guardar_plan(usuario, p).status_code, 200)
        p = self.plan()
        for s in p["steps"]:
            s.update(done=True, doneDate="2026-12-05")
        p.update(state="aplic", doneDate="2026-12-05", appliedBy=nombre)
        self.assertEqual(self.guardar_plan(usuario, p).status_code, 200)
        return self.plan()

    def test_separacion_de_funciones(self):
        p = self._aplicado_por("andres.admin", "Andrés Administrador")
        p.update(state="verif", evidence="Revisado en la consola, captura en el acta.", verifDate="2026-12-06")
        r = self.guardar_plan("andres.admin", p)
        self.assertEqual(r.status_code, 403)
        self.assertIn("separación de funciones", r.get_json()["error"]["mensaje"])
        self.assertEqual(self.guardar_plan("jefe.demo", p).status_code, 200)

    def test_formato_invalido(self):
        p = self.plan()
        p["sev"] = "altisima"
        self.assertEqual(self.guardar_plan("andres.admin", p).status_code, 400)
        p = self.plan()
        self.assertEqual(self.put("andres.admin", "plans", "ses~PM-02", p).status_code, 400)
        self.assertEqual(self.put("andres.admin", "plans", "ses~PM-01", ["no", "objeto"]).status_code, 400)
        self.assertEqual(self.put("andres.admin", "otra", "x1", {}).status_code, 404)

    def test_crea_plataformas_y_cambia_ajustes(self):
        p = copy.deepcopy(self.leer("jefe.demo")["platforms"]["ses"])
        p.update(id="nueva", short="NUE")
        self.assertEqual(self.put("jefe.demo", "platforms", "nueva", p).status_code, 200)
        m = {"mode": "oficial", "cutoff": "", "alloc": {}}
        self.assertEqual(self.put("jefe.demo", "meta", "settings", m).status_code, 200)
        self.assertEqual(self.leer("carla.csm")["meta"]["mode"], "oficial")

    def test_quien_responde_una_observacion_no_la_cierra(self):
        rev = {"id": "R1abc", "platform": "ses", "scope": "general", "ref": None, "dict": "observacion",
               "obs": "Falta evidencia", "date": "2026-12-01", "status": "abierta", "by": "Andrés Administrador"}
        self.assertEqual(self.put("andres.admin", "reviews", "R1abc", rev).status_code, 200)
        r2 = dict(rev, response="Evidencia agregada", respBy="Andrés Administrador", respDate="2026-12-02")
        self.assertEqual(self.put("andres.admin", "reviews", "R1abc", r2).status_code, 200)
        r3 = dict(r2, status="cerrada")
        self.assertEqual(self.put("andres.admin", "reviews", "R1abc", r3).status_code, 403)
        self.assertEqual(self.put("jefe.demo", "reviews", "R1abc", r3).status_code, 200)

    def test_historial_solo_agrega(self):
        a = {"id": "L1abc", "ts": "2026-12-07T15:00:00Z", "by": "Andrés Administrador", "what": "x", "ref": None, "platform": "ses"}
        self.assertEqual(self.put("andres.admin", "audit", "L1abc", dict(a, by="Otra")).status_code, 403)
        self.assertEqual(self.put("andres.admin", "audit", "L1abc", a).status_code, 200)
        self.assertEqual(self.put("andres.admin", "audit", "L1abc", a).status_code, 403)
        self.assertEqual(self.borrar("jefe.demo", "audit", "L1abc").status_code, 403)

    def test_horas_validas(self):
        a = {"id": "A1abc", "platform": "ses", "plan": None, "date": "2026-12-01", "hours": 13, "type": "reunion",
             "desc": "Reunión", "by": "Andrés Administrador"}
        self.assertEqual(self.put("andres.admin", "acts", "A1abc", a).status_code, 400)

    def test_csrf_en_escrituras(self):
        c, _ = self.como("andres.admin")
        self.assertEqual(c.put(f"{URL}/plans/ses~PM-01", json=self.plan()).status_code, 403)

    def test_bitacora_con_antes_y_despues(self):
        p = self.plan()
        p["notes"] = "nota nueva"
        self.guardar_plan("andres.admin", p)
        guardado = [x for x in self.bitacora() if x["accion"] == "control.guardado"][-1]
        d = json.loads(guardado["detalle"])
        self.assertEqual(d["antes"]["notes"], "")
        self.assertEqual(d["despues"]["notes"], "nota nueva")

    def test_sin_sesion(self):
        self.assertEqual(self.app.test_client().get(URL).status_code, 401)


if __name__ == "__main__":
    unittest.main()
