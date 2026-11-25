# ADR-0006 — Puente de persistencia: reemplazar localStorage por la API sin tocar la apariencia de los tableros

- **Estado**: Obsoleto — los tableros ya no persisten en el servidor (ver [ADR-0011](0011-dos-aplicaciones-tecnicos-y-admins.md) y [ADR-0013](0013-planes-en-sharepoint-y-sqlite-solo-gestion.md))
- **Fecha**: 2026-11-25
- **Fecha de cambio de estado**: 2026-11-25
- **Decisores**: Propuesto por agente de IA; pendiente de aprobación del usuario
- **Relacionado con**: ADR-0005, ADR-0007
- **Origen en la guía**: `02-App-Web.md` §3.5, §3.10 · `03-API-Backend.md` §3–§7

## Contexto
Cada tablero guarda su estado completo como un objeto JSON `S` en `localStorage`:

| Tablero | Clave | Marca de formato |
|---|---|---|
| Assessment ESC | `acme-esc-assessment-v1` | `app:'interlan-assessment-esc-acme'`, `schema:2`, `DATA_REV` |
| Assessment SES | `acme-ses-policies-v1` | `schema:1`, sin `app` |
| Control de Planes | `interlan-planes-mejora-acme-v1` (demo: `-demo-v2`) | export `app:'interlan-seguimiento-planes'`, `version:1` |

Hay que centralizar esos datos, aplicar permisos por usuario y mantener los tableros idénticos (ADR-0005).

## Opciones consideradas
1. **Inyectar un script puente al servir el HTML** — Flask agrega, antes de los scripts del tablero, el estado del servidor y un `bridge.js` que intercepta `localStorage` solo para la clave de datos del tablero. Pros: el HTML original no se edita; cada versión nueva se publica tal cual. Contras: depende de los nombres de clave del tablero.
2. **Editar cada HTML para llamar a la API** — Pros: explícito. Contras: se pierde la paridad exacta con los archivos aprobados; cada versión nueva requiere re-editar.

## Decisión (propuesta)
Opción 1:
- **Carga**: el servidor inyecta el estado guardado del tablero en la página, de modo que la lectura sincrónica `localStorage.getItem(clave)` devuelve los datos del servidor.
- **Guardado**: `setItem(clave, …)` se envía (con debounce) a `PUT /api/v1/tableros/{id}/estado`, con token CSRF y control de concurrencia optimista (`If-Match`/versión; `409` si otro usuario guardó antes).
- **Preferencias de UI** (`-ui`, `-theme`, `-edit`, `-view`) quedan en `localStorage` del navegador, con prefijo por usuario.
- **Validación en servidor**: se valida el `S` recibido con las mismas reglas de importación del tablero (enums, ids conocidos, fechas), se compara con el estado anterior y se verifica el permiso de **cada sección modificada** (p. ej. `decisions` → `plan.decidir`). Si no hay permiso → `403` y no se guarda nada.
- **Solo lectura**: para usuarios sin permiso de edición, el puente oculta los controles de edición/importación/restablecer; el servidor lo hace cumplir igualmente.
- **Exportaciones**: los archivos JSON/CSV/HTML/PDF se siguen generando con las funciones originales del tablero (mismo formato y nombre de archivo); la descarga se registra en auditoría y requiere `datos.exportar`.
- **Esquema canónico**: en cada guardado, el servidor extrae los planes del `S` a la tabla normalizada `plan` (columnas comunes a los tres tableros), con código congelado y `src_key` normalizado `<módulo>:<id>` — esto corrige la sincronización de decisiones ESC → Control (hoy ESC guarda `p_spfdmarc` y el Control busca `pol:p_spfdmarc`).
- **Control de Planes**: su login interno se reemplaza por la sesión del servidor, mapeando el usuario autenticado a su modelo de roles (ver ADR-0007).

## Consecuencias
- **Positivas**: datos compartidos y auditados; tableros sin cambios visuales; formatos de exportación idénticos.
- **Negativas / costos**: si una versión nueva de un tablero cambia su clave o el formato de `S`, hay que actualizar el puente y los validadores.
- **Riesgos y mitigación**: guardados concurrentes → versión + `409` + recarga; pruebas de contrato por tablero con los JSON de ejemplo.

## Cumplimiento / verificación
Pruebas automáticas por tablero: carga, guardado, importación válida/ inválida, `403` por sección sin permiso, `409` por conflicto.

## Referencias
- Análisis de los tableros (2026-11-25): formatos de `S`, exportaciones y reglas de importación.
