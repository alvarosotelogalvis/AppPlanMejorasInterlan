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
                        "VALUES (?, 'jefe.demo', 'Jefe Demo', 'jefe.demo@ejemplo.test', 'administrador', ?, ?)",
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

    def entrar(self, usuario, al_cliente=True):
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
        page.wait_for_url(lambda url: "/entrar" not in url)  # el login redirige con JavaScript
        page.wait_for_load_state("networkidle")
        if al_cliente:
            if "/clientes/" not in page.url:  # el Administrador ve primero el inicio (usuarios, bitácora)
                page.click("a[href='/clientes/demo']")
            page.wait_for_url("**/clientes/demo**")
            page.wait_for_selector(".nav button[data-v]")
        self.addCleanup(ctx.close)
        return page, errores

    def test_todas_las_vistas_cargan_con_cada_rol(self):
        for usuario in ("jefe.demo", "carla.csm", "andres.admin"):
            with self.subTest(usuario=usuario):
                page, errores = self.entrar(usuario)
                for v in [b.get_attribute("data-v") for b in page.query_selector_all(".nav button[data-v]")]:
                    page.click(f".nav button[data-v='{v}']")
                    self.assertIsNone(page.query_selector("text=No se pudo mostrar esta vista"), v)
                self.assertEqual(errores, [])

    def test_la_csm_ve_su_cliente_sin_botones_de_cambio(self):
        page, errores = self.entrar("carla.csm")
        self.assertEqual(page.evaluate("Object.keys(S.platforms).sort()"), ["esc", "ses"])
        page.click(".nav button[data-v='datos']")
        self.assertEqual(page.locator("#fImp").count(), 0)
        self.assertGreater(page.locator("[data-act='export']").count(), 0)  # sí exporta
        self.assertEqual(errores, [])

    def test_csm_sin_clientes_ve_el_aviso(self):
        page, _ = self.entrar("diana.csm", al_cliente=False)
        self.assertIn("Pide al Administrador", page.inner_text("main"))

    def test_cambio_valido_llega_a_otro_usuario(self):
        jefe, _ = self.entrar("carla.csm")
        ana, _ = self.entrar("andres.admin")
        ana.evaluate("""async () => { const q = clone(S.plans['ses:PM-02']); q.notes = 'Nota desde la E2E';
                                       await wPlan(q); }""")
        jefe.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        # La CSP de la vista prohíbe eval, así que se consulta desde aquí en lugar de wait_for_function.
        for _ in range(40):
            if jefe.evaluate("S.plans['ses:PM-02'].notes") == "Nota desde la E2E":
                break
            jefe.wait_for_timeout(250)
        self.assertEqual(jefe.evaluate("S.plans['ses:PM-02'].notes"), "Nota desde la E2E")
        self.assertEqual(jefe.evaluate("S.plans['ses:PM-02'].updatedBy"), "Andrés Administrador")

    def test_el_servidor_rechaza_aunque_se_salte_el_navegador(self):
        ana, _ = self.entrar("carla.csm")
        # put() escribe sin las comprobaciones de wPlan: la regla la aplica el servidor.
        ana.evaluate("""async () => { const q = clone(S.plans['ses:PM-03']); q.decision = 'aprobado';
                                       try { await put('plans', q.key, q); } catch (e) {} }""")
        ana.wait_for_selector("#saveErr:not([hidden])")
        self.assertIn("consulta", ana.inner_text("#saveErr"))
        self.assertEqual(ana.evaluate("S.plans['ses:PM-03'].decision"), "pendiente")

    def captura(self, page, nombre):
        """Con CAPTURAS=<carpeta> guarda capturas para revisar la interfaz."""
        if os.environ.get("CAPTURAS"):
            page.screenshot(path=str(Path(os.environ["CAPTURAS"]) / f"{nombre}.png"), full_page=True)

    def test_administrador_crea_un_usuario_y_le_asigna_clientes(self):
        page, errores = self.entrar("jefe.demo", al_cliente=False)
        page.click("a[href='/usuarios']")
        page.wait_for_selector("details.usuario")
        page.fill("#nUsuario", "nueva.e2e@interlan.com.co")
        page.fill("#nNombre", "Nueva Persona E2E")
        page.select_option("#nRol", "csm")
        page.click("#fNuevo button[type=submit]")
        page.wait_for_selector("details.usuario >> text=Nueva Persona E2E")
        nueva = page.locator("details.usuario", has_text="Nueva Persona E2E")
        nueva.locator("[data-cliente='demo']").check()
        nueva.locator("button[type=submit]").click()
        page.locator("details.usuario", has_text="Nueva Persona E2E").locator(".aviso:not(.error)").wait_for()
        self.assertTrue(page.locator("details.usuario", has_text="Nueva Persona E2E").locator("[data-cliente='demo']").is_checked())
        self.captura(page, "3-usuarios")
        self.assertEqual(errores, [])

    def test_administrador_consulta_la_bitacora(self):
        page, errores = self.entrar("jefe.demo", al_cliente=False)
        page.click("a[href='/bitacora']")
        page.wait_for_selector("table.bitacora")
        page.select_option("#bAccion", "sesion.iniciada")
        page.click("#fFiltros button[type=submit]")
        page.wait_for_timeout(300)
        acciones = set(page.locator("table.bitacora td code").all_inner_texts())
        self.assertEqual(acciones, {"sesion.iniciada"})
        self.captura(page, "4-bitacora")
        self.assertIn("formato=csv", page.get_attribute("#csv", "href"))
        self.assertEqual(errores, [])

    def test_mis_clientes_buscador_y_boton_por_solucion(self):
        page, errores = self.entrar("jefe.demo", al_cliente=False)
        page.fill("#buscar", "zzz")
        self.assertTrue(page.is_visible("#sinResultados"))
        page.fill("#buscar", "esc")
        self.assertFalse(page.is_visible("#sinResultados"))
        self.assertTrue(page.is_visible("li.cliente >> text=Cliente Demo"))
        page.fill("#buscar", "")
        self.captura(page, "5-mis-clientes")
        page.click("a.sol[href$='#plataforma/esc']")
        page.wait_for_url("**/clientes/demo#plataforma/esc")
        page.wait_for_selector(".nav button[data-v]")
        self.assertEqual(page.evaluate("ui.view"), "plataforma")
        self.assertEqual(page.evaluate("ui.pid"), "esc")
        self.assertEqual(errores, [])

    def test_salir_vuelve_a_la_entrada(self):
        page, _ = self.entrar("carla.csm")
        page.click("#bSalir")  # Salir visible arriba, junto al cliente
        page.wait_for_url("**/entrar")


if __name__ == "__main__":
    unittest.main()
