"""Construye AppAssessmentsIngenieros en un solo archivo HTML (ADR-0019, ADR-0021).

Uso:  python AppTecnicos/build.py
Salida: AppTecnicos/dist/AppAssessmentsIngenieros_v<VERSION>.html

Solo biblioteca estándar. Incrusta tipografías (woff2), logos (png), CSS, JS y el prompt para la IA (ADR-0037) para que la app
funcione sin internet, y verifica el resultado:
  - no quedan marcadores de plantilla (__X__),
  - no hay recursos externos (<link>, src/href http, @import, url(http…)),
  - no aparecen nombres de clientes (lista local, fuera de git: ADR-0028).
"""
from __future__ import annotations

import base64
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ.parent / "shared" / "herramientas"))
import marcadores  # noqa: E402
SRC = RAIZ / "src"
DIST = RAIZ / "dist"

ESTILOS = ["estilos/vista.css", "estilos/apptec.css"]
SCRIPTS = ["js/nucleo.js", "js/guia.js", "js/almacen.js", "js/publicar.js", "js/ui.js"]
PROMPT = RAIZ.parent / "shared" / "prompts" / "generar-plantilla-desde-capturas.md"  # asistente (ADR-0037)
FUENTES = [  # (familia, peso, archivo)
    ("Poppins", "500", "Poppins-500.woff2"),
    ("Poppins", "600", "Poppins-600.woff2"),
    ("Poppins", "700", "Poppins-700.woff2"),
    ("Poppins", "800", "Poppins-800.woff2"),
    ("Nunito Sans", "200 1000", "NunitoSans-var.woff2"),
    ("JetBrains Mono", "100 800", "JetBrainsMono-var.woff2"),
]
UNICODE_LATIN = ("U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, "
                 "U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD")
VERSION_RE = re.compile(r"^\d+\.\d+\.\d+$")


class ErrorConstruccion(Exception):
    pass


def leer(rel: str) -> str:
    return (SRC / rel).read_text(encoding="utf-8")


def data_uri(ruta: Path, tipo: str) -> str:
    return f"data:{tipo};base64,{base64.b64encode(ruta.read_bytes()).decode('ascii')}"


def css_fuentes() -> str:
    reglas = []
    for familia, peso, archivo in FUENTES:
        uri = data_uri(SRC / "fuentes" / archivo, "font/woff2")
        reglas.append(
            f"@font-face{{font-family:'{familia}';font-style:normal;font-weight:{peso};font-display:swap;"
            f"src:url({uri}) format('woff2');unicode-range:{UNICODE_LATIN}}}"
        )
    return "/* Tipografías incrustadas (SIL OFL 1.1, ver src/fuentes/OFL.txt) */\n" + "\n".join(reglas)


def prompt_js() -> str:
    """El prompt para la IA como literal de JavaScript, seguro dentro de <script>."""
    texto = PROMPT.read_text(encoding="utf-8").replace("\r\n", "\n")
    return json.dumps(texto, ensure_ascii=False).replace("</", "<\\/")


def leer_version() -> str:
    v = (RAIZ / "VERSION").read_text(encoding="utf-8").strip()
    if not VERSION_RE.match(v):
        raise ErrorConstruccion(f"VERSION inválida: {v!r} (se espera MAYOR.MENOR.PARCHE)")
    return v


def verificar(html: str, marcadores_cliente: list[str] | None = None) -> None:
    """marcadores_cliente: por defecto, los de shared/marcadores-clientes.local.txt (ADR-0028)."""
    pendientes = sorted(set(re.findall(r"__[A-Z_]+__", html)))
    if pendientes:
        raise ErrorConstruccion(f"Quedaron marcadores sin reemplazar: {pendientes}")
    sin_datos = re.sub(r"data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]+", "data:…", html)
    externos = re.findall(r"<link\b[^>]*>|@import\b|url\(\s*['\"]?https?:|<script\b[^>]*\bsrc=|<img\b[^>]*\bsrc=['\"]https?:", sin_datos, re.I)
    if externos:
        raise ErrorConstruccion(f"Hay recursos externos en el HTML: {externos[:5]}")
    bajo = sin_datos.lower()
    for m in (marcadores.cargar() if marcadores_cliente is None else marcadores_cliente):
        if re.search(r"(?<!\w)" + re.escape(m) + r"(?!\w)", bajo):
            raise ErrorConstruccion(f"El HTML contiene el marcador de cliente {m!r}")


def construir(version: str | None = None, destino: Path | None = None) -> Path:
    version = version or leer_version()
    html = leer("index.html")
    css = "\n".join([css_fuentes()] + [leer(r) for r in ESTILOS])
    js = "\n".join(f"/* ---- {r} ---- */\n{leer(r)}" for r in SCRIPTS).replace("'__PROMPT_IA__'", prompt_js())
    if "</script" in js.lower():
        raise ErrorConstruccion("Un script contiene '</script', lo que rompería el HTML.")
    if "</style" in css.lower():
        raise ErrorConstruccion("Un estilo contiene '</style', lo que rompería el HTML.")
    html = (html.replace("/*__ESTILOS__*/", css)
                .replace("/*__SCRIPTS__*/", js)
                .replace("__LOGO_CLARO__", data_uri(SRC / "img" / "logo-light.png", "image/png"))
                .replace("__LOGO_OSCURO__", data_uri(SRC / "img" / "logo-dark.png", "image/png"))
                .replace("__APP_VERSION__", version))
    verificar(html)
    destino = destino or DIST
    destino.mkdir(parents=True, exist_ok=True)
    salida = destino / f"AppAssessmentsIngenieros_v{version}.html"
    salida.write_text(html, encoding="utf-8", newline="\n")
    return salida


def main() -> int:
    try:
        salida = construir()
    except (ErrorConstruccion, OSError) as e:
        print(f"✗ Error de construcción: {e}", file=sys.stderr)
        return 1
    print(f"✓ {salida.relative_to(RAIZ.parent)} ({salida.stat().st_size / 1024:.0f} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
