"""Términos de clientes que nunca deben aparecer en las plantillas base ni en el HTML distribuido (ADR-0028).

El repositorio es público: la lista real vive en `shared/marcadores-clientes.local.txt`, que no se
versiona (.gitignore). El formato está en `shared/marcadores-clientes.example.txt`.
Si el archivo no existe, se avisa y solo se revisan los términos genéricos.
"""
from __future__ import annotations

import sys
from pathlib import Path

ARCHIVO = Path(__file__).resolve().parents[1] / "marcadores-clientes.local.txt"
_avisado = False


def cargar(ruta: Path = ARCHIVO) -> list[str]:
    """Términos en minúsculas, sin líneas vacías ni comentarios (#)."""
    global _avisado
    if not ruta.exists():
        if not _avisado:
            print(f"AVISO: no existe {ruta.name}; no se revisan nombres de clientes "
                  "(ver shared/marcadores-clientes.example.txt).", file=sys.stderr)
            _avisado = True
        return []
    terminos = []
    for linea in ruta.read_text(encoding="utf-8-sig").splitlines():
        t = linea.strip().lower()
        if t and not t.startswith("#"):
            terminos.append(t)
    return terminos
