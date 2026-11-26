# shared/

Contratos y datos comunes a AppTecnicos y AppAdmins (ADR-0012).

| Ruta | Contenido |
|---|---|
| `esquemas/plantilla-plan.schema.json` | Formato de las plantillas de planes por solución (ADR-0024) |
| `plantillas/` | Plantillas por solución (`SES.json`, `ESC.json`) y su documento de revisión |
| `herramientas/validar_plantillas.py` | Valida las plantillas: esquema, ids/códigos únicos y ausencia de datos de clientes |

## Validar las plantillas
```bash
pip install -r shared/requirements-dev.txt
python shared/herramientas/validar_plantillas.py
```

Reglas: las plantillas **nunca** llevan datos de clientes; cada cambio sube `versionPlantilla` (SemVer).
