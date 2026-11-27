# ADR-0025 — Decisión con 4 estados y "Aplicado en consola" como casilla, igual que la vista SES

- **Estado**: Aceptado
- **Fecha**: 2026-11-27
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0024](0024-plantillas-de-planes-por-solucion.md), solo en dos campos del técnico:
  - **Decisión**: el modelo de la vista ESC con 7 estados.
  - **Aplicado en consola**: la fecha automática al pasar a Implementado.
- **Relacionado con**: ADR-0014, ADR-0023
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 · `01-Comun-Transversal.md` §15 (contratos)

## Contexto
ADR-0024 adoptó para la columna Decisión los 7 estados de la vista ESC. "Aplicado en consola" no se editaba: mostraba la fecha en que la decisión pasaba a Implementado.

Al probar la app, el usuario pidió que la columna "Aplicado en consola" funcione como en la vista de referencia SES:
- aparece la casilla **"Por aplicar" / "Aplicado"**, con la fecha;
- la casilla solo existe cuando la Decisión es **Aprobado**.

Con la casilla, los estados En curso, Implementado y Verificado repiten lo que ella ya indica. Por eso el usuario eligió volver al modelo de 4 estados de la vista SES.

## Decisión
- **Decisión**: Pendiente, Aprobado, Diferido o Rechazado, igual que la vista SES. Se mantienen la fecha automática (`decDate`) y el historial (`decHist`).
- **Aplicado en consola**: casilla que marca el técnico.
  - Solo aparece si la Decisión es Aprobado. En los demás estados la columna muestra "—".
  - Al marcarla se guarda la fecha del día en `doneDate`, y al desmarcarla se borra.
  - Si la Decisión deja de ser Aprobado, la casilla se desmarca y `doneDate` se borra.
- **Archivo publicado** (`shared/esquemas/plan-publicado.schema.json`):
  - `decision` admite solo los 4 estados.
  - `state` vale `aplic` si el plan está aprobado y aplicado; si no, `null`.
  - Si `decision` no es `aprobado`, `doneDate` y `state` deben ser `null`.
  - `resumen.aplicados` cuenta los planes aprobados y aplicados.
- **Resumen de la vista**: Pendiente, Aprobado, Diferido, Rechazado y "Aplicados N/aprobados", igual que la vista SES.
- **Planes guardados con los estados anteriores**: solo existen en las pruebas previas a la v1.0.0, que no se ha publicado. Al abrirlos o retomarlos, En curso, Implementado y Verificado pasan a Aprobado. `doneDate` se conserva cuando ya existía.

## Alternativas consideradas
- **Mantener los 7 estados con la casilla ligada**: marcar la casilla habría pasado la decisión a Implementado. Se descartó porque el usuario quiere el comportamiento exacto de la vista SES.
- **Mantener los 7 estados con la casilla solo en Aprobado**: se descartó porque en Implementado o Verificado la columna quedaría vacía, lo que es contradictorio.

## Consecuencias
- **Positivas**:
  - La tabla se ve y se usa igual que la vista de referencia SES.
  - El técnico registra explícitamente que aplicó el cambio en la consola.
- **Negativas / costos**:
  - Se pierde el seguimiento En curso / Verificado. Si se necesita, irá con el seguimiento de ejecución, que hoy está fuera de alcance según ADR-0024.
  - La columna "Aplicado en consola" es más ancha. Para que la tabla quepa, la casilla se compacta: "Por aplicar" va en dos líneas.
- **Plan de migración**: ver "Planes guardados con los estados anteriores".

## Cumplimiento / verificación
- **Pruebas unitarias**: los 4 estados; la casilla solo con Aprobado; se desmarca al cambiar la decisión; migración de estados anteriores.
- **Pruebas de contrato**: el esquema rechaza `doneDate` sin Aprobado y rechaza los estados ESC.
- **E2E**: casilla "Por aplicar" → "Aplicado" con fecha; persiste al recargar; desaparece al cambiar la decisión.
