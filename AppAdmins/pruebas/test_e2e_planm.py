"""E2E del flujo con PlanM: crear el cliente desde la carpeta y sincronizar un PlanM nuevo (ADR-0031)."""
from __future__ import annotations

import copy
import json
import os
import shutil
import subprocess
import tempfile
import threading
import unittest
from datetime import timedelta
from pathlib import Path

from base import Reloj  # noqa: F401  (asegura sys.path)
from werkzeug.serving import make_server

from appadmins import carpeta, create_app, db
from appadmins.correo import MemoriaSender

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None

RAIZ = Path(__file__).resolve().parents[2]
GENERADOR = RAIZ / "AppTecnicos" / "pruebas" / "contrato" / "generar_muestras.js"


@unittest.skipIf(sync_playwright is None or shutil.which("node") is None, "Requiere Playwright y Node.js")
class FlujoPlanM(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.carpeta = Path(cls.tmp.name) / "planes"
        r = subprocess.run(["node", str(GENERADOR), str(cls.carpeta)], capture_output=True, text=True, encoding="utf-8")
        assert r.returncode == 0, r.stderr
        cls.correo = MemoriaSender()
        cls.app = create_app({
            "ENTORNO": "pruebas", "SECRET_KEY": "s" * 32, "CODIGO_KEY": "c" * 32,
            "BASE_DATOS": str(Path(cls.tmp.name) / "e2e.db"), "CORREO": "memoria", "CORREO_SENDER": cls.correo,
            "SESSION_COOKIE_SECURE": False, "CARPETA_PLANES": str(cls.carpeta),
            "ENVIO_ESPERA": timedelta(0), "ENVIO_MAX_HORA_USUARIO": 1000, "ENVIO_MAX_HORA_IP": 1000,
        })
        with cls.app.app_context():
            ahora = db.iso(db.ahora())
            db.obtener().execute(
                "INSERT INTO usuario (id, usuario, nombre, correo, rol, creado, actualizado) "
                "VALUES (?, 'jefe.demo', 'Jefe Demo', 'jefe.demo@ejemplo.test', 'jefe', ?, ?)", (db.nuevo_id(), ahora, ahora))
        assert cls.app.test_cli_runner().invoke(args=["cargar-demo"]).exit_code == 0
        cls.srv = make_server("127.0.0.1", 0, cls.app, threaded=True)
        cls.base = f"http://127.0.0.1:{cls.srv.server_port}"
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        cls.nav = cls.pw.chromium.launch(channel=os.environ.get("NAVEGADOR", "chrome"))

    @classmethod
    def tearDownClass(cls):
        cls.nav.close()
        cls.pw.stop()
        cls.srv.shutdown()
        cls.tmp.cleanup()

    def entrar(self, usuario):
        ctx = self.nav.new_context(viewport={"width": 1400, "height": 1000})
        self.addCleanup(ctx.close)
        page = ctx.new_page()
        errores = []
        page.on("pageerror", lambda e: errores.append(str(e)))
        page.goto(self.base + "/entrar")
        page.fill("#usuario", usuario)
        page.click("#fUsuario button")
        page.wait_for_selector("#fCodigo:not([hidden])")
        page.fill("#codigo", [m for m in self.correo.enviados if m.para.startswith(usuario + "@")][-1].codigo)
        page.click("#fCodigo button[type=submit]")
        page.wait_for_url(lambda url: "/entrar" not in url)  # el login redirige con JavaScript
        page.wait_for_load_state("networkidle")
        return page, errores

    def captura(self, page, nombre):
        """Con CAPTURAS=<carpeta> guarda capturas para revisar la interfaz."""
        if os.environ.get("CAPTURAS"):
            page.screenshot(path=str(Path(os.environ["CAPTURAS"]) / f"{nombre}.png"), full_page=True)

    def test_flujo_completo(self):
        # 1. El Jefe crea el cliente desde la carpeta y asigna el equipo
        jefe, errores = self.entrar("jefe.demo")
        form = jefe.locator("form.nuevo")
        self.assertEqual(form.count(), 1)
        for sol, analista in (("SES", "Ana Analista"), ("ESC", "Bruno Analista")):
            fila = form.locator(f"tr[data-solucion='{sol}']")
            fila.locator("[name='analyst']").select_option(analista)
            fila.locator("[name='admin']").select_option("Andrés Administrador")
            fila.locator("[name='csm']").select_option("Carla CSM")
        self.captura(jefe, "1-jefe-cliente-nuevo")
        form.locator("button[type=submit]").click()
        jefe.wait_for_url("**/clientes/cliente-de-prueba-nandu**")
        jefe.wait_for_selector(".nav button[data-v]")
        self.assertEqual(jefe.evaluate("Object.keys(S.platforms).sort()"), ["esc", "ses"])
        self.assertEqual(errores, [])

        # 2. Llega un PlanM nuevo de SES con una decisión distinta
        f = next(self.carpeta.glob("PlanM-SES-*.json"))
        d = copy.deepcopy(json.loads(f.read_text(encoding="utf-8")))
        codigo = d["planes"][1]["code"]
        d["planes"][1].update(decision="aprobado", decDate="2026-12-02")
        d["planes"][1]["decHist"].append({"de": "rechazado", "a": "aprobado", "fecha": "2026-12-02T10:00:00.000Z"})
        d["generadoEn"] = "2026-12-03T10:00:00.000Z"
        d["integridad"] = {"algoritmo": "SHA-256", "hash": carpeta.hash_canonico(d)}
        (self.carpeta / "PlanM-SES-ClienteDePruebaNandu-JosePerez-03122026.json").write_text(
            json.dumps(d, ensure_ascii=False), encoding="utf-8")

        # 3. El administrador de la plataforma revisa y aplica
        admin, errores = self.entrar("andres.admin")
        admin.click("a[href='/clientes/cliente-de-prueba-nandu']")  # tiene dos clientes: el demo y este
        admin.wait_for_selector(".nav button[data-v]")
        admin.click(".nav button[data-v='datos']")
        admin.wait_for_selector("[data-pmver='ses']")
        admin.click("[data-pmver='ses']")
        admin.wait_for_selector(f"[data-pmdec='{codigo}']")
        admin.fill("#pmRef", "Correo del cliente del 2-dic")
        self.captura(admin, "2-admin-cambios-planm")
        admin.click("#pmApply")
        for _ in range(40):
            if admin.evaluate(f"(S.plans['ses:{codigo}']||{{}}).decision") == "aprobado":
                break
            admin.wait_for_timeout(250)
        self.assertEqual(admin.evaluate(f"S.plans['ses:{codigo}'].decision"), "aprobado")
        admin.wait_for_selector("#pmOut >> text=Al día")
        self.assertEqual(errores, [])

        # La analista no ve el botón de aplicar
        ana, _ = self.entrar("ana.analista")
        ana.click("a[href='/clientes/cliente-de-prueba-nandu']")
        ana.wait_for_selector(".nav button[data-v]")
        ana.click(".nav button[data-v='datos']")
        ana.wait_for_selector("#pmOut table")
        self.assertEqual(ana.locator("#pmApply").count(), 0)


if __name__ == "__main__":
    unittest.main()
