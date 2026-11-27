"""Pruebas E2E de AppPlanesDeMejora sobre el HTML construido (ADR-0019).

Ejecutar:  python -m unittest discover -s AppTecnicos/pruebas -p "test_*.py"
Requiere Playwright (AppTecnicos/requirements-dev.txt) y Google Chrome o Microsoft Edge instalados.
Navegador: variable de entorno NAVEGADOR = chrome (por defecto) | msedge.
No cubre el selector nativo de carpetas (showDirectoryPicker): ver la lista de prueba manual en AppTecnicos/README.md.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
RAIZ = APP.parent
sys.path.insert(0, str(APP))
import build  # noqa: E402

try:
    from playwright.sync_api import sync_playwright, expect
except ImportError:  # pragma: no cover
    sync_playwright = None

PLANTILLAS = RAIZ / "shared" / "plantillas"
ESQUEMA = RAIZ / "shared" / "esquemas" / "plan-publicado.schema.json"
NAVEGADOR = os.environ.get("NAVEGADOR", "chrome")
MARCADORES_CLIENTE = ["ACME", "ACME Corporación", "ACME Banco", "ABCO", "ACME Seguros"]


def hash_canonico(obj: dict) -> str:
    sin = {k: v for k, v in obj.items() if k != "integridad"}
    return hashlib.sha256(json.dumps(sin, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).hexdigest()


@unittest.skipIf(sync_playwright is None, "Playwright no está instalado")
class E2E(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.html = build.construir(destino=Path(cls.tmp.name)).as_uri()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(channel=NAVEGADOR)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.tmp.cleanup()

    def setUp(self):
        self.ctx = self.browser.new_context(viewport={"width": 1500, "height": 950}, accept_downloads=True)
        self.page = self.ctx.new_page()
        self.errores = []
        self.page.on("pageerror", lambda e: self.errores.append(str(e)))
        self.page.goto(self.html)

    def tearDown(self):
        self.ctx.close()
        self.assertEqual(self.errores, [], "errores de JavaScript en la página")

    # ---------- ayudas ----------
    def elegir_archivo(self, selector: str, ruta: Path):
        with self.page.expect_file_chooser() as fc:
            self.page.click(selector)
        fc.value.set_files(str(ruta))

    def crear_plan(self, plantilla="SES", tecnico="José Pérez", cliente="Distribuidora de Bogotá"):
        pg = self.page
        pg.fill("#iTec", tecnico)
        pg.fill("#iCli", cliente)
        self.elegir_archivo("[data-act=cargar-plantilla]", PLANTILLAS / f"{plantilla}.json")
        expect(pg.locator(".pl-box.ok")).to_be_visible()
        pg.click("[data-act=crear]")
        expect(pg.locator(".ptab").first).to_be_visible()

    def fila(self, code: str):
        return self.page.locator("tr.pr", has=self.page.locator(f".pid:text-is('{code}')"))

    def descargar(self) -> tuple[str, dict]:
        pg = self.page
        pg.click("#bPublicar")
        with pg.expect_download() as dl:
            pg.click("[data-act=descargar]")
        d = dl.value
        ruta = Path(self.tmp.name) / d.suggested_filename
        d.save_as(ruta)
        return d.suggested_filename, json.loads(ruta.read_text(encoding="utf-8"))

    # ---------- pruebas ----------
    def test_inicio_sin_plan_y_sin_datos_de_clientes(self):
        pg = self.page
        expect(pg.locator(".page-h h2")).to_have_text("Crear plan de mejora")
        texto = pg.locator("body").inner_text()
        for m in MARCADORES_CLIENTE:
            self.assertNotIn(m, texto)
        self.assertIn("v" + build.leer_version(), texto)

    def test_crear_plan_muestra_las_columnas_estandar(self):
        self.crear_plan()
        pg = self.page
        n = len(json.loads((PLANTILLAS / "SES.json").read_text(encoding="utf-8"))["planes"])
        expect(pg.locator("tr.pr")).to_have_count(n)
        cab = [t.strip().lower() for t in pg.locator(".ptab").first.locator("thead th").all_inner_texts()]
        for col in ["id", "prioridad", "plan de mejora", "actual → recomendada", "impacto", "esfuerzo", "fase", "decisión", "aplicado en consola", "observaciones"]:
            self.assertIn(col, [c.replace("\n", " ") for c in cab])
        expect(pg.locator("#mPlan")).to_contain_text("Distribuidora de Bogotá")
        expect(pg.locator("#mPlan")).to_contain_text("SES · José Pérez")

    def test_lo_llenado_persiste_al_recargar(self):
        self.crear_plan()
        pg = self.page
        f = self.fila("PM-01")
        f.locator("textarea[data-campo=cur]").fill("Tamper Protection: Off")
        f.locator("textarea[data-campo=observaciones]").fill("Validado con el cliente")
        pg.wait_for_timeout(500)  # guardado diferido de los textos
        pg.reload()
        f = self.fila("PM-01")
        expect(f.locator("textarea[data-campo=cur]")).to_have_value("Tamper Protection: Off")
        expect(f.locator("textarea[data-campo=observaciones]")).to_have_value("Validado con el cliente")

    def test_actual_en_rojo_y_completo_como_la_vista_ses(self):
        self.crear_plan()
        cur = self.fila("PM-04").locator("textarea[data-campo=cur]")
        alto_vacio = cur.bounding_box()["height"]
        texto = "Clientes: contraseña de cliente desactivada · detener servicio: Off · desinstalar: Off · exportar políticas: Off"
        cur.fill(texto)
        self.assertGreater(cur.bounding_box()["height"], alto_vacio, "la caja crece con el texto")
        self.assertLessEqual(cur.evaluate("t => t.scrollHeight - t.clientHeight"), 2, "se ve todo el texto sin desplazar")
        rojo = self.page.evaluate("getComputedStyle(document.querySelector('.cc .c2')).color") != cur.evaluate("t => getComputedStyle(t).color")
        self.assertTrue(rojo)
        self.assertEqual(cur.evaluate("t => getComputedStyle(t).color"), self.page.evaluate("(() => { const s = document.createElement('span'); s.className = 'c1'; document.querySelector('.cc').append(s); const c = getComputedStyle(s).color; s.remove(); return c; })()"))
        self.page.wait_for_timeout(500)
        self.page.reload()
        cur = self.fila("PM-04").locator("textarea[data-campo=cur]")
        self.assertLessEqual(cur.evaluate("t => t.scrollHeight - t.clientHeight"), 2, "al recargar también se ve completo")

    def test_aplicado_en_consola_como_la_vista_ses(self):
        self.crear_plan()
        pg = self.page
        f = self.fila("PM-01")
        self.assertEqual(f.locator("select[data-dec] option").all_inner_texts(), ["Pendiente", "Aprobado", "Diferido", "Rechazado"])
        expect(f.locator(".p-app .appck")).to_have_count(0)  # solo con Aprobado
        f.locator("select[data-dec]").select_option("aprobado")
        casilla = self.fila("PM-01").locator(".p-app .appck")
        expect(casilla).to_have_text("Por aplicar")
        casilla.locator("input").check()
        expect(self.fila("PM-01").locator(".p-app .appck.on")).to_have_text("Aplicado")
        expect(self.fila("PM-01").locator(".p-app .appd")).to_be_visible()
        expect(pg.locator(".pv-dec")).to_contain_text("1/1")
        pg.reload()
        expect(self.fila("PM-01").locator(".p-app .appck.on")).to_have_text("Aplicado")
        self.fila("PM-01").locator("select[data-dec]").select_option("diferido")
        expect(self.fila("PM-01").locator(".p-app .appck")).to_have_count(0)
        self.fila("PM-01").locator("select[data-dec]").select_option("aprobado")
        expect(self.fila("PM-01").locator(".p-app .appck")).to_have_text("Por aplicar")

    def test_no_aplica_exige_motivo(self):
        self.crear_plan()
        pg = self.page
        self.fila("PM-02").locator("button.exp").click()
        pg.click("[data-act=noaplica]")
        pg.click("#fNa button[type=submit]")
        expect(pg.locator("#naErr")).to_contain_text("motivo")
        pg.fill("#naMot", "El cliente no tiene equipos con este sistema")
        pg.click("#fNa button[type=submit]")
        expect(self.fila("PM-02")).to_have_class(re.compile(r"\bna\b"))
        expect(self.fila("PM-02").locator(".dc-na")).to_have_text("No aplica")

    def test_agregar_eliminar_y_restaurar(self):
        self.crear_plan("ESC")
        pg = self.page
        pg.click("[data-act=agregar]")
        pg.fill("#pTitle", "Revisar reglas de reenvío")
        pg.fill("#pRec", "Sin reenvío automático a dominios externos")
        pg.select_option("#pSev", "high")
        pg.click("#fPlan button[type=submit]")
        expect(self.fila("AD-01")).to_be_visible()
        expect(self.fila("AD-01").locator(".tg-ad")).to_have_text("Adicional")
        self.fila("PM-01").locator("button.exp").click()
        pg.click("[data-act=eliminar]")
        pg.click("#mSi")
        expect(self.fila("PM-01")).to_have_count(0)
        pg.click("[data-act=restaurar]")
        expect(self.fila("PM-01")).to_have_count(1)

    def test_ventana_agregar_plan_cabe_en_pantallas_bajas(self):
        self.crear_plan()
        pg = self.page
        pg.set_viewport_size({"width": 1366, "height": 600})
        pg.click("[data-act=agregar]")
        alto = pg.viewport_size["height"]
        caja = pg.locator("#modal").bounding_box()
        self.assertLessEqual(caja["y"] + caja["height"], alto, "la ventana se sale de la pantalla")
        boton = pg.locator("#fPlan button[type=submit]").bounding_box()
        self.assertLessEqual(boton["y"] + boton["height"], alto, "el botón Agregar plan no se ve sin desplazar")
        pg.locator("#modal").evaluate("m => m.scrollTop = m.scrollHeight")
        expect(pg.locator("#fPlan button[type=submit]")).to_be_in_viewport()

    def test_descargar_genera_un_archivo_valido_y_retomar_lo_restaura(self):
        from jsonschema import Draft202012Validator
        self.crear_plan()
        f = self.fila("PM-01")
        f.locator("textarea[data-campo=cur]").fill("Desactivado")
        f.locator("select[data-dec]").select_option("aprobado")
        self.page.wait_for_timeout(500)
        nombre, datos = self.descargar()
        self.assertRegex(nombre, r"^PlanM-SES-DistribuidoraDeBogota-JosePerez-\d{8}\.json$")
        validador = Draft202012Validator(json.loads(ESQUEMA.read_text(encoding="utf-8")), format_checker=Draft202012Validator.FORMAT_CHECKER)
        self.assertEqual([e.message for e in validador.iter_errors(datos)], [])
        self.assertEqual(datos["integridad"]["hash"], hash_canonico(datos))
        self.assertEqual(datos["generadoPor"]["version"], build.leer_version())
        expect(self.page.locator(".pub-h")).to_contain_text(nombre)

        # Retomar en un navegador "limpio" (otro equipo)
        ruta = Path(self.tmp.name) / nombre
        ctx2 = self.browser.new_context(viewport={"width": 1500, "height": 950})
        pg2 = ctx2.new_page()
        try:
            pg2.goto(self.html)
            with pg2.expect_file_chooser() as fc:
                pg2.click(".ini [data-act=retomar]")
            fc.value.set_files(str(ruta))
            fila = pg2.locator("tr.pr", has=pg2.locator(".pid:text-is('PM-01')"))
            expect(fila.locator("textarea[data-campo=cur]")).to_have_value("Desactivado")
            expect(fila.locator("select[data-dec]")).to_have_value("aprobado")
            expect(pg2.locator("#mPlan")).to_contain_text("Distribuidora de Bogotá")
        finally:
            ctx2.close()

    def test_retomar_archivo_alterado_advierte_integridad(self):
        self.crear_plan()
        nombre, datos = self.descargar()
        datos["planes"][0]["cur"] = "editado a mano"
        ruta = Path(self.tmp.name) / ("alterado_" + nombre)
        ruta.write_text(json.dumps(datos), encoding="utf-8")
        pg = self.page
        pg.click("#bRetomar")
        with pg.expect_file_chooser() as fc:
            pg.click("#mSi")  # "Continuar": ya hay un plan activo; abre el selector de archivo
        fc.value.set_files(str(ruta))
        expect(pg.locator("#modal h3")).to_have_text("El archivo fue modificado fuera de la app")

    def test_plantilla_invalida_muestra_errores(self):
        mala = Path(self.tmp.name) / "mala.json"
        mala.write_text(json.dumps({"app": "interlan-plan-mejora-plantilla", "schemaVersion": 1, "solucion": {"codigo": "x"}}), encoding="utf-8")
        self.elegir_archivo("[data-act=cargar-plantilla]", mala)
        expect(self.page.locator("#modal h3")).to_have_text("La plantilla no es válida")


if __name__ == "__main__":
    unittest.main()
