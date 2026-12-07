# ADR-0029 — El ingeniero genera con IA el plan completo del cliente, sin plantillas base

- **Estado**: Aceptado
- **Fecha**: 2026-12-02
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0024](0024-plantillas-de-planes-por-solucion.md) y [ADR-0026](0026-actual-viene-en-la-plantilla-del-cliente.md), solo en el origen de los planes: ya no hay una plantilla base por solución que se complete con los valores Actual.
- **Relacionado con**: ADR-0027, ADR-0028, ADR-0030
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 · `01-Comun-Transversal.md` §15 (contratos)

## Contexto
Antes de la app, el equipo tomaba capturas de la consola y le pedía a una IA un HTML con la vista del plan de mejora. Con ADR-0024 y ADR-0026 los planes salían de una plantilla base por solución (SES, ESC), revisada por el equipo, y se completaban con el valor Actual del cliente.

El equipo trabaja de otra forma: cada ingeniero arma el plan con IA a partir de las capturas **y de los manuales de mejores prácticas de la solución**, que cambian por solución y por versión. Mantener plantillas base duplicaría ese trabajo.

## Decisión
- **No hay plantillas base por solución.** El ingeniero genera con IA el plan completo del cliente: grupos, planes, recomendaciones y el valor Actual.
- **Prompt**: `shared/prompts/generar-plantilla-desde-capturas.md`. El ingeniero llena al inicio la solución, el cliente y **los manuales que la IA debe consultar** (nombre, versión y URL o PDF adjunto), y lo entrega a la IA con las capturas.
  - La IA solo genera el JSON y un informe (planes sin dato, dudas, manuales que no pudo abrir). No genera HTML.
  - `cur` sale solo de las capturas; `rec` y `s1` salen de los manuales, y `s1` cita el manual.
  - Grupos y prefijos recomendados (PM, COB, HIG, TEC, GOB, API, INT) para que los planes de todos los clientes se vean iguales.
- **Formato**: el mismo `plantilla-plan.schema.json` (sin cambios). La app sigue llamando "plantilla del cliente" a ese JSON.
- **`shared/plantillas/SES.json` y `ESC.json`** quedan como ejemplos del formato y datos de prueba. No se distribuyen a los ingenieros.
- **El JSON del cliente tiene datos del cliente**: se guarda en la carpeta del cliente, nunca en el repositorio (ADR-0028).

## Alternativas consideradas
- **Mantener plantillas base y que la IA solo llene Actual (ADR-0026)**: planes iguales entre clientes, pero obliga a mantener una plantilla por solución y versión, y no usa los manuales que el equipo ya tiene.
- **Que la IA siga generando el HTML**: cada vista sale distinta, no se puede guardar en SharePoint ni leer desde AppAdmins.

## Consecuencias
- **Positivas**:
  - El ingeniero trabaja con los manuales vigentes de cada solución, sin esperar una plantilla.
  - Cualquier solución se puede trabajar desde el primer cliente.
- **Negativas / costos**:
  - Los planes y códigos de una misma solución pueden variar entre clientes. Se mitiga con los grupos y prefijos fijos del prompt.
  - La calidad depende de la IA y de los manuales. Se mitiga con el informe de dudas y la revisión del ingeniero antes de mostrarlo al cliente.
  - El campo `plantilla` del archivo guardado (código y versión) ya no identifica un catálogo común.
- **Plan de migración**: ninguno. Los planes guardados con las plantillas base siguen siendo válidos.

## Cumplimiento / verificación
- El ejemplo JSON del prompt cumple `plantilla-plan.schema.json`.
- La app valida el JSON al cargarlo y muestra los errores (pruebas E2E existentes).
