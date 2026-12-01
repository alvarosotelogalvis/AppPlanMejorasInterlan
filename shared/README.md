# shared/

Contratos y datos comunes a AppTecnicos y AppAdmins (ADR-0012).

| Ruta | Contenido |
|---|---|
| `esquemas/plantilla-plan.schema.json` | Formato de las plantillas de planes (ADR-0024, ADR-0026) |
| `esquemas/plan-publicado.schema.json` | Formato del archivo que publica AppTecnicos y lee AppAdmins (ADR-0014) |
| `plantillas/` | Plantillas **base** por solución (`SES.json`, `ESC.json`), sin datos de clientes, y su documento de revisión |
| `herramientas/validar_plantillas.py` | Valida plantillas: esquema, ids y códigos únicos; en las base, que no tengan datos de clientes ni valores "Actual" |
| `herramientas/marcadores.py` | Lee la lista local de términos de clientes (`marcadores-clientes.local.txt`, fuera de git; formato en `marcadores-clientes.example.txt`) (ADR-0028) |
| `herramientas/plantilla_cliente.py` | Arma la plantilla de un cliente: la base de la solución más el valor "Actual" de cada plan |
| `prompts/generar-plantilla-desde-capturas.md` | Prompt para que un agente de IA genere la plantilla del cliente a partir de capturas de la consola |

## Plantilla base y plantilla del cliente (ADR-0026)
- **Plantilla base** (`plantillas/SES.json`…): los planes de la solución, sin datos de clientes. Está en el repositorio.
- **Plantilla del cliente**: la base más el valor **Actual** de cada plan, es decir, cómo está hoy la consola del cliente. El técnico la carga en AppPlanesDeMejora, donde Actual se ve en rojo. El técnico puede actualizarlo y el archivo publicado conserva el valor de la plantilla en `curPlantilla` (ADR-0027).
  - Contiene datos del cliente: se guarda **fuera del repositorio**, en la carpeta del cliente o en SharePoint.

### Armar la plantilla de un cliente
**Con IA, desde capturas de la consola**: entrega al agente las capturas, la plantilla base y [`prompts/generar-plantilla-desde-capturas.md`](prompts/generar-plantilla-desde-capturas.md). El agente devuelve la plantilla del cliente lista para cargar en la app.

**A mano, con Python:**
1. Crea un JSON con el valor actual de cada plan, por código o por id:
   ```json
   { "PM-04": "Client password: sin contraseña · detener servicio: Off", "COB-01": "86,7 % de las estaciones en 14.3 RU10" }
   ```
2. Arma y valida la plantilla:
   ```bash
   python shared/herramientas/plantilla_cliente.py shared/plantillas/SES.json valores.json SES-<Cliente>.json
   python shared/herramientas/validar_plantillas.py --cliente SES-<Cliente>.json
   ```
   Los planes sin valor muestran "Sin dato en la plantilla".

## Validar las plantillas base
```bash
pip install -r shared/requirements-dev.txt
python shared/herramientas/validar_plantillas.py
```

Reglas:
- El repositorio es público (ADR-0028). Crea `shared/marcadores-clientes.local.txt` a partir de `marcadores-clientes.example.txt` con los nombres de los clientes; así el validador, el build y las pruebas los bloquean.
- Las plantillas base **nunca** llevan datos de clientes ni valores Actual.
- Cada cambio sube `versionPlantilla` (SemVer).
