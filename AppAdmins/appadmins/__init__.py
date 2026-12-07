"""AppAdmins: control de planes de mejora para Jefe, CSM, analistas, administradores y auditores (ADR-0031)."""
from __future__ import annotations

import logging
import os
from pathlib import Path

from flask import Flask
from werkzeug.middleware.proxy_fix import ProxyFix

from . import auth, carpeta, cli, config, control, correo, db, planm, seguridad, web

__version__ = (Path(__file__).resolve().parents[1] / "VERSION").read_text(encoding="utf-8").strip()


def create_app(extra: dict | None = None) -> Flask:
    app = Flask(__name__, instance_relative_config=True)
    app.config.update(config.cargar(app.instance_path, extra))
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    # Detrás del reverse proxy con TLS (ADR-0002): confía en un salto de X-Forwarded-*.
    if os.environ.get("APPADMINS_DETRAS_DE_PROXY") == "1":
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

    app.extensions["appadmins.correo"] = app.config.get("CORREO_SENDER") or correo.crear(app.config["CORREO"])
    app.extensions["appadmins.fuente"] = carpeta.FuenteCarpeta(app.config["CARPETA_PLANES"])
    app.teardown_appcontext(db.cerrar)
    seguridad.instalar(app)
    app.register_blueprint(auth.bp)
    app.register_blueprint(control.bp)
    app.register_blueprint(planm.bp)
    app.register_blueprint(web.bp)
    cli.instalar(app)

    with app.app_context():
        db.inicializar(db.obtener())

    @app.context_processor
    def _version():
        return {"version": __version__}

    return app
