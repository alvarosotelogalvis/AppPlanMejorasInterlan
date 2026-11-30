"""Pruebas de contrato: lo que publica AppTecnicos cumple el formato que leerá AppAdmins (ADR-0014).

Ejecutar:  python -m unittest discover -s AppTecnicos/pruebas -p "test_*.py"
Requiere: Node.js y jsonschema (AppTecnicos/requirements-dev.txt).
"""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator

RAIZ = Path(__file__).resolve().parents[2]
ESQUEMA = RAIZ / "shared" / "esquemas" / "plan-publicado.schema.json"
GENERADOR = Path(__file__).resolve().parent / "contrato" / "generar_muestras.js"
REGEX_NOMBRE = re.compile(r"^PlanM-[A-Za-z0-9]+-[A-Za-z0-9]+-[A-Za-z0-9]+-(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])\d{4}(_\d+)?\.json$")


def hash_canonico(obj: dict) -> str:
    """Misma regla que nucleo.js: JSON con claves ordenadas, sin espacios, UTF-8."""
    sin = {k: v for k, v in obj.items() if k != "integridad"}
    texto = json.dumps(sin, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()


@unittest.skipIf(shutil.which("node") is None, "Node.js no está instalado")
class ContratoPlanPublicado(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        r = subprocess.run(["node", str(GENERADOR), cls.tmp.name], capture_output=True, text=True, encoding="utf-8", check=False)
        if r.returncode != 0:
            raise RuntimeError(f"El generador de muestras falló:\n{r.stderr}")
        cls.archivos = sorted(Path(cls.tmp.name).glob("*.json"))
        esquema = json.loads(ESQUEMA.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(esquema)
        cls.validador = Draft202012Validator(esquema, format_checker=Draft202012Validator.FORMAT_CHECKER)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_genera_un_archivo_por_plantilla(self):
        self.assertEqual(len(self.archivos), 2)

    def test_nombre_cumple_adr_0017(self):
        for f in self.archivos:
            self.assertRegex(f.name, REGEX_NOMBRE)
            self.assertIn("ClienteDePruebaNandu-JosePerez-26112026", f.name)

    def test_cumple_el_esquema(self):
        for f in self.archivos:
            datos = json.loads(f.read_text(encoding="utf-8"))
            errores = [f"{'/'.join(map(str, e.absolute_path))}: {e.message}" for e in self.validador.iter_errors(datos)]
            self.assertEqual(errores, [], f.name)

    def test_hash_coincide_entre_javascript_y_python(self):
        for f in self.archivos:
            datos = json.loads(f.read_text(encoding="utf-8"))
            self.assertEqual(datos["integridad"]["hash"], hash_canonico(datos), f.name)

    def test_alterar_el_archivo_rompe_la_integridad(self):
        datos = json.loads(self.archivos[0].read_text(encoding="utf-8"))
        datos["planes"][0]["cur"] = "editado a mano"
        self.assertNotEqual(datos["integridad"]["hash"], hash_canonico(datos))

    def test_contenido_de_las_columnas_del_tecnico(self):
        for f in self.archivos:
            datos = json.loads(f.read_text(encoding="utf-8"))
            planes = datos["planes"]
            aplic = [p for p in planes if p["doneDate"]]
            self.assertEqual(len(aplic), 1)
            self.assertEqual(aplic[0]["decision"], "aprobado")
            self.assertEqual(aplic[0]["state"], "aplic")
            self.assertEqual(aplic[0]["doneDate"], "2026-11-26")
            self.assertEqual(datos["resumen"]["aplicados"], 1)
            self.assertEqual(sorted(datos["resumen"]["porDecision"]), ["aprobado", "diferido", "pendiente", "rechazado"])
            na = [p for p in planes if p["noAplica"]]
            self.assertEqual(len(na), 1)
            self.assertTrue(na[0]["observaciones"])
            self.assertEqual(len(datos["planesEliminados"]), 1)
            self.assertEqual([p["code"] for p in planes if p["origen"] == "propio"], ["AD-01"])
            self.assertEqual(datos["resumen"]["total"], len(planes))
            # "Actual": valor original de la plantilla y actualización del técnico (ADR-0026, ADR-0027)
            self.assertEqual(aplic[0]["curPlantilla"], aplic[0]["cur"])
            b = next(p for p in planes if p["decision"] == "rechazado")
            self.assertEqual(b["cur"], "Actualizado por el técnico en la consola")
            self.assertNotIn("curPlantilla", b, "la plantilla no traía valor")

    def test_aplicado_sin_aprobar_no_cumple_el_esquema(self):
        datos = json.loads(self.archivos[0].read_text(encoding="utf-8"))
        p = next(x for x in datos["planes"] if x["doneDate"])
        p["decision"] = "rechazado"
        self.assertTrue(any(True for _ in self.validador.iter_errors(datos)))
        p["decision"] = "implementado"
        self.assertTrue(any(True for _ in self.validador.iter_errors(datos)), "los estados ESC ya no son válidos")

    def test_no_aplica_sin_motivo_no_cumple_el_esquema(self):
        datos = json.loads(self.archivos[0].read_text(encoding="utf-8"))
        p = next(x for x in datos["planes"] if x["noAplica"])
        p["observaciones"] = ""
        self.assertTrue(any(True for _ in self.validador.iter_errors(datos)))


if __name__ == "__main__":
    unittest.main()
