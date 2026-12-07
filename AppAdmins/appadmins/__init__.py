"""AppAdmins: control de planes de mejora para Jefe, CSM, analistas, administradores y auditores (ADR-0031)."""
from __future__ import annotations

import logging
import os
from pathlib import Path

from flask import Flask
from werkzeug.middleware.proxy_fix import ProxyFix

from . import auditoria, auth, carpeta, cli, config, control, correo, db, graph, planm, seguridad, usuarios, web

__version__ = (Path(__file__).resolve().parents[1] / "VERSION").read_text(encoding="utf-8").strip()


def _servicios(app: Flask) -> None:
    """Correo y origen de los PlanM: locales en desarrollo, Microsoft Graph en producción (ADR-0010, ADR-0015)."""
    cfg = app.config
    cliente = None
    if "graph" in (cfg["CORREO"], cfg["FUENTE"]) and not cfg.get("GRAPH_CLIENTE"):
        from .credenciales_windows import SecretoNoDisponible
        try:
            cliente = graph.ClienteGraph(graph.ConfigGraph.desde(cfg))
        except (ValueError, SecretoNoDisponible) as e:
            raise config.ConfigError(str(e)) from e
    cliente = cfg.get("GRAPH_CLIENTE") or cliente  # las pruebas inyectan un cliente falso
    if cfg.get("CORREO_SENDER"):
        app.extensions["appadmins.correo"] = cfg["CORREO_SENDER"]
    elif cfg["CORREO"] == "graph":
        app.extensions["appadmins.correo"] = graph.GraphSender(cliente, cfg["CORREO_REMITENTE"])
    else:
        app.extensions["appadmins.correo"] = correo.crear(cfg["CORREO"])
    if cfg["FUENTE"] == "graph":
        if not (cfg["SP_SITIO_ID"] and cfg["SP_UNIDAD_ID"]):
            raise config.ConfigError("Con APPADMINS_FUENTE=graph se requieren APPADMINS_SP_SITIO_ID y APPADMINS_SP_UNIDAD_ID.")
        app.extensions["appadmins.fuente"] = graph.FuenteGraph(cliente, cfg["SP_SITIO_ID"], cfg["SP_UNIDAD_ID"], cfg["SP_CARPETA"])
    else:
        app.extensions["appadmins.fuente"] = carpeta.FuenteCarpeta(cfg["CARPETA_PLANES"])


def create_app(extra: dict | None = None) -> Flask:
    app = Flask(__name__, instance_relative_config=True)
    app.config.update(config.cargar(app.instance_path, extra))
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    # Detrás del reverse proxy con TLS (ADR-0002): confía en un salto de X-Forwarded-*.
    if os.environ.get("APPADMINS_DETRAS_DE_PROXY") == "1":
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

    _servicios(app)
    app.teardown_appcontext(db.cerrar)
    seguridad.instalar(app)
    app.register_blueprint(auth.bp)
    app.register_blueprint(control.bp)
    app.register_blueprint(planm.bp)
    app.register_blueprint(usuarios.bp)
    app.register_blueprint(auditoria.bp)
    app.register_blueprint(web.bp)
    cli.instalar(app)

    with app.app_context():
        db.inicializar(db.obtener())

    @app.context_processor
    def _version():
        return {"version": __version__}

    return app
