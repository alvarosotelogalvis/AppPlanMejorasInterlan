"""Arma la plantilla de un cliente: la plantilla base de la solución + el valor "Actual" de cada plan (ADR-0026).

Uso:
  python shared/herramientas/plantilla_cliente.py <base.json> <valores.json> <salida.json>

- base.json: plantilla base sin datos de cliente (shared/plantillas/SES.json, ESC.json…).
- valores.json: objeto {"<code o id del plan>": "<valor actual en la consola del cliente>"}.
  Ej.: {"PM-04": "Client password: sin contraseña · detener servicio: Off"}
- salida.json: plantilla del cliente. Contiene datos del cliente: guárdala FUERA del repositorio
  (carpeta del cliente o SharePoint), nunca en shared/plantillas/.

Falla si un código no existe en la base o si el resultado no cumple el esquema.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from jsonschema import Draft202012Validator

RAIZ = Path(__file__).resolve().parents[1]
ESQUEMA = RAIZ / "esquemas" / "plantilla-plan.schema.json"
MAX_CUR = 2000


class ErrorPlantilla(Exception):
    pass


def armar(base: dict, valores: dict[str, str]) -> dict:
    """Devuelve una copia de la plantilla base con 'cur' en los planes indicados."""
    plantilla = json.loads(json.dumps(base))
    por_clave = {}
    for p in plantilla["planes"]:
        por_clave[p["code"]] = p
        por_clave[p["id"]] = p
    desconocidos = [k for k in valores if k not in por_clave]
    if desconocidos:
        raise ErrorPlantilla(f"códigos que no existen en la plantilla base: {', '.join(desconocidos)}")
    for clave, valor in valores.items():
        texto = " ".join(str(valor or "").split())
        if len(texto) > MAX_CUR:
            raise ErrorPlantilla(f"{clave}: el valor actual supera {MAX_CUR} caracteres")
        if texto:
            por_clave[clave]["cur"] = texto
    return plantilla


def validar(plantilla: dict) -> list[str]:
    esquema = json.loads(ESQUEMA.read_text(encoding="utf-8"))
    return [f"{'/'.join(map(str, e.absolute_path)) or '(raíz)'}: {e.message}"
            for e in Draft202012Validator(esquema).iter_errors(plantilla)]


def main(argv: list[str]) -> int:
    if len(argv) != 3:
        print(__doc__)
        return 2
    base, valores, salida = (Path(a) for a in argv)
    try:
        plantilla = armar(json.loads(base.read_text(encoding="utf-8")), json.loads(valores.read_text(encoding="utf-8")))
    except ErrorPlantilla as e:
        print(f"✗ {e}")
        return 1
    errores = validar(plantilla)
    if errores:
        print("✗ la plantilla resultante no cumple el esquema:")
        for e in errores[:20]:
            print(f"    - {e}")
        return 1
    salida.write_text(json.dumps(plantilla, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    con = sum(1 for p in plantilla["planes"] if p.get("cur"))
    print(f"✓ {salida.name}: {con} de {len(plantilla['planes'])} planes con valor actual")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
