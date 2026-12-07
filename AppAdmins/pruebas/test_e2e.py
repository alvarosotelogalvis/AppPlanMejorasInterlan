"""E2E de la vista Control con un servidor real y Chrome (ADR-0031).

Usa el Chrome instalado (NAVEGADOR=msedge para Edge), como las E2E de AppTecnicos.
"""
from __future__ import annotations

import os
import tempfile
import threading
import unittest
from datetime import timedelta
from pathlib import Path

from base import Reloj  # noqa: F401  (asegura sys.path)
from werkzeug.serving import make_server

from appadmins import create_app, db
from appadmins.correo import MemoriaSender

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None


@unittest.skipIf(sync_playwright is None, "Playwright no está instalado")
class VistaControl(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.correo = MemoriaSender()
        cls.app = create_app({
            "ENTORNO": "pruebas", "SECRET_KEY": "s" * 32, "CODIGO_KEY": "c" * 32,
            "BASE_DATOS": str(Path(cls.tmp.name) / "e2e.db"), "CORREO": "memoria",
            "CORREO_SENDER": cls.correo, "SESSION_COOKIE_SECURE": False,
            # Las E2E entran muchas veces con el mismo usuario; los límites se prueban en test_auth.py.
            "ENVIO_ESPERA": timedelta(0), "ENVIO_MAX_HORA_USUARIO": 1000, "ENVIO_MAX_HORA_IP": 1000,
        })
        with cls.app.app_context():
            con = db.obtener()
            ahora = db.iso(db.ahora())
            con.execute("INSERT INTO usuario (id, usuario, nombre, correo, rol, creado, actualizado) "
                        "VALUES (?, 'jefe.demo', 'Jefe Demo', 'jefe.demo@ejemplo.test', 'jefe', ?, ?)",
                        (db.nuevo_id(), ahora, ahora))
        assert cls.app.test_cli_runner().invoke(args=["cargar-demo"]).exit_code == 0
        cls.srv = make_server("127.0.0.1", 0, cls.app, threaded=True)
        cls.base = f"http://127.0.0.1:{cls.srv.server_port}"
        cls.hilo = threading.Thread(target=cls.srv.serve_forever, daemon=True)
        cls.hilo.start()
        cls.pw = sync_playwright().start()
        cls.nav = cls.pw.chromium.launch(channel=os.environ.get("NAVEGADOR", "chrome"))

    @classmethod
    def tearDownClass(cls):
        cls.nav.close()
        cls.pw.stop()
        cls.srv.shutdown()
        cls.tmp.cleanup()

    def entrar(self, usuario):
        ctx = self.nav.new_context(viewport={"width": 1400, "height": 900})
        page = ctx.new_page()
        errores = []
        page.on("pageerror", lambda e: errores.append(str(e)))
        page.goto(self.base + "/entrar")
        page.fill("#usuario", usuario)
        page.click("#fUsuario button")
        page.wait_for_selector("#fCodigo:not([hidden])")
        codigo = [m for m in self.correo.enviados if m.para.startswith(usuario + "@")][-1].codigo
        page.fill("#codigo", codigo)
        page.click("#fCodigo button[type=submit]")
        page.wait_for_url("**/clientes/demo**")
        page.wait_for_selector(".nav button[data-v]")
        self.addCleanup(ctx.close)
        return page, errores

    def test_todas_las_vistas_cargan_con_cada_rol(self):
        for usuario in ("jefe.demo", "ana.analista", "carla.csm", "andres.admin", "aura.auditora"):
            with self.subTest(usuario=usuario):
                page, errores = self.entrar(usuario)
                for v in [b.get_attribute("data-v") for b in page.query_selector_all(".nav button[data-v]")]:
                    page.click(f".nav button[data-v='{v}']")
                    self.assertIsNone(page.query_selector("text=No se pudo mostrar esta vista"), v)
                self.assertEqual(errores, [])

    def test_el_analista_solo_ve_su_plataforma(self):
        page, _ = self.entrar("ana.analista")
        self.assertEqual(page.evaluate("Object.keys(S.platforms).sort()"), ["ses"])

    def test_cambio_valido_llega_a_otro_usuario(self):
        jefe, _ = self.entrar("jefe.demo")
        ana, _ = self.entrar("ana.analista")
        ana.evaluate("""async () => { const q = clone(S.plans['ses:PM-02']); q.notes = 'Nota desde la E2E';
                                       await wPlan(q); }""")
        jefe.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        # La CSP de la vista prohíbe eval, así que se consulta desde aquí en lugar de wait_for_function.
        for _ in range(40):
            if jefe.evaluate("S.plans['ses:PM-02'].notes") == "Nota desde la E2E":
                break
            jefe.wait_for_timeout(250)
        self.assertEqual(jefe.evaluate("S.plans['ses:PM-02'].notes"), "Nota desde la E2E")
        self.assertEqual(jefe.evaluate("S.plans['ses:PM-02'].updatedBy"), "Ana Analista")

    def test_el_servidor_rechaza_aunque_se_salte_el_navegador(self):
        ana, _ = self.entrar("ana.analista")
        # put() escribe sin las comprobaciones de wPlan: la regla la aplica el servidor.
        ana.evaluate("""async () => { const q = clone(S.plans['ses:PM-03']); q.decision = 'aprobado';
                                       try { await put('plans', q.key, q); } catch (e) {} }""")
        ana.wait_for_selector("#saveErr:not([hidden])")
        self.assertIn("administrador de la plataforma", ana.inner_text("#saveErr"))
        self.assertEqual(ana.evaluate("S.plans['ses:PM-03'].decision"), "pendiente")

    def test_salir_vuelve_a_la_entrada(self):
        page, _ = self.entrar("carla.csm")
        page.click("#bOut")
        page.wait_for_url("**/entrar")


if __name__ == "__main__":
    unittest.main()
