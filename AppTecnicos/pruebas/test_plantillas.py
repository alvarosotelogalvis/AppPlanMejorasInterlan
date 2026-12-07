"""Pruebas de las plantillas y de sus herramientas (ADR-0024, ADR-0026).

Ejecutar:  python -m unittest discover -s AppTecnicos/pruebas -p "test_*.py"
"""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "shared" / "herramientas"))
import plantilla_cliente  # noqa: E402
import validar_plantillas  # noqa: E402

BASE = RAIZ / "shared" / "plantillas"


class Plantillas(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        esquema = json.loads(validar_plantillas.ESQUEMA.read_text(encoding="utf-8"))
        cls.validador = Draft202012Validator(esquema, format_checker=Draft202012Validator.FORMAT_CHECKER)
        cls.tmp = tempfile.TemporaryDirectory()

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def base(self, cod="SES") -> dict:
        return json.loads((BASE / f"{cod}.json").read_text(encoding="utf-8"))

    def test_plantillas_base_validas_y_sin_actual(self):
        for ruta in sorted(BASE.glob("*.json")):
            self.assertEqual(validar_plantillas.validar(ruta, self.validador), [], ruta.name)
            self.assertFalse(any(p.get("cur") for p in json.loads(ruta.read_text(encoding="utf-8"))["planes"]), ruta.name)

    def test_armar_plantilla_de_cliente_con_actual(self):
        pl = plantilla_cliente.armar(self.base(), {"PM-04": "  Client password:  sin contraseña ", "ses.pol.r_fwOn": "Firewall: Off"})
        cur = {p["code"]: p.get("cur") for p in pl["planes"]}
        self.assertEqual(cur["PM-04"], "Client password: sin contraseña")
        self.assertEqual(cur["PM-05"], "Firewall: Off", "también acepta el id del plan")
        self.assertIsNone(cur["PM-01"])
        self.assertEqual(plantilla_cliente.validar(pl), [])
        self.assertNotIn("cur", self.base()["planes"][3], "no modifica la base")

    def test_codigo_inexistente_falla(self):
        with self.assertRaises(plantilla_cliente.ErrorPlantilla):
            plantilla_cliente.armar(self.base(), {"PM-99": "x"})

    def test_plantilla_de_cliente_no_pasa_como_base(self):
        ruta = Path(self.tmp.name) / "cliente.json"
        ruta.write_text(json.dumps(plantilla_cliente.armar(self.base("ESC"), {"PM-01": "SPF: Off"}), ensure_ascii=False), encoding="utf-8")
        self.assertTrue(any("Actual" in e for e in validar_plantillas.validar(ruta, self.validador)))
        self.assertEqual(validar_plantillas.validar(ruta, self.validador, cliente=True), [])


if __name__ == "__main__":
    unittest.main()
