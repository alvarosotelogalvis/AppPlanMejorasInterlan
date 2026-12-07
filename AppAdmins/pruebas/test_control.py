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
        self.crear_usuario("jefe.demo", "jefe")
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
    def test_alcance_por_plataforma_asignada(self):
        self.assertEqual(set(self.leer("jefe.demo")["platforms"]), {"ses", "esc"})
        self.assertEqual(set(self.leer("aura.auditora")["platforms"]), {"ses", "esc"})
        self.assertEqual(set(self.leer("carla.csm")["platforms"]), {"ses", "esc"})
        ana = self.leer("ana.analista")
        self.assertEqual(set(ana["platforms"]), {"ses"})
        self.assertTrue(ana["plans"])
        self.assertTrue(all(p["platform"] == "ses" for p in ana["plans"].values()))

    def test_sin_asignacion_no_ve_el_cliente(self):
        self.crear_usuario("otra.csm", "csm")
        c, _ = self.como("otra.csm")
        self.assertEqual(c.get(URL).status_code, 404)
        self.assertEqual(c.get("/api/v1/clientes").get_json()["data"], [])
        self.assertEqual(c.get("/clientes/demo").status_code, 404)

    def test_etag_devuelve_304_sin_cambios(self):
        c, _ = self.como("ana.analista")
        r = c.get(URL)
        etag = r.headers["ETag"]
        self.assertEqual(c.get(URL, headers={"If-None-Match": etag}).status_code, 304)
        self.aprobar()
        self.assertEqual(c.get(URL, headers={"If-None-Match": etag}).status_code, 200)

    def test_pagina_de_la_vista_sin_scripts_en_linea_ni_datos_de_otros(self):
        c, _ = self.como("ana.analista")
        r = c.get("/clientes/demo")
        self.assertEqual(r.status_code, 200)
        csp = r.headers["Content-Security-Policy"]
        self.assertIn("script-src 'self'", csp)
        self.assertNotIn("unsafe-inline'; img", csp.split("script-src")[1].split(";")[0])
        html = r.get_data(as_text=True)
        arranque = json.loads(html.split('id="arranque">')[1].split("</script>")[0])
        self.assertEqual(arranque["usuario"]["nombre"], "Ana Analista")
        self.assertNotIn("Aura Auditora", [u["nombre"] for u in arranque["usuarios"]])


class ReglasPlanes(Control):
    def test_el_analista_no_registra_la_decision_del_cliente(self):
        p = self.plan()
        p["decision"] = "aprobado"
        r = self.guardar_plan("ana.analista", p)
        self.assertEqual(r.status_code, 403)
        self.assertIn("administrador de la plataforma", r.get_json()["error"]["mensaje"])

    def test_la_csm_no_ejecuta_planes(self):
        p = self.plan()
        p["notes"] = "x"
        self.assertEqual(self.guardar_plan("carla.csm", p).status_code, 403)

    def test_analista_de_otra_plataforma(self):
        p = self.plan("esc:PM-01")
        p["notes"] = "x"
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 403)

    def test_programar_exige_fechas_y_responsable(self):
        p = self.aprobar()
        p.update(state="prog", planStart=None, planEnd=None)
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 403)
        p.update(planStart="2026-12-02", planEnd="2026-12-20", owner="Ana Analista")
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 200)

    def test_transicion_no_permitida(self):
        p = self.aprobar()
        p["state"] = "aplic"
        r = self.guardar_plan("ana.analista", p)
        self.assertEqual(r.status_code, 403)
        self.assertIn("No se puede pasar", r.get_json()["error"]["mensaje"])

    def test_sin_aprobacion_no_se_programa(self):
        p = self.plan()
        p.update(state="prog", planStart="2026-12-02", planEnd="2026-12-20")
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 403)

    def _hasta_aplicado(self, quien_aplica):
        p = self.aprobar()
        p.update(state="prog", planStart="2026-12-02", planEnd="2026-12-20", owner="Ana Analista")
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 200)
        p = self.plan()
        p.update(state="ejec", chg="CHG-100")
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 200)
        p = self.plan()
        for s in p["steps"]:
            s.update(done=True, doneDate="2026-12-05")
        p.update(state="aplic", doneDate="2026-12-05", appliedBy=quien_aplica[1])
        self.assertEqual(self.guardar_plan(quien_aplica[0], p).status_code, 200)
        return self.plan()

    def test_solo_el_administrador_verifica_y_no_quien_aplico(self):
        p = self._hasta_aplicado(("ana.analista", "Ana Analista"))
        p.update(state="verif", evidence="Revisado en la consola, captura en el acta.", verifDate="2026-12-06",
                 verifBy="Ana Analista")
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 403)
        p["verifBy"] = "Andrés Administrador"
        self.assertEqual(self.guardar_plan("andres.admin", p).status_code, 200)

    def test_separacion_de_funciones(self):
        p = self._hasta_aplicado(("andres.admin", "Andrés Administrador"))
        p.update(state="verif", evidence="Revisado en la consola, captura en el acta.", verifDate="2026-12-06")
        r = self.guardar_plan("andres.admin", p)
        self.assertEqual(r.status_code, 403)
        self.assertIn("separación de funciones", r.get_json()["error"]["mensaje"])

    def test_verificar_exige_evidencia(self):
        p = self._hasta_aplicado(("ana.analista", "Ana Analista"))
        p.update(state="verif", evidence="")
        self.assertEqual(self.guardar_plan("andres.admin", p).status_code, 403)

    def test_plan_nuevo_solo_desde_el_formulario_y_pendiente(self):
        p = self.plan()
        p.update(key="ses:PM-99", code="PM-99", srcKey="ses:PM-99")
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 403)
        p["custom"] = True
        p["decision"] = "aprobado"
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 403)
        p["decision"] = "pendiente"
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 200)

    def test_el_servidor_firma_quien_y_cuando(self):
        p = self.plan()
        p.update(notes="nota", updatedBy="Otra Persona")
        r = self.guardar_plan("ana.analista", p)
        self.assertEqual(r.get_json()["data"]["doc"]["updatedBy"], "Ana Analista")

    def test_formato_invalido(self):
        p = self.plan()
        p["sev"] = "altisima"
        self.assertEqual(self.guardar_plan("ana.analista", p).status_code, 400)
        p = self.plan()
        self.assertEqual(self.put("ana.analista", "plans", "ses~PM-02", p).status_code, 400)
        self.assertEqual(self.put("ana.analista", "plans", "ses~PM-01", ["no", "objeto"]).status_code, 400)
        self.assertEqual(self.put("ana.analista", "otra", "x1", {}).status_code, 404)


class ReglasPlataformasYRevisiones(Control):
    def plat(self, pid="ses"):
        return copy.deepcopy(self.leer("jefe.demo")["platforms"][pid])

    def test_qa_solo_la_csm(self):
        p = self.plat()
        p["qa"] = {"inv": {"st": "conforme", "by": "Ana Analista", "date": "2026-12-01", "note": ""}}
        self.assertEqual(self.put("ana.analista", "platforms", "ses", p).status_code, 403)
        p["qa"]["inv"]["by"] = "Carla CSM"
        self.assertEqual(self.put("carla.csm", "platforms", "ses", p).status_code, 200)

    def test_asignaciones_solo_la_jefatura(self):
        p = self.plat()
        p["analyst"] = "Bruno Analista"
        self.assertEqual(self.put("carla.csm", "platforms", "ses", p).status_code, 403)
        self.assertEqual(self.put("jefe.demo", "platforms", "ses", p).status_code, 200)
        self.assertEqual(set(self.leer("bruno.analista")["platforms"]), {"ses", "esc"})

    def test_etapas_por_responsable(self):
        p = self.plat()
        p["stages"]["ent"]["st"] = "hecho"
        self.assertEqual(self.put("ana.analista", "platforms", "ses", p).status_code, 403)
        p = self.plat()
        p["stages"]["plan"].update(st="hecho", val="conforme")
        self.assertEqual(self.put("ana.analista", "platforms", "ses", p).status_code, 403)
        self.assertEqual(self.put("carla.csm", "platforms", "ses", p).status_code, 200)

    def test_solo_la_jefatura_crea_plataformas(self):
        p = self.plat()
        p.update(id="nueva", short="NUE")
        self.assertEqual(self.put("carla.csm", "platforms", "nueva", p).status_code, 403)
        self.assertEqual(self.put("jefe.demo", "platforms", "nueva", p).status_code, 200)

    def test_revisiones(self):
        rev = {"id": "R1abc", "platform": "ses", "scope": "general", "ref": None, "dict": "observacion",
               "obs": "Falta evidencia", "date": "2026-12-01", "status": "abierta", "by": "Carla CSM"}
        self.assertEqual(self.put("ana.analista", "reviews", "R1abc", rev).status_code, 403)
        self.assertEqual(self.put("carla.csm", "reviews", "R1abc", rev).status_code, 200)
        r2 = dict(rev, obs="cambiada por el analista")
        self.assertEqual(self.put("ana.analista", "reviews", "R1abc", r2).status_code, 403)
        r3 = dict(rev, response="Evidencia agregada", respBy="Ana Analista", respDate="2026-12-02")
        self.assertEqual(self.put("ana.analista", "reviews", "R1abc", r3).status_code, 200)
        r4 = dict(r3, status="cerrada")
        self.assertEqual(self.put("carla.csm", "reviews", "R1abc", r4).status_code, 200)


class ReglasVarias(Control):
    def act(self, por="Ana Analista", id_="A1abc"):
        return {"id": id_, "platform": "ses", "plan": None, "date": "2026-12-01", "hours": 2, "type": "reunion",
                "desc": "Reunión", "by": por}

    def test_actividades_propias(self):
        self.assertEqual(self.put("ana.analista", "acts", "A1abc", self.act()).status_code, 200)
        self.assertEqual(self.put("andres.admin", "acts", "A1abc", self.act()).status_code, 403)
        self.assertEqual(self.borrar("andres.admin", "acts", "A1abc").status_code, 403)
        self.assertEqual(self.put("carla.csm", "acts", "A1abc", self.act()).status_code, 200)
        self.assertEqual(self.borrar("ana.analista", "acts", "A1abc").status_code, 200)

    def test_horas_validas(self):
        a = self.act()
        a["hours"] = 13
        self.assertEqual(self.put("ana.analista", "acts", "A1abc", a).status_code, 400)

    def test_historial_solo_agrega(self):
        a = {"id": "L1abc", "ts": "2026-12-07T15:00:00Z", "by": "Ana Analista", "what": "x", "ref": None, "platform": "ses"}
        self.assertEqual(self.put("ana.analista", "audit", "L1abc", dict(a, by="Otra")).status_code, 403)
        self.assertEqual(self.put("ana.analista", "audit", "L1abc", a).status_code, 200)
        self.assertEqual(self.put("ana.analista", "audit", "L1abc", a).status_code, 403)
        self.assertEqual(self.borrar("jefe.demo", "audit", "L1abc").status_code, 403)

    def test_ajustes_solo_la_jefatura(self):
        m = {"mode": "oficial", "cutoff": "", "alloc": {}}
        self.assertEqual(self.put("carla.csm", "meta", "settings", m).status_code, 403)
        self.assertEqual(self.put("jefe.demo", "meta", "settings", m).status_code, 200)
        self.assertEqual(self.leer("ana.analista")["meta"]["mode"], "oficial")

    def test_el_auditor_es_de_solo_lectura(self):
        p = self.plan()
        p["notes"] = "x"
        r = self.guardar_plan("aura.auditora", p)
        self.assertEqual(r.status_code, 403)
        self.assertIn("solo lectura", r.get_json()["error"]["mensaje"])

    def test_csrf_en_escrituras(self):
        c, _ = self.como("ana.analista")
        p = self.plan()
        self.assertEqual(c.put(f"{URL}/plans/ses~PM-01", json=p).status_code, 403)

    def test_bitacora_con_antes_y_despues_y_denegados(self):
        p = self.plan()
        p["notes"] = "nota nueva"
        self.guardar_plan("ana.analista", p)
        p["decision"] = "aprobado"
        self.guardar_plan("ana.analista", p)
        b = self.bitacora()
        guardado = [x for x in b if x["accion"] == "control.guardado"][-1]
        d = json.loads(guardado["detalle"])
        self.assertEqual(d["antes"]["notes"], "")
        self.assertEqual(d["despues"]["notes"], "nota nueva")
        self.assertTrue(any(x["accion"] == "control.denegado" for x in b))

    def test_sin_sesion(self):
        self.assertEqual(self.app.test_client().get(URL).status_code, 401)


if __name__ == "__main__":
    unittest.main()
