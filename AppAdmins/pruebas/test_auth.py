"""Login con código por correo (ADR-0008)."""
from __future__ import annotations

import unittest
from datetime import timedelta

from base import PruebaApp

from appadmins import db
from appadmins.auth import ALFABETO


class PedirCodigo(PruebaApp):
    def test_envia_codigo_de_6_caracteres_sin_ambiguos(self):
        self.crear_usuario()
        r = self.pedir_codigo()
        self.assertEqual(r.status_code, 202)
        c = self.ultimo_codigo()
        self.assertEqual(len(c), 6)
        self.assertTrue(set(c) <= set(ALFABETO))
        self.assertEqual(self.correo.enviados[-1].para, "jefe.prueba@ejemplo.test")

    def test_misma_respuesta_si_el_usuario_no_existe(self):
        self.crear_usuario()
        r1 = self.pedir_codigo("jefe.prueba")
        r2 = self.pedir_codigo("no.existe")
        self.assertEqual(r1.status_code, r2.status_code)
        self.assertEqual(r1.get_json(), r2.get_json())
        self.assertEqual(len(self.correo.enviados), 1)

    def test_usuario_inactivo_no_recibe_codigo(self):
        self.crear_usuario(activo=False)
        self.assertEqual(self.pedir_codigo().status_code, 202)
        self.assertEqual(self.correo.enviados, [])

    def test_no_guarda_el_codigo_en_claro_ni_en_la_bitacora(self):
        self.crear_usuario()
        self.pedir_codigo()
        c = self.ultimo_codigo()
        with self.app.app_context():
            fila = db.obtener().execute("SELECT hash FROM codigo_acceso").fetchone()
        self.assertNotIn(c, fila["hash"])
        self.assertEqual(len(fila["hash"]), 64)
        self.assertFalse(any(c in str(b) for b in self.bitacora()))

    def test_espera_60_s_entre_envios_y_maximo_5_por_hora(self):
        self.crear_usuario()
        token = self.csrf()
        self.pedir_codigo(token=token)
        self.pedir_codigo(token=token)
        self.assertEqual(len(self.correo.enviados), 1)
        for _ in range(6):
            self.reloj.avanzar(seconds=61)
            self.pedir_codigo(token=token)
        self.assertEqual(len(self.correo.enviados), 5)
        self.reloj.avanzar(hours=1)
        self.pedir_codigo(token=token)
        self.assertEqual(len(self.correo.enviados), 6)

    def test_limite_por_ip(self):
        token = self.csrf()
        codigos = [self.pedir_codigo(f"u{i}", token).status_code for i in range(21)]
        self.assertEqual(codigos[:20], [202] * 20)
        self.assertEqual(codigos[20], 429)

    def test_el_usuario_puede_ser_el_correo(self):
        self.crear_usuario("ana.perez@interlan.com.co")
        token = self.csrf()
        self.assertEqual(self.pedir_codigo("Ana.Perez@Interlan.com.co", token).status_code, 202)
        self.assertEqual(len(self.correo.enviados), 1)
        r = self.post("/api/v1/sesiones", {"usuario": "ana.perez@interlan.com.co", "codigo": self.ultimo_codigo()}, token)
        self.assertEqual(r.status_code, 200, r.get_json())

    def test_basta_escribir_lo_que_va_antes_de_la_arroba(self):
        self.crear_usuario("ana.perez@interlan.com.co")
        token = self.csrf()
        self.assertEqual(self.pedir_codigo(" Ana.Perez ", token).status_code, 202)
        self.assertEqual(len(self.correo.enviados), 1)  # se encontró el usuario ana.perez@interlan.com.co
        r = self.post("/api/v1/sesiones", {"usuario": "ana.perez", "codigo": self.ultimo_codigo()}, token)
        self.assertEqual(r.status_code, 200, r.get_json())
        self.assertEqual(r.get_json()["data"]["usuario"], "ana.perez@interlan.com.co")

    def test_la_entrada_muestra_el_dominio(self):
        html = self.cli.get("/entrar").get_data(as_text=True)
        self.assertIn('id="dominio"', html)
        self.assertIn("@interlan.com.co", html)

    def test_usuario_invalido(self):
        self.assertEqual(self.pedir_codigo("con espacio;").status_code, 400)


class Entrar(PruebaApp):
    def setUp(self):
        super().setUp()
        self.crear_usuario()

    def test_entra_con_el_codigo_y_sin_distinguir_mayusculas(self):
        token = self.csrf()
        self.pedir_codigo(token=token)
        codigo = self.ultimo_codigo().lower()
        r = self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": codigo[:3] + " " + codigo[3:]}, token)
        self.assertEqual(r.status_code, 200, r.get_json())
        d = r.get_json()["data"]
        self.assertEqual(d["rol"], "administrador")
        self.assertIn("usuarios.gestionar", d["permisos"])
        self.assertEqual(self.cli.get("/api/v1/sesiones/actual").status_code, 200)

    def test_codigo_de_un_solo_uso(self):
        token = self.csrf()
        self.pedir_codigo(token=token)
        c = self.ultimo_codigo()
        self.assertEqual(self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": c}, token).status_code, 200)
        token = self.cli.get("/api/v1/sesiones/actual").get_json()["data"]["csrf"]
        self.cli.delete("/api/v1/sesiones/actual", headers={"X-CSRF-Token": token})
        token = self.csrf()
        self.assertEqual(self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": c}, token).status_code, 401)

    def test_codigo_vence_a_los_5_minutos(self):
        token = self.csrf()
        self.pedir_codigo(token=token)
        self.reloj.avanzar(minutes=5, seconds=1)
        r = self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": self.ultimo_codigo()}, token)
        self.assertEqual(r.status_code, 401)

    def test_pedir_otro_codigo_invalida_el_anterior(self):
        token = self.csrf()
        self.pedir_codigo(token=token)
        viejo = self.ultimo_codigo()
        self.reloj.avanzar(seconds=61)
        self.pedir_codigo(token=token)
        self.assertNotEqual(viejo, self.ultimo_codigo())
        r = self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": viejo}, token)
        self.assertEqual(r.status_code, 401)

    def test_5_intentos_fallidos_invalidan_el_codigo_y_bloquean(self):
        token = self.csrf()
        self.pedir_codigo(token=token)
        bueno = self.ultimo_codigo()
        malo = "ZZZZZZ" if bueno != "ZZZZZZ" else "YYYYYY"
        for _ in range(5):
            self.assertEqual(self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": malo}, token).status_code, 401)
        self.assertEqual(self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": bueno}, token).status_code, 401)
        # Bloqueado: no recibe códigos durante 5 minutos
        self.reloj.avanzar(seconds=61)
        self.pedir_codigo(token=token)
        self.assertEqual(len(self.correo.enviados), 1)
        self.reloj.avanzar(minutes=5)
        self.pedir_codigo(token=token)
        self.assertEqual(len(self.correo.enviados), 2)
        motivos = [b["detalle"] for b in self.bitacora() if b["accion"] == "sesion.fallida"]
        self.assertTrue(any("codigo_agotado_usuario_bloqueado" in (m or "") for m in motivos))

    def test_bloqueo_progresivo(self):
        token = self.csrf()
        for minutos in (5, 10):
            self.reloj.avanzar(seconds=61)
            self.pedir_codigo(token=token)
            for _ in range(5):
                self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": "ZZZZZZ"}, token)
            with self.app.app_context():
                hasta = db.obtener().execute("SELECT bloqueado_hasta FROM usuario").fetchone()[0]
            self.assertEqual(db.de_iso(hasta) - self.reloj.t, timedelta(minutes=minutos))
            self.reloj.avanzar(minutes=minutos)

    def test_mismo_mensaje_para_usuario_inexistente(self):
        token = self.csrf()
        r1 = self.post("/api/v1/sesiones", {"usuario": "no.existe", "codigo": "ABCDEF"}, token)
        r2 = self.post("/api/v1/sesiones", {"usuario": "jefe.prueba", "codigo": "ABCDEF"}, token)
        self.assertEqual((r1.status_code, r1.get_json()), (r2.status_code, r2.get_json()))


class Sesion(PruebaApp):
    def setUp(self):
        super().setUp()
        self.uid = self.crear_usuario()

    def test_sin_sesion_la_api_responde_401_y_la_web_redirige(self):
        self.assertEqual(self.cli.get("/api/v1/sesiones/actual").status_code, 401)
        r = self.cli.get("/")
        self.assertEqual(r.status_code, 302)
        self.assertTrue(r.headers["Location"].endswith("/entrar"))

    def test_csrf_obligatorio_en_escrituras(self):
        r = self.cli.post("/api/v1/codigos-acceso", json={"usuario": "jefe.prueba"})
        self.assertEqual(r.status_code, 403)
        r = self.cli.post("/api/v1/codigos-acceso", json={"usuario": "jefe.prueba"}, headers={"X-CSRF-Token": "x"})
        self.assertEqual(r.status_code, 403)

    def test_vence_por_inactividad(self):
        self.entrar()
        self.reloj.avanzar(minutes=29)
        self.assertEqual(self.cli.get("/api/v1/sesiones/actual").status_code, 200)
        self.reloj.avanzar(minutes=31)
        self.assertEqual(self.cli.get("/api/v1/sesiones/actual").status_code, 401)

    def test_vence_por_duracion_maxima(self):
        self.entrar()
        for _ in range(21):
            self.reloj.avanzar(minutes=29)
            self.cli.get("/api/v1/sesiones/actual")
        self.assertEqual(self.cli.get("/api/v1/sesiones/actual").status_code, 401)

    def test_usuario_desactivado_pierde_la_sesion(self):
        self.entrar()
        with self.app.app_context():
            db.obtener().execute("UPDATE usuario SET activo = 0 WHERE id = ?", (self.uid,))
        self.assertEqual(self.cli.get("/api/v1/sesiones/actual").status_code, 401)

    def test_salir(self):
        self.entrar()
        token = self.cli.get("/api/v1/sesiones/actual").get_json()["data"]["csrf"]
        self.assertEqual(self.cli.delete("/api/v1/sesiones/actual", headers={"X-CSRF-Token": token}).status_code, 200)
        self.assertEqual(self.cli.get("/api/v1/sesiones/actual").status_code, 401)
        acciones = [b["accion"] for b in self.bitacora()]
        self.assertIn("sesion.iniciada", acciones)
        self.assertIn("sesion.cerrada", acciones)

    def test_cabeceras_de_seguridad_y_correlacion(self):
        r = self.cli.get("/entrar")
        self.assertEqual(r.headers["X-Frame-Options"], "DENY")
        self.assertIn("frame-ancestors 'none'", r.headers["Content-Security-Policy"])
        self.assertEqual(r.headers["Cache-Control"], "no-store")
        self.assertTrue(r.headers["X-Correlation-Id"])
        r = self.cli.get("/salud", headers={"X-Correlation-Id": "abc123"})
        self.assertEqual(r.headers["X-Correlation-Id"], "abc123")
        self.assertEqual(r.headers["Cache-Control"], "no-store")
        self.assertNotIn("no-store", self.cli.get("/static/control/control.css").headers.get("Cache-Control", ""))

    def test_las_paginas_no_se_guardan_en_el_navegador(self):
        # Al recargar el inicio se vuelve a leer la carpeta de planes.
        self.entrar()
        r = self.cli.get("/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers["Cache-Control"], "no-store")

    def test_cookie_httponly_y_samesite(self):
        r = self.cli.get("/entrar")
        cookie = r.headers.get("Set-Cookie", "")
        self.assertIn("HttpOnly", cookie)
        self.assertIn("SameSite=Lax", cookie)


class Permisos(PruebaApp):
    def test_revocar_prevalece_sobre_conceder(self):
        uid = self.crear_usuario("csm.prueba", "csm")
        with self.app.app_context():
            con = db.obtener()
            self.assertNotIn("auditoria.ver", db.permisos_de(con, uid, "csm"))
            con.execute("INSERT INTO usuario_permiso VALUES (?, 'auditoria.ver', 1)", (uid,))
            self.assertIn("auditoria.ver", db.permisos_de(con, uid, "csm"))
            con.execute("INSERT INTO usuario_permiso VALUES (?, 'planes.listar', 0)", (uid,))
            self.assertNotIn("planes.listar", db.permisos_de(con, uid, "csm"))

    def test_la_bitacora_no_se_modifica_ni_se_borra(self):
        self.crear_usuario()
        self.pedir_codigo()
        with self.app.app_context():
            con = db.obtener()
            with self.assertRaises(Exception):
                con.execute("UPDATE bitacora SET accion = 'x'")
            with self.assertRaises(Exception):
                con.execute("DELETE FROM bitacora")


class Configuracion(unittest.TestCase):
    def test_produccion_exige_claves_y_no_permite_consola(self):
        from appadmins import config
        with self.assertRaises(config.ConfigError):
            config.cargar("/tmp", {"ENTORNO": "produccion"})
        with self.assertRaises(config.ConfigError):
            config.cargar("/tmp", {"ENTORNO": "produccion", "SECRET_KEY": "a" * 32, "CODIGO_KEY": "b" * 32,
                                   "CORREO": "consola"})


if __name__ == "__main__":
    unittest.main()
