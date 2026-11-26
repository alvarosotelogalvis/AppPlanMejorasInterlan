"""Valida las plantillas de planes de mejora (ADR-0024).

Uso:  python shared/herramientas/validar_plantillas.py [archivo.json ...]
Sin argumentos valida todas las de shared/plantillas/.

Comprueba:
  1. Cumple el esquema shared/esquemas/plantilla-plan.schema.json.
  2. id y code únicos; cada plan pertenece a un grupo declarado y su code usa el prefijo del grupo.
  3. El id empieza por el código de la solución en minúsculas.
  4. No contiene marcadores de datos de clientes conocidos (lista MARCADORES).
Sale con código 1 si alguna plantilla falla.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from jsonschema import Draft202012Validator

RAIZ = Path(__file__).resolve().parents[1]
ESQUEMA = RAIZ / "esquemas" / "plantilla-plan.schema.json"
CARPETA = RAIZ / "plantillas"

# Términos que nunca deben aparecer en una plantilla (datos de clientes de referencia).
MARCADORES = [
    "acme", "ACME Corporación", "ACME Corporación", "ACME Corporación", "acme banco",
    "abco", "acme seguros", ".com.co", "soar", "siem", "oficinas bancarias",
]


def validar(ruta: Path, validador: Draft202012Validator) -> list[str]:
    errores: list[str] = []
    crudo = ruta.read_bytes()
    if crudo.startswith(b"\xef\xbb\xbf"):
        errores.append("tiene BOM UTF-8")
    try:
        datos = json.loads(crudo.decode("utf-8-sig"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        return [f"no es JSON UTF-8 válido: {e}"]

    for e in validador.iter_errors(datos):
        lugar = "/".join(str(p) for p in e.absolute_path) or "(raíz)"
        errores.append(f"esquema en {lugar}: {e.message}")
    if errores:
        return errores

    grupos = {g["id"]: g for g in datos["grupos"]}
    if len(grupos) != len(datos["grupos"]):
        errores.append("hay ids de grupo repetidos")
    sol = datos["solucion"]["codigo"].lower()
    vistos_id: set[str] = set()
    vistos_code: set[str] = set()
    for p in datos["planes"]:
        if p["id"] in vistos_id:
            errores.append(f"id repetido: {p['id']}")
        if p["code"] in vistos_code:
            errores.append(f"code repetido: {p['code']}")
        vistos_id.add(p["id"])
        vistos_code.add(p["code"])
        g = grupos.get(p["grupo"])
        if g is None:
            errores.append(f"{p['id']}: grupo no declarado '{p['grupo']}'")
        elif not p["code"].startswith(g["prefijo"] + "-"):
            errores.append(f"{p['id']}: el code {p['code']} no usa el prefijo {g['prefijo']}")
        if not p["id"].startswith(sol + "."):
            errores.append(f"{p['id']}: el id debe empezar por '{sol}.'")

    texto = crudo.decode("utf-8-sig").lower()
    for m in MARCADORES:
        if m in texto:
            errores.append(f"contiene el marcador de cliente '{m}'")
    return errores


def main(argv: list[str]) -> int:
    esquema = json.loads(ESQUEMA.read_text(encoding="utf-8"))
    validador = Draft202012Validator(esquema, format_checker=Draft202012Validator.FORMAT_CHECKER)
    rutas = [Path(a) for a in argv] or sorted(CARPETA.glob("*.json"))
    if not rutas:
        print("No hay plantillas para validar.")
        return 1
    fallo = False
    for ruta in rutas:
        errores = validar(ruta, validador)
        if errores:
            fallo = True
            print(f"✗ {ruta.name}")
            for e in errores:
                print(f"    - {e}")
        else:
            datos = json.loads(ruta.read_text(encoding="utf-8"))
            print(f"✓ {ruta.name}: {datos['solucion']['codigo']} v{datos['versionPlantilla']}, "
                  f"{len(datos['planes'])} planes en {len(datos['grupos'])} grupos")
    return 1 if fallo else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
