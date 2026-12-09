"""Comandos de administración: `flask --app appadmins <comando>`."""
from __future__ import annotations

import json
from pathlib import Path

import click
from flask import Flask

from . import bitacora, db, importar



def instalar(app: Flask) -> None:
    @app.cli.command("init-db")
    def init_db():
        """Crea o actualiza las tablas, roles y permisos."""
        db.inicializar(db.obtener())
        click.echo(f"Base de datos lista: {app.config['BASE_DATOS']}")

    @app.cli.command("crear-usuario")
    @click.option("--usuario", required=True, help="Correo corporativo de la persona: es su usuario y ahí llega el código.")
    @click.option("--nombre", required=True)
    @click.option("--rol", required=True, type=click.Choice(sorted(db.ROLES)))
    def crear_usuario(usuario: str, nombre: str, rol: str):
        """Registra un usuario. Para el primer Administrador; después se gestionan desde la app."""
        try:
            usuario = db.usuario_corporativo(usuario, app.config["DOMINIOS_USUARIO"])
        except db.UsuarioInvalido as e:
            raise click.BadParameter(str(e), param_hint="--usuario") from e
        con = db.obtener()
        db.inicializar(con)
        if con.execute("SELECT 1 FROM usuario WHERE usuario = ?", (usuario,)).fetchone():
            raise click.ClickException(f"El usuario '{usuario}' ya existe.")
        ahora = db.iso(db.ahora())
        uid = db.nuevo_id()
        con.execute(
            "INSERT INTO usuario (id, usuario, nombre, correo, rol, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (uid, usuario, nombre.strip(), usuario, rol, ahora, ahora),
        )
        bitacora.registrar("usuario.creado", ref=usuario, detalle={"rol": rol, "origen": "cli"},
                           usuario={"id": None, "usuario": "cli"})
        click.echo(f"Usuario '{usuario}' creado con rol {db.ROLES[rol]}.")

    @app.cli.command("guardar-secreto-graph")
    @click.option("--destino", default="AppAdmins/Graph", show_default=True,
                  help="Nombre de la credencial en el Administrador de credenciales de Windows.")
    def guardar_secreto_graph(destino: str):
        """Guarda el secreto de la aplicación de Entra en el Administrador de credenciales de Windows (ADR-0032).

        Ejecútalo con la misma cuenta de Windows que ejecuta el servicio de AppAdmins. El secreto se escribe
        oculto: no queda en el historial de la consola (a diferencia de `cmdkey /pass:`).
        """
        from . import credenciales_windows as cw
        if not cw.disponible():
            raise click.ClickException("El Administrador de credenciales solo existe en Windows.")
        secreto = click.prompt("Secreto de la aplicación (no se muestra)", hide_input=True, confirmation_prompt=True)
        cw.guardar(destino, app.config.get("GRAPH_CLIENT_ID") or "AppAdmins", secreto.strip())
        click.echo(f"Secreto guardado en la credencial «{destino}». Configura APPADMINS_GRAPH_SECRETO_WINCRED={destino}.")

    @app.cli.command("cargar-demo")
    def cargar_demo():
        """Crea el cliente ficticio «Cliente Demo» con SES y ESC (plantillas de ejemplo) y su equipo ficticio."""
        con = db.obtener()
        db.inicializar(con)
        ahora = db.iso(db.ahora())
        equipo = [("andres.admin", "Andrés Administrador", "administrador"), ("carla.csm", "Carla CSM", "csm"),
                  ("diana.csm", "Diana CSM", "csm")]
        for u, n, r in equipo:
            con.execute(
                "INSERT OR IGNORE INTO usuario (id, usuario, nombre, correo, rol, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (db.nuevo_id(), u, n, f"{u}@ejemplo.test", r, ahora, ahora),
            )
        if con.execute("SELECT 1 FROM cliente WHERE id = 'demo'").fetchone():
            raise click.ClickException("El cliente 'demo' ya existe.")
        con.execute("INSERT INTO cliente (id, nombre, corto, creado) VALUES ('demo', 'Cliente Demo', 'DEMO', ?)", (ahora,))
        con.execute("INSERT OR IGNORE INTO cliente_csm (cliente_id, usuario_id) SELECT 'demo', id FROM usuario WHERE usuario = 'carla.csm'")
        admin = "Andrés Administrador"
        asignacion = {"SES": (admin, "#0000FF"), "ESC": (admin, "#E4032E")}
        carpeta = Path(__file__).resolve().parents[2] / "shared" / "plantillas"
        total = 0
        for codigo, (analista, color) in asignacion.items():
            src = json.loads((carpeta / f"{codigo}.json").read_text(encoding="utf-8"))
            p = importar.plataforma(codigo, src["solucion"]["nombre"], analista, admin, admin, color)
            importar.guardar_doc(con, "demo", "platforms", p["id"], p, p["id"], "cli")
            grupos = {gr["id"]: gr for gr in src["grupos"]}
            for s in src["planes"]:
                q = importar.plan(p["id"], s, grupos, analista)
                importar.guardar_doc(con, "demo", "plans", q["key"].replace(":", "~"), q, p["id"], "cli")
                total += 1
        con.execute("UPDATE cliente SET rev = rev + 1 WHERE id = 'demo'")
        bitacora.registrar("cliente.demo_creado", ref="demo", detalle={"planes": total}, usuario={"id": None, "usuario": "cli"})
        click.echo(f"Cliente Demo creado: 2 plataformas y {total} planes. Equipo ficticio (Carla CSM ve el demo; Diana CSM, ninguno): "
                   + ", ".join(f"{u} ({db.ROLES[r]})" for u, _n, r in equipo))
