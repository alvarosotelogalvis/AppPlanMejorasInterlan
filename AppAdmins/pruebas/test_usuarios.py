"""Gestión de usuarios por el Administrador, clientes de cada CSM, migración a dos roles y bitácora (ADR-0038)."""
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
        self.crear_usuario("jefe.demo", "administrador")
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
        d = r.get_json()["data"]
        self.assertEqual({x["clave"] for x in d["roles"]}, {"administrador", "csm"})
        carla = next(u for u in d["usuarios"] if u["usuario"] == "carla.csm")
        self.assertEqual([c["id"] for c in carla["clientes"]], ["demo"])
        self.assertIn("demo", [c["id"] for c in d["clientes"]])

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
        r = self.llamar("jefe.demo", "POST", "/api/v1/usuarios", {"usuario": "x@interlan.com.co", "nombre": "Equis", "rol": "analista"})
        self.assertEqual(r.status_code, 400)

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
        c, t = self.como("andres.admin")
        act = {"id": "A1abc", "platform": "ses", "plan": None, "date": "2026-12-01", "hours": 2, "type": "reunion",
               "desc": "Reunión", "by": "Andrés Administrador"}
        self.assertEqual(c.put("/api/v1/clientes/demo/control/acts/A1abc", json=act, headers={"X-CSRF-Token": t}).status_code, 200)
        r = self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{self.uid('andres.admin')}", {"nombre": "Andrés Gómez"})
        self.assertEqual(r.status_code, 200, r.get_json())
        d = self.como("jefe.demo")[0].get("/api/v1/clientes/demo/control").get_json()["data"]
        self.assertEqual(d["platforms"]["ses"]["admin"], "Andrés Gómez")
        self.assertEqual(d["acts"]["A1abc"]["by"], "Andrés Gómez")

    def test_asignar_clientes_a_una_csm(self):
        diana = self.uid("diana.csm")
        self.assertEqual(self.como("diana.csm")[0].get("/api/v1/clientes/demo/control").status_code, 404)
        url = f"/api/v1/usuarios/{diana}/clientes"
        self.assertEqual(self.llamar("carla.csm", "PUT", url, {"clientes": ["demo"]}).status_code, 403)
        self.assertEqual(self.llamar("jefe.demo", "PUT", url, {"clientes": ["no-existe"]}).status_code, 400)
        self.assertEqual(self.llamar("jefe.demo", "PUT", url, {"clientes": "demo"}).status_code, 400)
        r = self.llamar("jefe.demo", "PUT", url, {"clientes": ["demo"]})
        self.assertEqual(r.status_code, 200, r.get_json())
        self.assertEqual([c["id"] for c in r.get_json()["data"]["clientes"]], ["demo"])
        self.assertEqual(self.como("diana.csm")[0].get("/api/v1/clientes/demo/control").status_code, 200)
        self.assertIn("usuario.clientes", [x["accion"] for x in self.bitacora()])
        self.assertEqual(self.llamar("jefe.demo", "PUT", url, {"clientes": []}).status_code, 200)
        self.assertEqual(self.como("diana.csm")[0].get("/api/v1/clientes/demo/control").status_code, 404)
        r = self.llamar("jefe.demo", "PUT", f"/api/v1/usuarios/{self.uid('andres.admin')}/clientes", {"clientes": ["demo"]})
        self.assertEqual(r.status_code, 409)

    def test_al_pasar_a_administrador_ve_todo_sin_asignaciones(self):
        carla = self.uid("carla.csm")
        self.assertEqual(self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{carla}", {"rol": "administrador"}).status_code, 200)
        with self.app.app_context():
            self.assertEqual(db.clientes_de_csm(db.obtener(), carla), [])

    def test_no_se_queda_sin_administrador_ni_se_cambia_a_si_mismo(self):
        yo = self.uid("jefe.demo")
        self.assertEqual(self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{yo}", {"rol": "csm"}).status_code, 409)
        self.assertEqual(self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{yo}", {"activo": False}).status_code, 409)
        self.assertEqual(self.llamar("jefe.demo", "PUT", f"/api/v1/usuarios/{yo}/permisos",
                                     {"conceder": [], "revocar": ["usuarios.gestionar"]}).status_code, 409)

    def test_ultimo_administrador(self):
        self.assertEqual(self.llamar("andres.admin", "PATCH", f"/api/v1/usuarios/{self.uid('jefe.demo')}", {"rol": "csm"}).status_code, 200)
        r = self.llamar("jefe.demo", "PATCH", f"/api/v1/usuarios/{self.uid('andres.admin')}", {"activo": False})
        self.assertEqual(r.status_code, 403)  # ya es CSM: no gestiona usuarios
        self.crear_usuario("admin.dos", "administrador")
        self.assertEqual(self.llamar("admin.dos", "PATCH", f"/api/v1/usuarios/{self.uid('admin.dos')}", {"rol": "csm"}).status_code, 409)
        r = self.llamar("admin.dos", "PATCH", f"/api/v1/usuarios/{self.uid('andres.admin')}", {"activo": False})
        self.assertEqual(r.status_code, 200)
        r = self.llamar("andres.admin", "GET", "/api/v1/usuarios")
        self.assertIn(r.status_code, (401, 403))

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


class MigracionADosRoles(PruebaApp):
    """Una base de la versión 1 (cinco roles) pasa a Administrador y CSM al iniciar (ADR-0038)."""

    def test_migra_roles_y_asigna_clientes_a_las_csm(self):
        from appadmins import importar
        with self.app.app_context():
            con = db.obtener()
            con.execute("PRAGMA foreign_keys = OFF")
            antiguos = {"jefe": "Jefe", "admin_app": "Adm. AppAdmins", "analista": "Analista", "admin": "Adm. plataforma",
                        "auditor": "Auditor"}
            con.executemany("INSERT OR IGNORE INTO rol (clave, nombre) VALUES (?, ?)", antiguos.items())
            ids = {}
            for u, rol in [("jefe.x", "jefe"), ("aa.x", "admin_app"), ("ana.x", "analista"), ("adm.x", "admin"),
                           ("aud.x", "auditor"), ("csm.x", "csm"), ("csm.y", "csm")]:
                ids[u] = self.crear_usuario(u, rol)
            ahora = db.iso(db.ahora())
            con.execute("INSERT INTO cliente (id, nombre, corto, creado) VALUES ('c1', 'Cliente Uno', 'C1', ?)", (ahora,))
            p = importar.plataforma("SES", "SES", "Persona ana.x", "PERSONA CSM.X", "Persona adm.x", "#0000FF")
            importar.guardar_doc(con, "c1", "platforms", p["id"], p, p["id"], "prueba")
            con.execute("UPDATE esquema_version SET version = 1")
            con.execute("PRAGMA foreign_keys = ON")
            db.inicializar(con)
            rol = {r["usuario"]: (r["rol"], r["activo"]) for r in con.execute("SELECT usuario, rol, activo FROM usuario")}
            self.assertEqual(rol["jefe.x"], ("administrador", 1))
            self.assertEqual(rol["aa.x"], ("administrador", 1))
            for u in ("ana.x", "adm.x", "aud.x"):
                self.assertEqual(rol[u], ("csm", 0), u)
            self.assertEqual(rol["csm.x"], ("csm", 1))
            self.assertEqual(db.clientes_de_csm(con, ids["csm.x"]), ["c1"])
            self.assertEqual(db.clientes_de_csm(con, ids["csm.y"]), [])
            self.assertEqual(con.execute("SELECT version FROM esquema_version").fetchone()[0], db.ESQUEMA_VERSION)
            self.assertEqual({r[0] for r in con.execute("SELECT clave FROM rol")}, {"administrador", "csm"})
            self.assertEqual(sum(1 for x in con.execute("SELECT 1 FROM bitacora WHERE accion = 'usuario.migrado'")), 5)
            self.assertEqual(con.execute("PRAGMA foreign_key_check").fetchall(), [])


class Bitacora(Base):
    def test_el_administrador_consulta_filtra_y_pagina(self):
        for _ in range(3):
            self.llamar("andres.admin", "PATCH", f"/api/v1/usuarios/{self.uid('carla.csm')}", {"desbloquear": True})
        r = self.llamar("jefe.demo", "GET", "/api/v1/bitacora?accion=usuario.editado")
        d = r.get_json()["data"]
        self.assertEqual(d["total"], 3)
        self.assertIn("sesion.iniciada", d["acciones"])
        r = self.llamar("jefe.demo", "GET", "/api/v1/bitacora?usuario=andres.admin&ref=carla")
        self.assertTrue(all(f["usuario"] == "andres.admin" for f in r.get_json()["data"]["filas"]))
        self.assertEqual(self.llamar("jefe.demo", "GET", "/api/v1/bitacora?desde=ayer").status_code, 400)
        hoy = "2026-12-07"
        self.assertGreater(self.llamar("jefe.demo", "GET", f"/api/v1/bitacora?desde={hoy}&hasta={hoy}").get_json()["data"]["total"], 0)
        self.assertEqual(self.llamar("jefe.demo", "GET", "/api/v1/bitacora?desde=2026-12-08").get_json()["data"]["total"], 0)

    def test_paginas_de_50(self):
        with self.app.app_context():
            con = db.obtener()
            for i in range(120):
                con.execute("INSERT INTO bitacora (ts, accion, ref) VALUES ('2026-12-07T10:00:00Z', 'prueba.relleno', ?)", (str(i),))
        d = self.llamar("jefe.demo", "GET", "/api/v1/bitacora?accion=prueba.relleno&pagina=3").get_json()["data"]
        self.assertEqual((d["paginas"], d["pagina"], len(d["filas"])), (3, 3, 20))

    def test_csv(self):
        r = self.llamar("jefe.demo", "GET", "/api/v1/bitacora?formato=csv")
        self.assertEqual(r.status_code, 200)
        self.assertIn("text/csv", r.headers["Content-Type"])
        texto = r.get_data(as_text=True)
        self.assertTrue(texto.startswith("\ufeff\"Fecha (UTC)\";"))
        self.assertIn("bitacora.exportada", [x["accion"] for x in self.bitacora()])

    def test_paginas_html(self):
        c, _ = self.como("jefe.demo")
        self.assertEqual(c.get("/bitacora").status_code, 200)
        html = c.get("/").get_data(as_text=True)
        self.assertIn("/bitacora", html)
        self.assertIn('href="/usuarios"', html)
        c, _ = self.como("carla.csm")
        self.assertEqual(c.get("/bitacora").status_code, 403)
        self.assertEqual(c.get("/usuarios").status_code, 403)
        html = c.get("/").get_data(as_text=True)
        self.assertNotIn('href="/usuarios"', html)
        self.assertNotIn('href="/bitacora"', html)


if __name__ == "__main__":
    unittest.main()
