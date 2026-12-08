"""Gestión de usuarios por la jefatura y bitácora en pantalla (iteración 4)."""
from __future__ import annotations

import copy
import json
import re
import unittest

from base import PruebaApp

from appadmins import db


class Base(PruebaApp):
    def setUp(self):
        super().setUp()
        self.crear_usuario("jefe.demo", "jefe")
        assert self.app.test_cli_runner().invoke(args=["cargar-demo"]).exit_code == 0
        self.sesiones = {}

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

    def llamar(self, usuario, metodo, url, cuerpo=None):
        c, t = self.como(usuario)
        return c.open(url, method=metodo, json=cuerpo, headers={"X-CSRF-Token": t})

    def uid(self, usuario):
        with self.app.app_context():
            return db.obtener().execute("SELECT id FROM usuario WHERE usuario = ?", (usuario,)).fetchone()["id"]


class Usuarios(Base):
    def test_solo_quien_gestiona_usuarios(self):
        self.assertEqual(self.llamar("carla.csm", "GET", "/api/v1/usuarios").status_code, 403)
        self.assertEqual(self.como("carla.csm")[0].get("/usuarios").status_code, 403)
        r = self.llamar("jefe.demo", "GET", "/api/v1/usuarios")
        self.assertEqual(r.status_code, 200)
        ana = next(u for u in r.get_json()["data"]["usuarios"] if u["usuario"] == "ana.analista")
        self.assertEqual([a["plataforma"] for a in ana["asignaciones"]], ["SES"])

    def test_crear_y_entrar_con_el_correo_corporativo(self):
        r = self.llamar("jefe.demo", "POST", "/api/v1/usuarios",
                        {"usuario": " Nueva.CSM@Interlan.com.co ", "nombre": "Nueva  CSM", "rol": "csm"})
        self.assertEqual(r.status_code, 201, r.get_json())
        d = r.get_json()["data"]
        self.assertEqual((d["usuario"], d["correo"], d["nombre"]), ("nueva.csm@interlan.com.co", "nueva.csm@interlan.com.co", "Nueva CSM"))
        self.como("nueva.csm@interlan.com.co")  # recibe el código en ese correo y entra
        self.assertEqual(self.correo.enviados[-1].para, "nueva.csm@interlan.com.co")
        crear = lambda u, n: self.llamar("jefe.demo", "POST", "/api/v1/usuarios", {"usuario": u, "nombre": n, "rol": "csm"})
        self.assertEqual(crear("nueva.csm@interlan.com.co", "Otra").status_code, 409)
        self.assertEqual(crear("otra.csm@interlan.com.co", "Nueva CSM").status_code, 409)

    def test_solo_correos_del_dominio_corporativo(self):
        crear = lambda u: self.llamar("jefe.demo", "POST", "/api/v1/usuarios", {"usuario": u, "nombre": "Equis Ye", "rol": "csm"})
        for malo in ("x y", "sin-arroba", "persona@gmail.com", "persona@interlan.com.co.ataque.com", "persona@sub.interlan.com.co"):
            r = crear(malo)
            self.assertEqual(r.status_code, 400, malo)
        self.assertIn("@interlan.com.co", crear("persona@gmail.com").get_json()["error"]["mensaje"])

    def test_el_correo_no_se_cambia(self):
        r = self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{self.uid('carla.csm')}", {"correo": "otra@interlan.com.co"})
        self.assertEqual(r.status_code, 400)

    def test_renombrar_actualiza_la_vista_control(self):
        c, t = self.como("ana.analista")
        act = {"id": "A1abc", "platform": "ses", "plan": None, "date": "2026-12-01", "hours": 2, "type": "reunion",
               "desc": "Reunión", "by": "Ana Analista"}
        self.assertEqual(c.put("/api/v1/clientes/demo/control/acts/A1abc", json=act, headers={"X-CSRF-Token": t}).status_code, 200)
        r = self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{self.uid('ana.analista')}", {"nombre": "Ana María Analista"})
        self.assertEqual(r.status_code, 200, r.get_json())
        c2, _ = self.como("jefe.demo")
        d = c2.get("/api/v1/clientes/demo/control").get_json()["data"]
        self.assertEqual(d["platforms"]["ses"]["analyst"], "Ana María Analista")
        self.assertEqual(d["plans"]["ses~PM-01"]["owner"], "Ana María Analista")
        self.assertEqual(d["acts"]["A1abc"]["by"], "Ana María Analista")
        # Con el nombre nuevo sigue pudiendo trabajar en su plataforma
        self.sesiones.pop("ana.analista")
        self.reloj.avanzar(seconds=61)  # espera entre códigos
        c, t = self.como("ana.analista")
        p = d["plans"]["ses~PM-01"]
        p["notes"] = "sigue funcionando"
        self.assertEqual(c.put("/api/v1/clientes/demo/control/plans/ses~PM-01", json=p, headers={"X-CSRF-Token": t}).status_code, 200)

    def test_cambio_de_rol_o_desactivar_exige_reasignar(self):
        uid = self.uid("ana.analista")
        r = self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{uid}", {"rol": "csm"})
        self.assertEqual(r.status_code, 409)
        self.assertIn("Reasigna", r.get_json()["error"]["mensaje"])
        self.assertEqual(self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{uid}", {"activo": False}).status_code, 409)
        # Sin asignaciones sí se puede
        aura = self.uid("aura.auditora")
        self.assertEqual(self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{aura}", {"activo": False}).status_code, 200)

    def test_no_se_queda_sin_jefe_ni_se_cambia_a_si_mismo(self):
        yo = self.uid("jefe.demo")
        self.assertEqual(self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{yo}", {"rol": "csm"}).status_code, 409)
        self.assertEqual(self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{yo}", {"activo": False}).status_code, 409)
        self.assertEqual(self.llamar("jefe.demo", "PUT", f"/api/v1/usuarios/{yo}/permisos",
                                     {"conceder": [], "revocar": ["usuarios.gestionar"]}).status_code, 409)

    def test_ultimo_jefe(self):
        self.crear_usuario("jefe.dos", "jefe")
        r = self.llamar("jefe.dos", "PATCH", f"/api/v1/usuarios/{self.uid('jefe.demo')}", {"rol": "auditor"})
        self.assertEqual(r.status_code, 200)
        r = self.llamar("jefe.dos", "PATCH", f"/api/v1/usuarios/{self.uid('jefe.dos')}", {"rol": "csm"})
        self.assertEqual(r.status_code, 409)

    def test_excepciones_de_permisos(self):
        uid = self.uid("carla.csm")
        self.assertEqual(self.llamar("carla.csm", "GET", "/api/v1/bitacora").status_code, 403)
        r = self.llamar("jefe.demo", "PUT", f"/api/v1/usuarios/{uid}/permisos", {"conceder": ["auditoria.ver"], "revocar": []})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.llamar("carla.csm", "GET", "/api/v1/bitacora").status_code, 200)
        r = self.llamar("jefe.demo", "PUT", f"/api/v1/usuarios/{uid}/permisos", {"conceder": ["inventado"], "revocar": []})
        self.assertEqual(r.status_code, 400)

    def test_desbloquear(self):
        uid = self.uid("carla.csm")
        with self.app.app_context():
            db.obtener().execute("UPDATE usuario SET bloqueado_hasta = '2099-01-01T00:00:00Z', fallos_consecutivos = 3 WHERE id = ?", (uid,))
        r = self.llamar("jefe.demo", "GET", "/api/v1/usuarios")
        carla = next(u for u in r.get_json()["data"]["usuarios"] if u["id"] == uid)
        self.assertTrue(carla["bloqueadoHasta"])
        self.assertEqual(self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{uid}", {"desbloquear": True}).status_code, 200)
        self.como("carla.csm")  # vuelve a entrar

    def test_cambios_en_la_bitacora(self):
        self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{self.uid('carla.csm')}", {"nombre": "Carla CSM Gómez"})
        b = [x for x in self.bitacora() if x["accion"] == "usuario.editado"][-1]
        d = json.loads(b["detalle"])
        self.assertEqual(d["antes"]["nombre"], "Carla CSM")
        self.assertEqual(d["despues"]["nombre"], "Carla CSM Gómez")


class AdministradorDeAppAdmins(Base):
    """Rol que solo gestiona usuarios y permisos (ADR-0032); el Jefe también puede."""

    def setUp(self):
        super().setUp()
        self.crear_usuario("admin.app", "admin_app")

    def test_gestiona_usuarios(self):
        r = self.llamar("admin.app", "POST", "/api/v1/usuarios",
                        {"usuario": "otro.jefe@interlan.com.co", "nombre": "Otro Jefe", "rol": "jefe"})
        self.assertEqual(r.status_code, 201, r.get_json())
        self.assertEqual(self.llamar("admin.app", "PATCH", f"/api/v1/usuarios/{self.uid('carla.csm')}",
                                     {"nombre": "Carla CSM Gómez"}).status_code, 200)
        # El Jefe sigue pudiendo
        self.assertEqual(self.llamar("jefe.demo", "GET", "/api/v1/usuarios").status_code, 200)

    def test_no_ve_clientes_planes_ni_bitacora(self):
        c, _ = self.como("admin.app")
        self.assertEqual(c.get("/api/v1/clientes").status_code, 403)
        self.assertEqual(c.get("/api/v1/clientes/demo/control").status_code, 403)
        self.assertEqual(c.get("/clientes/demo").status_code, 403)
        self.assertEqual(c.get("/api/v1/bitacora").status_code, 403)
        html = c.get("/").get_data(as_text=True)
        self.assertIn('href="/usuarios"', html)
        self.assertNotIn("/clientes/demo", html)
        self.assertNotIn("Elige el cliente", html)

    def test_no_aparece_en_el_equipo_de_la_vista_control(self):
        c, _ = self.como("jefe.demo")
        html = c.get("/clientes/demo").get_data(as_text=True)
        arranque = json.loads(html.split('id="arranque">')[1].split("</script>")[0])
        self.assertNotIn("admin_app", {u["rol"] for u in arranque["usuarios"]})


class Bitacora(Base):
    def test_auditor_consulta_filtra_y_pagina(self):
        for _ in range(3):
            self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{self.uid('carla.csm')}", {"desbloquear": True})
        r = self.llamar("aura.auditora", "GET", "/api/v1/bitacora?accion=usuario.editado")
        d = r.get_json()["data"]
        self.assertEqual(d["total"], 3)
        self.assertIn("sesion.iniciada", d["acciones"])
        r = self.llamar("aura.auditora", "GET", "/api/v1/bitacora?usuario=jefe.demo&ref=carla")
        self.assertTrue(all(f["usuario"] == "jefe.demo" for f in r.get_json()["data"]["filas"]))
        self.assertEqual(self.llamar("aura.auditora", "GET", "/api/v1/bitacora?desde=ayer").status_code, 400)
        hoy = "2026-12-07"
        self.assertGreater(self.llamar("aura.auditora", "GET", f"/api/v1/bitacora?desde={hoy}&hasta={hoy}").get_json()["data"]["total"], 0)
        self.assertEqual(self.llamar("aura.auditora", "GET", "/api/v1/bitacora?desde=2026-12-08").get_json()["data"]["total"], 0)

    def test_paginas_de_50(self):
        with self.app.app_context():
            con = db.obtener()
            for i in range(120):
                con.execute("INSERT INTO bitacora (ts, accion, ref) VALUES ('2026-12-07T10:00:00Z', 'prueba.relleno', ?)", (str(i),))
        d = self.llamar("jefe.demo", "GET", "/api/v1/bitacora?accion=prueba.relleno&pagina=3").get_json()["data"]
        self.assertEqual((d["paginas"], d["pagina"], len(d["filas"])), (3, 3, 20))

    def test_csv(self):
        r = self.llamar("aura.auditora", "GET", "/api/v1/bitacora?formato=csv")
        self.assertEqual(r.status_code, 200)
        self.assertIn("text/csv", r.headers["Content-Type"])
        texto = r.get_data(as_text=True)
        self.assertTrue(texto.startswith("﻿\"Fecha (UTC)\";"))
        self.assertIn("bitacora.exportada", [x["accion"] for x in self.bitacora()])

    def test_paginas_html(self):
        c, _ = self.como("aura.auditora")
        self.assertEqual(c.get("/bitacora").status_code, 200)
        self.assertEqual(c.get("/usuarios").status_code, 403)
        html = c.get("/").get_data(as_text=True)
        self.assertIn("/bitacora", html)
        self.assertNotIn('href="/usuarios"', html)


if __name__ == "__main__":
    unittest.main()
