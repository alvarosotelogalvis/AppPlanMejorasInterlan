# ADR-0024 — AppTecnicos: el técnico carga una plantilla JSON de planes por solución y la va llenando

- **Estado**: Aceptado (Decisión y "Aplicado en consola" reemplazados por [ADR-0025](0025-decision-y-aplicado-en-consola-como-la-vista-ses.md); "Actual" desde la plantilla del cliente por [ADR-0026](0026-actual-viene-en-la-plantilla-del-cliente.md))
- **Fecha**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo), con el equipo
- **Reemplaza a**:
  - [ADR-0022](0022-vista-ses-generica-y-capturador.md), completo: vista SES genérica y capturador de políticas.
  - [ADR-0011](0011-dos-aplicaciones-tecnicos-y-admins.md), solo el punto "AppTecnicos muestra la vista SES": AppTecnicos pasa a ser un editor de planes común a todas las soluciones.
  - [ADR-0014](0014-contrato-archivo-plan-de-mejora.md), solo en el origen de los planes: ya no se calculan con las funciones de la vista SES ni se guarda `origen.S`.
  - [ADR-0018](0018-apptecnicos-flujo-de-plan-de-mejora.md), solo en que la solución ya no se escribe: viene de la plantilla.
- **Relacionado con**: ADR-0019, ADR-0021, ADR-0023
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 · `01-Comun-Transversal.md` §15 (contratos)

## Contexto
- Las vistas `Documentacion_Politicas_Symantec_SES_ACME V24` (SES, Symantec Endpoint Security) y `Assessment_esc_acme 2` (ESC, Symantec Email Security.cloud) son **ejemplos** de dos soluciones, hechos con datos de ACME.
- El equipo confirmó que el técnico **no hace un diagnóstico ni crea los planes**. Carga el plan de mejora de su solución, que viene en un JSON con las columnas estándar (ADR-0023), y lo va llenando a medida que avanza.

## Decisión
### Plantillas por solución
- Cada solución tiene una **plantilla JSON** con sus planes y las columnas estándar. Los campos del cliente van vacíos.
- Se identifica con `app: "interlan-plan-mejora-plantilla"`, `schemaVersion`, `solucion {codigo, nombre}`, `versionPlantilla` y `planes[]`.
- Las plantillas iniciales de **SES** y **ESC** las genera el agente de IA a partir de los catálogos de las vistas de ejemplo, **sin datos de ACME**. El equipo las revisa y mantiene.
- El formato tiene su JSON Schema versionado en `shared/`.
- El líder técnico entrega la plantilla. El técnico la **selecciona desde cualquier carpeta**: una carpeta de SharePoint sincronizada o una carpeta local donde la guardó.

### Flujo en AppTecnicos
1. **Crear plan**: el técnico escribe su nombre y el cliente, y carga la plantilla. La **solución sale de la plantilla**.
2. **Llenar**: el técnico ve la tabla con las 10 columnas de ADR-0023. Las columnas **que vienen de la plantilla** no se editan en sus planes: ID, Plan de mejora, Recomendada, Prioridad, Impacto, Esfuerzo y Fase. Lo que **llena el técnico** se define a partir de lo que se edita en las vistas de ejemplo:
   - **Actual**: el estado del cliente, en texto.
   - **Decisión**: un solo estado con el **modelo de la vista ESC**: Pendiente, Aprobado, En curso, Implementado, Verificado, Diferido o Rechazado. La fecha del cambio se registra automáticamente (`decDate`) y queda un historial de cambios (`decHist`).
   - **Aplicado en consola**: no se edita. Muestra la fecha en que la decisión pasó a Implementado; se conserva si después pasa a Verificado.
   - **Observaciones**.
3. **Acciones adicionales**:
   - **Marcar "No aplica"**: el plan queda en el archivo con `noAplica: true` y requiere una observación con el motivo.
   - **Agregar un plan propio** con las mismas columnas. Lleva `origen: "propio"` y en él se editan todas las columnas.
   - **Eliminar planes**: el plan no se publica, pero su código queda en `planesEliminados[]` para trazabilidad.
   - **Retomar un plan publicado**: abrir un archivo `PlanM-….json` y seguir llenándolo, por ejemplo desde otro PC. Al publicar se genera un archivo nuevo con consecutivo (ADR-0017, ADR-0018).
4. **Publicar** en la carpeta de SharePoint según ADR-0015 y ADR-0017.

### Archivo publicado (ajuste a ADR-0014)
- Se mantienen `app`, `schemaVersion`, `generadoEn`, `generadoPor`, `meta`, `resumen`, `planes[]` e `integridad`.
- `origen` cambia a `plantilla {codigoSolucion, versionPlantilla, hash}`, en lugar del estado de la vista SES.
- Cada plan agrega `origen` (`plantilla` o `propio`) y `noAplica`, y usa los estados de Decisión de este ADR.
- Se agrega `planesEliminados[]`.
- Sin seguimiento de ejecución por ahora: responsable, fechas programadas y N.º de cambio quedan para una versión posterior.

### Vistas de ejemplo
- Las vistas SES y ESC **no se incluyen** en AppTecnicos. Siguen en `Documentacion/`, fuera de git, como referencia y fuente de los catálogos.
- La interfaz de AppTecnicos usa el mismo estilo visual: colores, tipografía, chips de prioridad, fase, impacto y esfuerzo, y la tabla de la imagen de ADR-0023.

## Consecuencias
- **Positivas**:
  - Una sola app sirve para cualquier solución; agregar una solución nueva es solo agregar una plantilla.
  - No hay datos de clientes en git ni en el HTML.
  - Es mucho más simple de construir y de usar que el diagnóstico.
- **Negativas / costos**:
  - Se pierden los tableros de diagnóstico de las vistas de ejemplo (puntaje, higiene, cobertura).
  - "Actual" depende de lo que escriba el técnico.
  - Los planes de un cliente pueden quedar con versiones de plantilla distintas; el archivo publicado registra `versionPlantilla`.
