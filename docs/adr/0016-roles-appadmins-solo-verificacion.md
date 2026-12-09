# ADR-0016 — Roles de AppAdmins (Administrador, CSM, Auditor) en modo verificación

- **Estado**: Reemplazado (roles) por [ADR-0038](0038-appadmins-dos-roles-administrador-y-csm.md)
- **Fecha**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo); matriz propuesta por agente de IA
- **Reemplaza a**: [ADR-0007](0007-modelo-roles-y-permisos.md)
- **Relacionado con**: ADR-0008, ADR-0011, ADR-0013
- **Origen en la guía**: `01-Comun-Transversal.md` §3 · `03-API-Backend.md` §6

## Contexto
Con la división en dos apps (ADR-0011), el rol **Técnico** trabaja en AppTecnicos sin login y no tiene cuenta en el servidor. En AppAdmins entran **Administrador, CSM y Auditor**, que por ahora **solo verifican** los planes (no editan campos). Se mantiene el requerimiento: permisos por defecto por rol y personalización individual.

## Decisión
- Mismo modelo que ADR-0007: `permiso`, `rol`, `rol_permiso`, `usuario_permiso` (conceder/revocar, revocar prevalece), y alcance por **cliente/solución** (`usuario_alcance`). Cambios auditados; separación de funciones aplicable cuando existan acciones de edición.
- Alcance: **CSM** ve solo los clientes/soluciones asignados; **Administrador** y **Auditor** ven todos. Fuera de alcance → `404`.

| Permiso | Admin | CSM | Auditor |
|---|:-:|:-:|:-:|
| `planes.listar` — ver archivos de la carpeta | ✅ | ✅ | ✅ |
| `planes.cargar` — abrir un plan en la vista Control | ✅ | ✅ | ✅ |
| `datos.exportar` — exportar desde la vista | ✅ | ✅ | ✅ |
| `auditoria.ver` — bitácora de accesos y cargas | ✅ | — | ✅ |
| `usuarios.gestionar` — usuarios, permisos, alcances | ✅ | — | — |

- Acciones de edición/verificación formal (decidir, marcar verificado, observaciones) quedan **fuera de esta versión**; si se agregan, se registran en un ADR nuevo junto con dónde se guardan.
- Login: ADR-0008 (código al correo) con usuarios en SQLite (ADR-0013).

## Consecuencias
- **Positivas**: superficie mínima; cada carga de un plan queda auditada.
- **Negativas / costos**: la verificación no deja constancia en el archivo; solo en la bitácora de AppAdmins.
