# shared/

Contratos y datos comunes a AppTecnicos y AppAdmins (ADR-0012).

| Ruta | Contenido |
|---|---|
| `prompts/generar-plantilla-desde-capturas.md` | Prompt con el que el ingeniero genera con IA el plan del cliente en JSON, a partir de capturas de la consola y los manuales de mejores prácticas (ADR-0029). La app lo incluye al construirse y lo entrega ya llenado en el menú **Nuevo assessment** (ADR-0037) |
| `skills/exportar-planm-appadmins/SKILL.md` | Skill para el agente de IA que genera los tableros HTML de assessment: agrega el botón **Exportar plan para AppAdmins**, que descarga el `PlanM-*.json` que lee AppAdmins. Trae el motor (probado con el validador de AppAdmins) y un ejemplo de adaptador |
| `esquemas/plantilla-plan.schema.json` | Formato del JSON que carga AppTecnicos: la "plantilla del cliente" (ADR-0024, ADR-0026, ADR-0029) |
| `esquemas/plan-publicado.schema.json` | Formato del archivo que guarda AppTecnicos en SharePoint y lee AppAdmins (ADR-0014) |
| `plantillas/` | `SES.json` y `ESC.json`: **ejemplos del formato y datos de prueba**, sin datos de clientes. No se distribuyen (ADR-0029) |
| `herramientas/validar_plantillas.py` | Valida plantillas: esquema, ids y códigos únicos; en `plantillas/`, que no tengan datos de clientes ni valores "Actual" |
| `herramientas/marcadores.py` | Lee la lista local de términos de clientes (`marcadores-clientes.local.txt`, fuera de git; formato en `marcadores-clientes.example.txt`) (ADR-0028) |
| `herramientas/plantilla_cliente.py` | Agrega valores "Actual" a una plantilla existente. Ya no es parte del flujo (ADR-0029); lo usan las pruebas |

## Plantilla del cliente (ADR-0029)
El ingeniero genera con IA el plan completo del cliente: grupos, planes, recomendaciones y el valor **Actual** de cada plan, es decir, cómo está hoy la consola del cliente. No hay plantillas base por solución.

1. En la app, menú **Nuevo assessment**: el ingeniero escribe solución, cliente y los manuales de mejores prácticas, y descarga el [prompt](prompts/generar-plantilla-desde-capturas.md) ya llenado.
2. Entrega a la IA el prompt, las capturas y los manuales en PDF. Devuelve `<SOLUCIÓN>-<Cliente>.json` y un informe.
3. El ingeniero carga el JSON en AppAssessmentsIngenieros, donde Actual se ve en rojo. Puede actualizarlo y el archivo guardado conserva el valor original en `curPlantilla` (ADR-0027).

El JSON tiene datos del cliente: se guarda **fuera del repositorio**, en la carpeta del cliente.

Para revisar un JSON del cliente fuera de la app:
```bash
pip install -r shared/requirements-dev.txt
python shared/herramientas/validar_plantillas.py --cliente SES-<Cliente>.json
```

## Validar los ejemplos
```bash
python shared/herramientas/validar_plantillas.py
```

Reglas:
- El repositorio es público (ADR-0028). Crea `shared/marcadores-clientes.local.txt` a partir de `marcadores-clientes.example.txt` con los nombres de los clientes; así el validador, el build y las pruebas los bloquean.
- Los archivos de `plantillas/` **nunca** llevan datos de clientes ni valores Actual.
