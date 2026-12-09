"""Pruebas E2E de AppAssessmentsIngenieros sobre el HTML construido (ADR-0019).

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
import marcadores  # noqa: E402  (shared/herramientas, agregado por build)

try:
    from playwright.sync_api import sync_playwright, expect
except ImportError:  # pragma: no cover
    sync_playwright = None

PLANTILLAS = RAIZ / "shared" / "plantillas"
ESQUEMA = RAIZ / "shared" / "esquemas" / "plan-publicado.schema.json"
NAVEGADOR = os.environ.get("NAVEGADOR", "chrome")
ACTUAL = {"PM-01": "Tamper Protection: Off en 2 políticas", "PM-04": "Client password: sin contraseña · detener servicio: Off"}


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
        # Plantilla de un cliente de prueba: la base SES con valores "Actual" genéricos (ADR-0026)
        base = json.loads((PLANTILLAS / "SES.json").read_text(encoding="utf-8"))
        for p in base["planes"]:
            if p["code"] in ACTUAL:
                p["cur"] = ACTUAL[p["code"]]
        cls.plantilla_cliente = Path(cls.tmp.name) / "SES-cliente-prueba.json"
        cls.plantilla_cliente.write_text(json.dumps(base, ensure_ascii=False), encoding="utf-8")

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
        self.elegir_archivo("[data-act=cargar-plantilla]", plantilla if isinstance(plantilla, Path) else PLANTILLAS / f"{plantilla}.json")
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
        bajo = texto.lower()
        for m in marcadores.cargar():  # lista local, fuera de git (ADR-0028)
            self.assertNotIn(m, bajo)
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
        self.fila("PM-01").locator("textarea[data-campo=observaciones]").fill("Validado con el cliente")
        pg.wait_for_timeout(500)  # guardado diferido de los textos
        pg.reload()
        expect(self.fila("PM-01").locator("textarea[data-campo=observaciones]")).to_have_value("Validado con el cliente")

    def test_actual_viene_de_la_plantilla_en_rojo_y_se_puede_actualizar(self):
        self.crear_plan(self.plantilla_cliente)
        pg = self.page
        f = self.fila("PM-04")
        cur = f.locator("textarea[data-campo=cur]")
        expect(cur).to_have_value(ACTUAL["PM-04"])
        rojo = cur.evaluate("e => getComputedStyle(e).color")
        self.assertNotEqual(rojo, f.locator(".cc .c2").evaluate("e => getComputedStyle(e).color"))
        expect(f.locator(".tg-mod")).to_be_hidden()
        expect(self.fila("PM-02").locator("textarea[data-campo=cur]")).to_have_attribute("placeholder", "Sin dato en la plantilla")
        # El técnico actualiza el valor (ADR-0027): queda marcado y la caja crece con el texto
        alto = cur.bounding_box()["height"]
        cur.fill("Client password: configurada · detener servicio: On · revisado con el cliente en la consola el día de la sesión")
        self.assertGreater(cur.bounding_box()["height"], alto)
        self.assertLessEqual(cur.evaluate("t => t.scrollHeight - t.clientHeight"), 2)
        expect(f.locator(".tg-mod")).to_be_visible()
        self.assertIn(ACTUAL["PM-04"], f.locator(".tg-mod").get_attribute("title"))
        f.locator("button.exp").click()
        expect(pg.locator(".pd-orig")).to_contain_text(ACTUAL["PM-04"])
        pg.click("[data-act=restaurar-cur]")
        expect(self.fila("PM-04").locator("textarea[data-campo=cur]")).to_have_value(ACTUAL["PM-04"])
        expect(self.fila("PM-04").locator(".tg-mod")).to_be_hidden()
        # En modo lectura se ve en rojo, sin caja de texto
        pg.click("#bEdit")
        expect(self.fila("PM-04").locator(".cc .c1")).to_have_text(ACTUAL["PM-04"])
        expect(pg.locator("textarea[data-campo=cur]")).to_have_count(0)
        expect(self.fila("PM-02").locator(".cc .c0")).to_have_text("Sin dato en la plantilla")
        pg.click("#bEdit")
        # En un plan adicional el técnico también escribe "Actual", en rojo
        pg.click("[data-act=agregar]")
        pg.fill("#pTitle", "Revisar exclusiones")
        pg.fill("#pRec", "Sin exclusiones amplias")
        pg.click("#fPlan button[type=submit]")
        ad = self.fila("AD-01").locator("textarea[data-campo=cur]")
        ad.fill("Exclusiones por carpeta en 3 políticas")
        self.assertEqual(ad.evaluate("t => getComputedStyle(t).color"), rojo)
        expect(self.fila("AD-01").locator(".tg-mod")).to_have_count(0)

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
        self.crear_plan(self.plantilla_cliente)
        f = self.fila("PM-01")
        f.locator("textarea[data-campo=observaciones]").fill("Revisado en la consola")
        f.locator("textarea[data-campo=cur]").fill("Tamper Protection: On")
        f.locator("select[data-dec]").select_option("aprobado")
        self.page.wait_for_timeout(500)
        nombre, datos = self.descargar()
        self.assertRegex(nombre, r"^PlanM-SES-DistribuidoraDeBogota-JosePerez-\d{8}\.json$")
        validador = Draft202012Validator(json.loads(ESQUEMA.read_text(encoding="utf-8")), format_checker=Draft202012Validator.FORMAT_CHECKER)
        self.assertEqual([e.message for e in validador.iter_errors(datos)], [])
        self.assertEqual(datos["integridad"]["hash"], hash_canonico(datos))
        self.assertEqual(datos["generadoPor"]["version"], build.leer_version())
        pm01 = next(p for p in datos["planes"] if p["code"] == "PM-01")
        self.assertEqual((pm01["cur"], pm01["curPlantilla"]), ("Tamper Protection: On", ACTUAL["PM-01"]))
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
            expect(fila.locator("textarea[data-campo=cur]")).to_have_value("Tamper Protection: On")
            expect(fila.locator(".tg-mod")).to_be_visible()
            expect(fila.locator("textarea[data-campo=observaciones]")).to_have_value("Revisado en la consola")
            expect(fila.locator("select[data-dec]")).to_have_value("aprobado")
            expect(pg2.locator("#mPlan")).to_contain_text("Distribuidora de Bogotá")
        finally:
            ctx2.close()

    def test_boton_guardar_plan(self):
        self.crear_plan()
        expect(self.page.locator("#bPublicar")).to_have_text("Guardar plan")
        self.page.click("#bPublicar")
        expect(self.page.locator(".page-h h2")).to_have_text("Guardar plan en SharePoint")
        expect(self.page.locator("[data-act=publicar]")).to_have_text("Guardar plan")

    def test_vista_para_el_cliente_es_de_solo_lectura(self):
        self.crear_plan(self.plantilla_cliente)
        pg = self.page
        f = self.fila("PM-01")
        f.locator("select[data-dec]").select_option("aprobado")
        self.fila("PM-01").locator("textarea[data-campo=observaciones]").fill("Se aplica primero en el grupo piloto")
        self.fila("PM-02").locator("button.exp").click()
        pg.click("[data-act=eliminar]")
        pg.click("#mSi")
        pg.wait_for_timeout(500)
        with pg.expect_download() as dl:
            pg.click(".page-h [data-act=vista-cliente]")
        d = dl.value
        self.assertRegex(d.suggested_filename, r"^VistaCliente-SES-DistribuidoraDeBogota-JosePerez-\d{8}\.html$")
        ruta = Path(self.tmp.name) / d.suggested_filename
        d.save_as(ruta)

        # El cliente la abre en su navegador, sin la app ni datos guardados
        ctx2 = self.browser.new_context(viewport={"width": 1500, "height": 950})
        pg2 = ctx2.new_page()
        errores = []
        pg2.on("pageerror", lambda e: errores.append(str(e)))
        try:
            pg2.goto(ruta.as_uri())
            fila = lambda c: pg2.locator("tr.pr", has=pg2.locator(f".pid:text-is('{c}')"))
            expect(fila("PM-01").locator(".dc-aprobado")).to_have_text("Aprobado")
            expect(fila("PM-01").locator(".obs")).to_have_text("Se aplica primero en el grupo piloto")
            expect(fila("PM-04").locator(".cc .c1")).to_have_text(ACTUAL["PM-04"])
            expect(fila("PM-02")).to_have_count(0)  # los planes eliminados no van en la vista del cliente
            expect(pg2.locator("#mPlan")).to_contain_text("Distribuidora de Bogotá")
            expect(pg2.locator("textarea, select[data-dec], [data-act=agregar], [data-act=vista-cliente], [data-view=publicar]")).to_have_count(0)
            for b in ["#bEdit", "#bPublicar", "#bRespaldo", "#bRetomar", "#bNuevo"]:
                expect(pg2.locator(b)).to_be_hidden()
            fila("PM-01").locator("button.exp").click()
            expect(pg2.locator(".pd")).to_be_visible()
            pg2.fill("#gSearch", "Tamper")
            expect(pg2.locator("tr.pr").first).to_be_visible()
            self.assertIsNone(pg2.evaluate("localStorage.getItem('apptec-planm-v1')"), "la vista del cliente no guarda el plan")
            self.assertEqual(errores, [])
        finally:
            ctx2.close()

        # Abrirla en el equipo del técnico no reemplaza su plan activo
        pg3 = self.ctx.new_page()
        pg3.goto(ruta.as_uri())
        expect(pg3.locator("body.modo-cliente")).to_have_count(1)
        pg3.close()
        pg.reload()
        expect(self.fila("PM-02")).to_have_count(0)
        expect(pg.locator("[data-act=restaurar]")).to_have_count(1)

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
        expect(self.page.locator("#modal h3")).to_have_text("El JSON no es válido")
        expect(self.page.locator("#modal [data-act=copiar-errores]")).to_be_visible()

    # ---------- asistente "Nuevo assessment" (ADR-0037) ----------
    def llenar_datos_asistente(self, cliente="Distribuidora de Bogotá"):
        pg = self.page
        pg.fill("#aCod", "ses")
        expect(pg.locator("#aCod")).to_have_value("SES")
        pg.fill("#aSol", "Symantec Endpoint Security")
        pg.fill("#aCli", cliente)
        pg.fill("#aFec", "2026-12-09")
        pg.fill("#aMn0", "Best Practices SES")
        pg.fill("#aMu0", "https://example.com/ses.pdf")
        pg.click("[data-act=asis-agregar-manual]")
        pg.fill("#aMn1", "Hardening")
        pg.select_option("#aMf1", "adjunto")
        expect(pg.locator("label[for=aMu1]")).to_contain_text("Nombre del PDF")
        pg.fill("#aMu1", "Hardening-SES.pdf")

    def test_asistente_cuatro_pasos_hasta_crear_el_plan(self):
        pg = self.page
        pg.click("#main [data-view=asistente]")
        expect(pg.locator(".page-h h2")).to_have_text("Nuevo assessment")
        expect(pg.locator(".asis-check li")).not_to_have_count(0)
        pg.click("text=Siguiente: datos del assessment")
        pg.click("text=Siguiente: prompt para la IA")
        expect(pg.locator("#aErr")).to_contain_text("Escribe el nombre del cliente")
        self.llenar_datos_asistente()
        pg.reload()  # el borrador se conserva en el navegador
        pg.click("#nav [data-view=asistente]")
        pg.click(".asis-pasos [data-paso='3']")
        expect(pg.locator(".asis-ol")).to_contain_text("Hardening-SES.pdf")
        with pg.expect_download() as dl:
            pg.click("[data-act=asis-descargar][data-ext=md]")
        self.assertEqual(dl.value.suggested_filename, "Prompt-SES-DistribuidoraDeBogota.md")
        ruta = Path(self.tmp.name) / dl.value.suggested_filename
        dl.value.save_as(ruta)
        prompt = ruta.read_text(encoding="utf-8")
        self.assertIn("**Cliente**: `Distribuidora de Bogotá`", prompt)
        self.assertIn("`Hardening · Adjunto: Hardening-SES.pdf`", prompt)
        self.assertIn("# Instrucciones para el agente de IA", prompt)
        self.assertNotIn("## Cómo usarlo", prompt)
        expect(pg.locator("[data-act=asis-descargar][data-ext=md]")).to_have_text("Descargar prompt .md")
        with pg.expect_download() as dl_txt:
            pg.click("[data-act=asis-descargar][data-ext=txt]")
        self.assertEqual(dl_txt.value.suggested_filename, "Prompt-SES-DistribuidoraDeBogota.txt")
        ruta_txt = Path(self.tmp.name) / dl_txt.value.suggested_filename
        dl_txt.value.save_as(ruta_txt)
        self.assertEqual(ruta_txt.read_text(encoding="utf-8"), prompt)
        pg.click("text=Ya tengo el JSON")
        self.elegir_archivo("[data-act=asis-abrir-json]", self.plantilla_cliente)
        expect(pg.locator(".page-h h2")).to_have_text("Crear plan de mejora")
        expect(pg.locator(".pl-box.ok")).to_be_visible()
        expect(pg.locator("#iCli")).to_have_value("Distribuidora de Bogotá")
        pg.fill("#iTec", "José Pérez")
        pg.click("[data-act=crear]")
        expect(pg.locator(".ptab").first).to_be_visible()
        expect(pg.locator("#nav [data-view=asistente]")).to_have_text("Cómo hacer un assessment")

    def test_asistente_json_roto_permite_copiar_errores(self):
        pg = self.page
        roto = Path(self.tmp.name) / "roto.json"
        roto.write_text('{"app": "interlan-plan-mejora-plantilla", ', encoding="utf-8")
        pg.click("#main [data-view=asistente]")
        pg.click(".asis-pasos [data-paso='4']")
        self.elegir_archivo("[data-act=asis-abrir-json]", roto)
        expect(pg.locator("#modal h3")).to_have_text("El JSON no es válido")
        expect(pg.locator("#modal")).to_contain_text("no es un JSON válido")
        pg.click("[data-act=copiar-errores]")
        expect(pg.locator("#toast")).to_contain_text("copiado")

    def test_asistente_pegar_codigo_de_copilot(self):
        pg = self.page
        pg.click("#main [data-view=asistente]")
        pg.click("text=Siguiente: datos del assessment")
        self.llenar_datos_asistente(cliente="Cliente Pegado")
        pg.click(".asis-pasos [data-paso='4']")
        codigo = self.plantilla_cliente.read_text(encoding="utf-8")
        mitad = len(codigo) // 2
        # Respuesta en dos partes, como la entrega un chat cuando el JSON es largo
        respuesta = f"Aquí está el plan (parte 1 de 2):\n```json\n{codigo[:mitad]}\n```\nParte 2 de 2:\n```json\n{codigo[mitad:]}\n```\n**Informe**: 2 planes sin dato."
        pg.fill("#aPegado", respuesta)
        pg.click("[data-act=asis-usar-pegado]")
        expect(pg.locator(".page-h h2")).to_have_text("Crear plan de mejora")
        expect(pg.locator(".pl-box.ok")).to_contain_text("código pegado del chat")
        expect(pg.locator("#iCli")).to_have_value("Cliente Pegado")
        expect(pg.locator("#toast")).to_contain_text("unidas 2 partes")
        pg.fill("#iTec", "José Pérez")
        pg.click("[data-act=crear]")
        expect(pg.locator(".ptab").first).to_be_visible()

    def test_asistente_pegar_codigo_cortado_muestra_errores(self):
        pg = self.page
        pg.click("#main [data-view=asistente]")
        pg.click(".asis-pasos [data-paso='4']")
        pg.fill("#aPegado", '```json\n{"app": "interlan-plan-mejora-plantilla", "planes": [\n```')
        pg.click("[data-act=asis-usar-pegado]")
        expect(pg.locator("#modal h3")).to_have_text("El JSON no es válido")
        expect(pg.locator("#modal [data-act=copiar-errores]")).to_be_visible()

    def test_asistente_con_plan_activo_ofrece_respaldo(self):
        self.crear_plan()
        pg = self.page
        pg.click("#nav [data-view=asistente]")
        pg.click(".asis-pasos [data-paso='4']")
        self.elegir_archivo("[data-act=asis-abrir-json]", self.plantilla_cliente)
        expect(pg.locator("#modal h3")).to_have_text("Iniciar un plan nuevo")
        pg.click("#mSi")
        expect(pg.locator(".page-h h2")).to_have_text("Crear plan de mejora")
        expect(pg.locator(".pl-box.ok")).to_be_visible()


if __name__ == "__main__":
    unittest.main()
