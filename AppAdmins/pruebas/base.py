"""Utilidades comunes de las pruebas de AppAdmins."""
from __future__ import annotations

import re
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from appadmins import create_app, db  # noqa: E402
from appadmins.correo import MemoriaSender  # noqa: E402


class Reloj:
    def __init__(self) -> None:
        self.t = datetime(2026, 12, 7, 15, 0, 0, tzinfo=timezone.utc)

    def __call__(self) -> datetime:
        return self.t

    def avanzar(self, **kw) -> None:
        self.t += timedelta(**kw)


class PruebaApp(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.reloj = Reloj()
        self.correo = MemoriaSender()
        self.app = create_app({
            "ENTORNO": "pruebas", "SECRET_KEY": "s" * 32, "CODIGO_KEY": "c" * 32,
            "BASE_DATOS": str(Path(self.tmp.name) / "t.db"), "CORREO": "memoria",
            "CORREO_SENDER": self.correo, "RELOJ": self.reloj, "SESSION_COOKIE_SECURE": False,
        })
        self.cli = self.app.test_client()

    def tearDown(self) -> None:
        self.tmp.cleanup()

    # --- ayudas ---
    def crear_usuario(self, usuario="jefe.prueba", rol="administrador", activo=True) -> str:
        with self.app.app_context():
            con = db.obtener()
            uid = db.nuevo_id()
            ahora = db.iso(db.ahora())
            con.execute(
                "INSERT INTO usuario (id, usuario, nombre, correo, rol, activo, creado, actualizado) VALUES (?,?,?,?,?,?,?,?)",
                (uid, usuario, f"Persona {usuario}", f"{usuario}@ejemplo.test", rol, 1 if activo else 0, ahora, ahora),
            )
            return uid

    def csrf(self) -> str:
        html = self.cli.get("/entrar").get_data(as_text=True)
        return re.search(r'name="csrf-token" content="([^"]+)"', html).group(1)

    def post(self, ruta, cuerpo, token=None):
        return self.cli.post(ruta, json=cuerpo, headers={"X-CSRF-Token": token or self.csrf()})

    def pedir_codigo(self, usuario="jefe.prueba", token=None):
        return self.post("/api/v1/codigos-acceso", {"usuario": usuario}, token)

    def ultimo_codigo(self) -> str:
        return self.correo.enviados[-1].codigo

    def entrar(self, usuario="jefe.prueba"):
        token = self.csrf()
        self.pedir_codigo(usuario, token)
        return self.post("/api/v1/sesiones", {"usuario": usuario, "codigo": self.ultimo_codigo()}, token)

    def bitacora(self) -> list[dict]:
        with self.app.app_context():
            return [dict(r) for r in db.obtener().execute("SELECT * FROM bitacora ORDER BY id")]
