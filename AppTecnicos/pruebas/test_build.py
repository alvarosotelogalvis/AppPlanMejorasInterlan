"""Pruebas del script de construcción (ADR-0019, ADR-0021).

Ejecutar:  python -m unittest discover -s AppTecnicos/pruebas -p "test_*.py"
"""
from __future__ import annotations

import re
import sys
import tempfile
import unittest
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP))
import build  # noqa: E402


class Construccion(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.version = build.leer_version()
        cls.salida = build.construir(destino=Path(cls.tmp.name))
        cls.html = cls.salida.read_text(encoding="utf-8")

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_nombre_con_version(self):
        self.assertEqual(self.salida.name, f"AppAssessmentsIngenieros_v{self.version}.html")
        self.assertRegex(self.version, r"^\d+\.\d+\.\d+$")

    def test_version_visible_y_en_el_nucleo(self):
        self.assertIn(f"AppAssessmentsIngenieros v{self.version}", self.html)
        self.assertIn(f"('{self.version}')", self.html)

    def test_sin_marcadores_ni_recursos_externos(self):
        self.assertNotRegex(self.html, r"__[A-Z_]+__")
        sin_datos = re.sub(r"data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]+", "", self.html)
        self.assertNotIn("fonts.googleapis", sin_datos)
        self.assertNotRegex(sin_datos, r"<link\b|<script\b[^>]*\bsrc=|@import")

    def test_tipografias_y_logos_incrustados(self):
        self.assertEqual(self.html.count("font/woff2;base64,"), len(build.FUENTES))
        self.assertEqual(self.html.count("image/png;base64,"), 2)

    def test_un_solo_script_y_un_solo_estilo(self):
        self.assertEqual(len(re.findall(r"<script\b", self.html)), 1)
        self.assertEqual(len(re.findall(r"<style\b", self.html)), 1)

    def test_prompt_de_la_ia_incrustado(self):
        """El asistente "Nuevo assessment" lleva el prompt de shared/prompts (ADR-0037)."""
        self.assertNotIn("'__PROMPT_IA__'", self.html)
        self.assertIn("# Instrucciones para el agente de IA", self.html)
        self.assertNotIn("</script", self.html.split("<script>", 1)[1].rsplit("</script>", 1)[0].lower())

    def test_rechaza_version_invalida(self):
        original = (APP / "VERSION").read_text(encoding="utf-8")
        try:
            (APP / "VERSION").write_text("1.0\n", encoding="utf-8")
            with self.assertRaises(build.ErrorConstruccion):
                build.leer_version()
        finally:
            (APP / "VERSION").write_text(original, encoding="utf-8")

    def test_detecta_datos_de_cliente(self):
        with self.assertRaises(build.ErrorConstruccion):
            build.verificar("<html>Empresa Ejemplo S.A.</html>", ["empresa ejemplo s.a."])
        build.verificar("<html>Otra empresa</html>", ["empresa ejemplo s.a."])


if __name__ == "__main__":
    unittest.main()
