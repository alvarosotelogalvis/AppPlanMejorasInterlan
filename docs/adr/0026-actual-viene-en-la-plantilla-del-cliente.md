# ADR-0026 — El valor "Actual" viene en la plantilla del cliente y el técnico no lo edita

- **Estado**: Aceptado (Actual de solo lectura reemplazado por ADR-0027: el técnico puede actualizarlo)
- **Fecha**: 2026-11-27
- **Decisores**: Usuario (Alvaro Sotelo), con el equipo de ingenieros
- **Reemplaza a**: [ADR-0024](0024-plantillas-de-planes-por-solucion.md), solo en dos puntos:
  - "Actual" ya no lo escribe el técnico.
  - Además de la plantilla base de la solución, hay una plantilla por cliente con los valores actuales.
- **Relacionado con**: ADR-0014, ADR-0023, ADR-0025
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 · `01-Comun-Transversal.md` §15 (contratos)

## Contexto
En ADR-0024 la plantilla era por solución y sin datos de clientes, y el técnico escribía en la columna **Actual** cómo estaba la consola del cliente.

El equipo de ingenieros aclaró que el valor Actual **ya viene en la plantilla** del plan de mejora, como en las vistas de referencia: en rojo, el valor actual, y en verde, la recomendación. El técnico no lo llena. En el momento solo registra la decisión del cliente (aprobado, rechazado…) y luego si se aplicó en la consola.

## Decisión
- **Plantilla del cliente**:
  - Es la plantilla base de la solución más el valor Actual de cada plan, en el campo opcional `cur` del esquema `plantilla-plan.schema.json`.
  - Se arma con `shared/herramientas/plantilla_cliente.py`.
  - No trae el nombre del cliente: el técnico lo sigue escribiendo al crear el plan, igual que su nombre (ADR-0018).
- **Plantilla base** (`shared/plantillas/`):
  - Sigue sin datos de clientes y no puede traer `cur`; lo comprueba `validar_plantillas.py`.
  - Las plantillas de cliente **no van al repositorio**: se guardan en la carpeta del cliente o en SharePoint.
- **En AppPlanesDeMejora**, para los planes de la plantilla:
  - Actual se muestra en rojo, solo para leer. Si la plantilla no trae el valor, muestra "Sin dato en la plantilla".
  - Si el valor está mal, se corrige la plantilla, no el plan.
- **Lo que registra el técnico**:
  - en cada plan de la plantilla: Decisión, Aplicado en consola (ADR-0025) y Observaciones;
  - las acciones No aplica (con motivo), agregar planes adicionales, eliminar o restaurar y retomar;
  - en los **planes adicionales** que agrega, sí escribe Actual, porque no vienen de la plantilla.
- **Archivo publicado**: no cambia. `cur` lleva el valor de la plantilla, o el que escribió el técnico en un plan adicional.

## Alternativas consideradas
- **Actual editable por el técnico, con el valor de la plantilla como inicial**: el equipo prefirió que no se edite, para que el plan refleje el assessment.
- **Plantilla con el nombre del cliente**: se descartó por ahora. El técnico escribe el cliente como hasta ahora.

## Consecuencias
- **Positivas**:
  - La tabla muestra lo mismo que las vistas de referencia: rojo el valor actual y verde la recomendación.
  - El técnico solo registra decisiones y avances.
- **Negativas / costos**:
  - Cada cliente necesita su plantilla con los valores actuales, que alguien del equipo debe armar.
  - La plantilla del cliente contiene datos del cliente: hay que guardarla y compartirla como tal, fuera de git.
- **Plan de migración**: los planes de prueba creados antes de este cambio conservan el Actual que se escribió, pero ya no se puede editar.

## Cumplimiento / verificación
- **Pruebas unitarias**: el Actual se copia de la plantilla, no se edita en planes de la plantilla y sí en planes adicionales.
- **Pruebas de plantillas** (`test_plantillas.py`):
  - las plantillas base son válidas y no traen Actual;
  - `plantilla_cliente.py` arma y valida la plantilla de un cliente;
  - una plantilla de cliente no pasa como base.
- **E2E**: Actual en rojo y sin caja de texto; "Sin dato en la plantilla" cuando falta; Actual editable en un plan adicional; el valor llega al archivo publicado y al retomar.
