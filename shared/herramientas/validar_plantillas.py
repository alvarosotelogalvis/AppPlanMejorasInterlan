"""Valida las plantillas de planes de mejora (ADR-0024, ADR-0026).

Uso:  python shared/herramientas/validar_plantillas.py [--cliente] [archivo.json ...]
Sin archivos valida todas las de shared/plantillas/ (plantillas base, sin datos de cliente).

Comprueba:
  1. Cumple el esquema shared/esquemas/plantilla-plan.schema.json.
  2. id y code únicos; cada plan pertenece a un grupo declarado y su code usa el prefijo del grupo.
  3. El id empieza por el código de la solución en minúsculas.
  4. Plantilla base: no contiene términos de clientes (GENERICOS y la lista local de ADR-0028)
     ni valores "Actual" (cur). Con --cliente (plantilla de un cliente, fuera de git) se omite este punto.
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

sys.path.insert(0, str(Path(__file__).resolve().parent))
import marcadores  # noqa: E402

# Términos genéricos que delatan datos de un cliente; los nombres de clientes están en
# shared/marcadores-clientes.local.txt, fuera de git (ADR-0028).
GENERICOS = [".com.co", "oficinas bancarias"]


def validar(ruta: Path, validador: Draft202012Validator, cliente: bool = False) -> list[str]:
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

    if cliente:
        return errores
    con_actual = [p["code"] for p in datos["planes"] if p.get("cur")]
    if con_actual:
        errores.append(f"una plantilla base no trae valores 'Actual' (cur): {', '.join(con_actual[:5])}")
    texto = crudo.decode("utf-8-sig").lower()
    for m in GENERICOS + marcadores.cargar():
        if m in texto:
            errores.append(f"contiene el marcador de cliente '{m}'")
    return errores


def main(argv: list[str]) -> int:
    esquema = json.loads(ESQUEMA.read_text(encoding="utf-8"))
    validador = Draft202012Validator(esquema, format_checker=Draft202012Validator.FORMAT_CHECKER)
    cliente = "--cliente" in argv
    rutas = [Path(a) for a in argv if a != "--cliente"] or sorted(CARPETA.glob("*.json"))
    if not rutas:
        print("No hay plantillas para validar.")
        return 1
    fallo = False
    for ruta in rutas:
        errores = validar(ruta, validador, cliente)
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
