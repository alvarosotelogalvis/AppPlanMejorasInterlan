"""Microsoft Graph sin red: cliente HTTP y msal falsos (ADR-0010, ADR-0015)."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from base import PruebaApp

from appadmins import config, create_app, credenciales_windows, graph
from appadmins.correo import MensajeCodigo

RAIZ = Path(__file__).resolve().parents[2]
GENERADOR = RAIZ / "AppTecnicos" / "pruebas" / "contrato" / "generar_muestras.js"


class Resp:
    def __init__(self, status=200, cuerpo=None, contenido=b"", cabeceras=None):
        self.status_code, self._cuerpo, self.content = status, cuerpo, contenido
        self.headers = {"request-id": "rid-1", **(cabeceras or {})}

    def json(self):
        return self._cuerpo


class SesionFalsa:
    def __init__(self, respuestas):
        self.respuestas = list(respuestas)  # lista de Resp o funciones (metodo, url, kw) -> Resp
        self.llamadas = []

    def request(self, metodo, url, headers=None, timeout=None, **kw):
        self.llamadas.append({"metodo": metodo, "url": url, "headers": headers, "timeout": timeout, **kw})
        r = self.respuestas.pop(0)
        return r(metodo, url, kw) if callable(r) else r


class MsalFalso:
    def __init__(self, ok=True):
        self.ok, self.pedidos = ok, 0

    def acquire_token_for_client(self, scopes):
        self.pedidos += 1
        return {"access_token": "tok"} if self.ok else {"error": "invalid_client", "error_description": "mal"}


def cliente(respuestas, ok=True):
    pausas = []
    c = graph.ClienteGraph(graph.ConfigGraph("t", "c", secreto="s"), sesion=SesionFalsa(respuestas),
                           app_msal=MsalFalso(ok), dormir=pausas.append)
    return c, pausas


class Cliente(unittest.TestCase):
    def test_reintenta_429_y_5xx_respetando_retry_after(self):
        c, pausas = cliente([Resp(429, cabeceras={"Retry-After": "2"}), Resp(503), Resp(200, {"ok": 1})])
        self.assertEqual(c.pedir("GET", "/me").json(), {"ok": 1})
        self.assertEqual(pausas, [2.0, 2.0])
        self.assertEqual(c.sesion.llamadas[0]["timeout"], 10)
        self.assertEqual(c.sesion.llamadas[0]["headers"]["Authorization"], "Bearer tok")

    def test_maximo_3_intentos(self):
        c, _ = cliente([Resp(500), Resp(500), Resp(500)])
        with self.assertRaises(graph.GraphError) as e:
            c.pedir("GET", "/me")
        self.assertEqual(e.exception.status, 500)

    def test_no_reintenta_errores_4xx(self):
        c, pausas = cliente([Resp(403)])
        with self.assertRaises(graph.GraphError):
            c.pedir("GET", "/me")
        self.assertEqual(pausas, [])

    def test_error_de_token(self):
        c, _ = cliente([], ok=False)
        with self.assertRaises(graph.GraphError):
            c.pedir("GET", "/me")

    def test_configuracion_incompleta(self):
        with self.assertRaises(ValueError):
            graph.ConfigGraph.desde({"GRAPH_TENANT_ID": "t"})
        self.assertEqual(graph.ConfigGraph.desde({"GRAPH_TENANT_ID": "t", "GRAPH_CLIENT_ID": "c",
                                                  "GRAPH_CERT_RUTA": "x.pem", "GRAPH_CERT_HUELLA": "AB"}).cert_huella, "AB")


class SecretoEnWindows(unittest.TestCase):
    """El secreto de la aplicación se lee del Administrador de credenciales de Windows (ADR-0032)."""

    def test_config_usa_la_credencial(self):
        leidas = []
        c = graph.ConfigGraph.desde({"GRAPH_TENANT_ID": "t", "GRAPH_CLIENT_ID": "c", "GRAPH_CLIENT_SECRET": "de-entorno",
                                     "GRAPH_SECRETO_WINCRED": "AppAdmins/Graph"},
                                    leer_credencial=lambda d: leidas.append(d) or "de-windows")
        self.assertEqual(c.secreto, "de-windows")
        self.assertEqual(leidas, ["AppAdmins/Graph"])

    @unittest.skipUnless(credenciales_windows.disponible(), "Solo en Windows")
    def test_guardar_leer_y_borrar_en_windows(self):
        destino = "AppAdmins/Prueba-" + __import__("secrets").token_hex(4)
        self.addCleanup(credenciales_windows.borrar, destino)
        credenciales_windows.guardar(destino, "prueba", "s3cr3to~con.signos_ñ")
        self.assertEqual(credenciales_windows.leer(destino), "s3cr3to~con.signos_ñ")
        credenciales_windows.borrar(destino)
        with self.assertRaises(credenciales_windows.SecretoNoDisponible):
            credenciales_windows.leer(destino)

    @unittest.skipUnless(credenciales_windows.disponible(), "Solo en Windows")
    def test_sin_la_credencial_la_app_no_arranca(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        with self.assertRaises(config.ConfigError) as e:
            create_app({"ENTORNO": "pruebas", "SECRET_KEY": "s" * 32, "CORREO": "graph", "BASE_DATOS": str(Path(tmp.name) / "x.db"),
                        "GRAPH_TENANT_ID": "t", "GRAPH_CLIENT_ID": "c", "GRAPH_SECRETO_WINCRED": "AppAdmins/NoExiste-xyz"})
        self.assertIn("guardar-secreto-graph", str(e.exception))


class Correo(unittest.TestCase):
    def test_envia_desde_el_remitente_sin_guardar_en_enviados(self):
        c, _ = cliente([Resp(202)])
        graph.GraphSender(c, "no-reply@ejemplo.test").enviar_codigo(
            MensajeCodigo("ana@ejemplo.test", "Ana", "ABC234", "2026-12-07 10:00", "10.0.0.1", 5))
        ll = c.sesion.llamadas[0]
        self.assertEqual(ll["url"], "https://graph.microsoft.com/v1.0/users/no-reply%40ejemplo.test/sendMail")
        self.assertFalse(ll["json"]["saveToSentItems"])
        self.assertEqual(ll["json"]["message"]["toRecipients"][0]["emailAddress"]["address"], "ana@ejemplo.test")
        self.assertIn("ABC234", ll["json"]["message"]["body"]["content"])

    def test_el_log_no_contiene_el_codigo(self):
        c, _ = cliente([Resp(202)])
        with self.assertLogs("appadmins.graph", level="INFO") as logs:
            graph.GraphSender(c, "no-reply@ejemplo.test").enviar_codigo(
                MensajeCodigo("ana@ejemplo.test", "Ana", "ABC234", "f", "ip", 5))
        self.assertFalse(any("ABC234" in x for x in logs.output))


class LoginConGraph(PruebaApp):
    def test_si_falla_el_envio_la_respuesta_no_cambia(self):
        class Falla:
            def enviar_codigo(self, m):
                raise graph.GraphError("Graph respondió 503", 503)
        self.app.extensions["appadmins.correo"] = Falla()
        self.crear_usuario()
        r = self.pedir_codigo()
        self.assertEqual(r.status_code, 202)
        self.assertIn("codigo.error_envio", [b["accion"] for b in self.bitacora()])


@unittest.skipIf(shutil.which("node") is None, "Node.js no está instalado")
class SharePoint(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        r = subprocess.run(["node", str(GENERADOR), cls.tmp.name], capture_output=True, text=True, encoding="utf-8")
        assert r.returncode == 0, r.stderr
        cls.archivos = {p.name: p.read_bytes() for p in Path(cls.tmp.name).glob("*.json")}

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def servidor(self):
        """Respuestas de Graph: dos páginas de la carpeta y descarga de cada archivo."""
        nombres = sorted(self.archivos)
        pagina1 = {"value": [{"id": "1", "name": nombres[0], "size": 100, "eTag": "e1", "file": {}},
                             {"id": "x", "name": ".planm-carpeta.json", "size": 2, "eTag": "e", "file": {}},
                             {"id": "d", "name": "Archivo", "eTag": "e", "folder": {}}],
                   "@odata.nextLink": "https://graph.microsoft.com/v1.0/siguiente"}
        pagina2 = {"value": [{"id": "2", "name": nombres[1], "size": 100, "eTag": "e2", "file": {}}]}
        descargas = []

        def responder(metodo, url, kw):
            if "/children" in url:
                return Resp(200, pagina1)
            if url.endswith("/siguiente"):
                return Resp(200, pagina2)
            item = url.split("/items/")[1].split("/")[0]
            descargas.append(item)
            return Resp(200, contenido=self.archivos[nombres[int(item) - 1]])
        return responder, descargas

    def test_lista_valida_y_guarda_en_cache_por_etag(self):
        responder, descargas = self.servidor()
        c, _ = cliente([responder] * 20)
        f = graph.FuenteGraph(c, "sitio,1,2", "unidad", "Planes Mejora")
        planes = f.listar()
        self.assertEqual(sorted(p.solucion for p in planes), ["ESC", "SES"])
        self.assertTrue(all(p.valido for p in planes))
        self.assertIn("/root:/Planes%20Mejora:/children", c.sesion.llamadas[0]["url"])
        f.listar()
        self.assertEqual(sorted(descargas), ["1", "2"])  # la segunda vez no descarga

    def test_la_app_usa_sharepoint_con_fuente_graph(self):
        responder, _ = self.servidor()
        c, _ = cliente([responder] * 20)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        app = create_app({
            "ENTORNO": "pruebas", "SECRET_KEY": "s" * 32, "CODIGO_KEY": "c" * 32, "BASE_DATOS": str(Path(tmp.name) / "t.db"),
            "CORREO": "memoria", "FUENTE": "graph", "GRAPH_CLIENTE": c, "SP_SITIO_ID": "sitio", "SP_UNIDAD_ID": "unidad",
            "SP_CARPETA": "Planes",
        })
        self.assertIsInstance(app.extensions["appadmins.fuente"], graph.FuenteGraph)
        with app.app_context():
            from appadmins import planm
            from appadmins import db
            d = planm.clientes_nuevos(db.obtener())
        self.assertEqual(len(d["clientesNuevos"]), 1)

    def test_graph_sin_configurar_no_arranca(self):
        with self.assertRaises(config.ConfigError):
            create_app({"ENTORNO": "pruebas", "SECRET_KEY": "s" * 32, "CORREO": "memoria", "FUENTE": "graph",
                        "BASE_DATOS": str(Path(self.tmp.name) / "x.db")})


if __name__ == "__main__":
    unittest.main()
