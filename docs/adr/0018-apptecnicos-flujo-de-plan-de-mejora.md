# ADR-0018 — AppTecnicos: un plan de mejora por cliente y solución a la vez

- **Estado**: Aceptado; el pendiente sobre los perfiles de un cliente nuevo lo resolvió [ADR-0022](0022-vista-ses-generica-y-capturador.md), luego reemplazado por [ADR-0024](0024-plantillas-de-planes-por-solucion.md); la solución ya no se escribe, viene de la plantilla ([ADR-0024](0024-plantillas-de-planes-por-solucion.md))
- **Fecha**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo)
- **Relacionado con**: ADR-0011, ADR-0014, ADR-0015, ADR-0017
- **Origen en la guía**: `02-App-Web.md` §2, §3.4 · `04-App-Escritorio.md` §4

## Contexto
La vista SES guarda todo su estado en una sola clave del navegador (`acme-ses-policies-v1`) y trae precargados los perfiles de política de ACME. Hay que definir cómo el técnico inicia un plan para un cliente y qué datos de identificación lleva.

## Opciones consideradas
1. **Un plan a la vez, con datos ingresados por el técnico** — Pros: simple; refleja cómo trabaja el técnico. Contras: para pasar a otro cliente hay que cerrar el plan actual.
2. **Selector de clientes con datos separados por cliente** — Contras: más complejo; no requerido.
3. **Catálogo de clientes/soluciones/técnicos en SharePoint** — Contras: mantenimiento adicional; no elegido.

## Decisión
- **Crear plan de mejora**: al iniciar, AppTecnicos pide **nombre del técnico, cliente y solución** (texto ingresado por el técnico, obligatorios). Hay **un solo plan activo** (un cliente + una solución) a la vez.
- El nombre del técnico se recuerda en el equipo para no reescribirlo.
- Los valores se guardan tal como se escriben en `meta` del archivo (para mostrar) y se **normalizan** para el nombre del archivo: sin tildes ni espacios, solo letras y números, en CamelCase (ej. "José Pérez" → `JosePerez`). La app muestra el nombre del archivo resultante antes de publicar.
- **Iniciar un plan nuevo** cuando hay uno activo: la app exige confirmar y ofrece antes **publicar** o **exportar respaldo**; se guarda además una copia automática en el navegador (últimas 3) antes de reiniciar.
- El plan activo y sus datos se muestran siempre en la barra de AppTecnicos ("Plan activo: ACME · SES · Juan Pérez").
- Se pueden publicar varias versiones del mismo plan (avances); cada una es un archivo nuevo (consecutivo `_2`, `_3`… el mismo día).

## Consecuencias
- **Positivas**: flujo claro; sin riesgo de mezclar datos de dos clientes.
- **Negativas / costos**: al ser texto libre, pueden aparecer variantes del mismo cliente (p. ej. "ACME" y "A.C.M.E") → la normalización reduce el riesgo; AppAdmins agrupa sin distinguir mayúsculas.
- **Pendiente**: cómo se cargan los perfiles de política de un cliente nuevo en la vista SES (hoy solo por importación de JSON).
