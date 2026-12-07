"""Servidor de producción en Windows con Waitress (ADR-0002): python AppAdmins/servir.py"""
import os

from waitress import serve

from appadmins import create_app

if __name__ == "__main__":
    serve(create_app(), host=os.environ.get("APPADMINS_HOST", "127.0.0.1"),
          port=int(os.environ.get("APPADMINS_PUERTO", "8080")), threads=8)
