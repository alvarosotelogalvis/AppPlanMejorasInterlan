# AppTecnicos · AppAssessmentsIngenieros

App local (un solo archivo HTML, sin servidor ni login) con la que el ingeniero carga el plan del cliente que generó con IA (ADR-0029), genera la vista de solo lectura para el cliente, registra las decisiones y guarda el plan en la carpeta de SharePoint sincronizada con OneDrive.

Decisiones: [ADR-0011](../docs/adr/0011-dos-aplicaciones-tecnicos-y-admins.md), [0015](../docs/adr/0015-sincronizacion-con-sharepoint.md), [0017](../docs/adr/0017-nombre-archivo-con-anio-de-4-digitos.md), [0018](../docs/adr/0018-apptecnicos-flujo-de-plan-de-mejora.md), [0019](../docs/adr/0019-apptecnicos-construccion-y-distribucion.md), [0021](../docs/adr/0021-nombre-html-apptecnicos-con-version.md), [0023](../docs/adr/0023-columnas-estandar-del-plan-con-observaciones.md), [0024](../docs/adr/0024-plantillas-de-planes-por-solucion.md), [0027](../docs/adr/0027-el-tecnico-puede-actualizar-el-valor-actual.md), [0029](../docs/adr/0029-plan-del-cliente-generado-con-ia-sin-plantillas-base.md), [0030](../docs/adr/0030-vista-para-el-cliente-y-guardar-plan.md), [0036](../docs/adr/0036-apptecnicos-se-llama-appassessmentsingenieros.md), [0037](../docs/adr/0037-asistente-nuevo-assessment.md).

## Estructura
| Ruta | Contenido |
|---|---|
| `VERSION` | Versión SemVer: nombre del archivo, texto en la interfaz y `generadoPor.version` |
| `build.py` | Construye `dist/AppAssessmentsIngenieros_v<VERSION>.html` (solo biblioteca estándar); incrusta el prompt de `shared/prompts/` para el asistente |
| `src/index.html` | Estructura de la página (la misma de la vista de referencia) |
| `src/estilos/vista.css` | CSS de la vista de referencia, **sin cambios** |
| `src/estilos/apptec.css` | Ajustes propios de la app (columna Observaciones, campos del técnico, pantallas nuevas) |
| `src/js/nucleo.js` | Lógica sin interfaz: plantilla → plan, decisiones, archivo publicado, firma |
| `src/js/guia.js` | Asistente "Nuevo assessment" sin interfaz: valida los datos y arma el prompt para la IA (ADR-0037) |
| `src/js/almacen.js` | Guardado en el navegador y carpeta recordada (IndexedDB) |
| `src/js/publicar.js` | Guardar el plan en la carpeta (File System Access API) y descargas |
| `src/js/ui.js` | Interfaz y vista para el cliente (ADR-0030) |
| `src/fuentes/`, `src/img/` | Tipografías (OFL) y logos de Interlan que se incrustan en el HTML |
| `pruebas/` | Unitarias (Node), construcción, contrato y E2E (Python) |
| `GUIA-TECNICO.md` | Guía para los técnicos que se envía con cada versión |

El prompt para generar el plan con IA (incluido en la app desde la v1.1.0), los esquemas JSON y los ejemplos están en [`shared/`](../shared/README.md).

## Construir
```bash
python AppTecnicos/build.py
```
El script falla si queda un marcador sin reemplazar, si hay recursos externos (CDN, fuentes de Google) o si aparece un dato de cliente conocido.

## Probar
```bash
python -m venv .venv && .venv/Scripts/pip install -r AppTecnicos/requirements-dev.txt
node --test AppTecnicos/pruebas/unitarias/
.venv/Scripts/python -X utf8 -m unittest discover -s AppTecnicos/pruebas -p "test_*.py"
```
- Las pruebas E2E usan el Chrome instalado (`NAVEGADOR=msedge` para Edge). En este equipo, Edge se cierra al iniciarse en modo automatizado, probablemente por una política corporativa, por eso Chrome es el predeterminado.
- **El selector nativo de carpetas no se puede automatizar.** Antes de cada versión, haz esta prueba manual en Edge y en Chrome:
  1. Guardar plan, elegir la carpeta sincronizada y confirmar que se crea `PlanM-…-ddmmaaaa.json`.
  2. Guardar de nuevo el mismo día y confirmar que se crea `_2`.
  3. Cerrar y reabrir el navegador y guardar: recuerda la carpeta, y si pide permiso basta con un clic.
  4. En una carpeta sin `.planm-carpeta.json`, la app pide confirmar.
  5. El archivo pasa de 🔄 a ✅ en el Explorador y aparece en SharePoint web.

## Publicar una versión nueva
1. Rama `release/tecnicos-vX.Y.Z`. Actualiza `VERSION` y `CHANGELOG.md`.
2. Pasa las pruebas automáticas y la prueba manual.
3. `python AppTecnicos/build.py`, integra a `main` y crea el tag `tecnicos-vX.Y.Z`.
4. Envía `dist/AppAssessmentsIngenieros_vX.Y.Z.html` con la nota del CHANGELOG. Indica a los técnicos que borren la versión anterior (ADR-0021).
5. Envía también `GUIA-TECNICO.md`. El prompt para la IA va dentro de la app (menú **Nuevo assessment**, ADR-0037): si cambia el prompt, hay que publicar una versión nueva de la app.
