# ADR-0027 — El técnico puede actualizar el valor "Actual" de cualquier plan

- **Estado**: Aceptado
- **Fecha**: 2026-11-30
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0026](0026-actual-viene-en-la-plantilla-del-cliente.md), solo en un punto: "Actual" ya no es solo de lectura en los planes de la plantilla.
- **Relacionado con**: ADR-0014, ADR-0024, ADR-0025
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 · `01-Comun-Transversal.md` §15 (contratos)

## Contexto
En ADR-0026 el valor Actual de los planes de la plantilla se mostraba en rojo y el técnico no lo podía editar.

En la práctica, el técnico necesita actualizarlo en algunos casos:
- la plantilla no trae el valor, por ejemplo cuando usa la plantilla base de la solución;
- la política o el estado cambió en la consola desde el assessment.

## Decisión
- **Actual se puede editar en todos los planes**, en modo edición, traiga valor o no la plantilla. Se sigue mostrando en rojo, encima de la recomendación en verde.
- **Se conserva el valor original**:
  - al crear el plan, el valor que trae la plantilla se guarda en el campo `curPlantilla` del plan;
  - si el técnico lo cambia, la app muestra la etiqueta **"Actualizado"** y, en el detalle (+), el valor de la plantilla con el botón **"Volver al valor de la plantilla"**;
  - si la plantilla no traía valor y el técnico lo escribe, también se marca "Actualizado".
- **Archivo publicado** (`plan-publicado.schema.json`): campo opcional `curPlantilla` por plan, con el valor que trajo la plantilla. No existe si la plantilla no traía valor. Si es distinto de `cur`, el técnico lo actualizó. Los archivos publicados antes siguen siendo válidos.
- **Retomar**: conserva `cur` y `curPlantilla`.
- **Sin cambios**:
  - la plantilla del cliente, armada con `plantilla_cliente.py`, sigue fuera del repositorio;
  - la plantilla base sigue sin valores Actual;
  - el técnico escribe siempre el nombre del cliente al crear el plan.

## Alternativas consideradas
- **Mantener Actual solo de lectura (ADR-0026)**: no cubre la plantilla base ni los cambios en la consola.
- **Editable solo si la plantilla no trae valor**: tampoco cubre los cambios en la consola.
- **Editable sin guardar el valor original**: se perdería qué decía el assessment y AppAdmins no podría distinguir los valores cambiados.

## Consecuencias
- **Positivas**:
  - El técnico puede trabajar con la plantilla base o con la del cliente y dejar el estado real.
  - Queda registro de qué valores cambió el técnico frente a la plantilla.
- **Negativas / costos**: el valor Actual publicado puede diferir del assessment. Se compensa con `curPlantilla` y la etiqueta "Actualizado".
- **Plan de migración**: los planes creados antes de este cambio no tienen `curPlantilla`. Si el técnico escribe un Actual, se marca "Actualizado" como si la plantilla no lo trajera.

## Cumplimiento / verificación
- **Pruebas unitarias**: Actual editable en planes de la plantilla, `curPlantilla` conservado, `curModificado` y `restaurarCur`.
- **Contrato** (`test_contrato.py`): `curPlantilla` en el archivo publicado; ausente si la plantilla no traía valor.
- **E2E**:
  - Actual en una caja de texto roja con el valor de la plantilla;
  - etiqueta "Actualizado" al cambiarlo y volver al valor de la plantilla;
  - "Sin dato en la plantilla" cuando falta;
  - el valor llega al archivo publicado y se conserva al retomar.
