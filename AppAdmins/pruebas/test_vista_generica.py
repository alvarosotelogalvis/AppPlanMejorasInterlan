"""La vista Control que va en el repositorio es genérica: sin datos de clientes ni login propio (ADR-0028, ADR-0031)."""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "shared" / "herramientas"))

import marcadores  # noqa: E402

VISTA = RAIZ / "AppAdmins" / "appadmins" / "static" / "control"
TEXTO = [p for p in VISTA.rglob("*") if p.suffix in {".js", ".css"}]


class VistaGenerica(unittest.TestCase):
    def test_sin_terminos_de_clientes(self):
        terminos = marcadores.cargar()
        for p in TEXTO:
            texto = p.read_text(encoding="utf-8").lower()
            with self.subTest(archivo=p.name):
                self.assertEqual([t for t in terminos if t in texto], [])

    def test_sin_login_contrasenas_ni_demo_incrustados(self):
        app = (VISTA / "app.js").read_text(encoding="utf-8")
        for prohibido in ("viewLogin", "HASH[", "Interlan#2026", "DATA.demo", "DATA.official", "window.claude.use"):
            self.assertNotIn(prohibido, app)

    def test_sin_recursos_externos(self):
        for p in TEXTO:
            texto = p.read_text(encoding="utf-8")
            with self.subTest(archivo=p.name):
                self.assertNotIn("fonts.googleapis", texto)
                self.assertNotIn("https://cdn", texto)

    def test_solo_logos_de_interlan(self):
        logo = (VISTA / "logo.js").read_text(encoding="utf-8")
        self.assertIn('"il"', logo)
        self.assertIn('"ild"', logo)
        self.assertEqual(logo.count("data:image"), 2)


if __name__ == "__main__":
    unittest.main()
