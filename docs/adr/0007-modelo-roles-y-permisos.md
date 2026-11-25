# ADR-0007 — Roles con permisos por defecto, ajustes individuales y alcance por plataforma

- **Estado**: Reemplazado por [ADR-0016](0016-roles-appadmins-solo-verificacion.md)
- **Fecha**: 2026-11-25
- **Fecha de cambio de estado**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo) definió los roles, el alcance del Auditor y el alcance por plataforma; modelo y matriz propuestos por agente de IA
- **Relacionado con**: ADR-0006, ADR-0008
- **Origen en la guía**: `01-Comun-Transversal.md` §3 (Autorización) · `03-API-Backend.md` §6

## Contexto
La app maneja 4 roles: **Administrador, CSM, Técnico y Auditor**. Al registrarse, cada usuario recibe los permisos por defecto de su rol, y un administrador puede personalizar los permisos de un usuario individualmente. El dashboard de Control ya trae reglas de separación de funciones (quien aplica no verifica; quien responde una revisión no la cierra).

## Opciones consideradas
1. **RBAC con permisos granulares + overrides por usuario + alcance por plataforma** — Pros: simple de razonar; cubre "por defecto + personalizar". Contras: hay que mantener un catálogo de permisos.
2. **Roles fijos sin personalización** — Contras: no cumple el requerimiento.
3. **ABAC completo** — Contras: complejidad innecesaria.

## Decisión
### Modelo
- Tablas: `permiso` (catálogo), `rol`, `rol_permiso` (por defecto), `usuario_permiso` (override con efecto `conceder` | `revocar`), `usuario_plataforma` (alcance).
- **Permiso efectivo** = permisos del rol + concedidos − revocados (revocar prevalece).
- Cambiar el rol conserva los overrides; existe la acción "restablecer a los permisos del rol".
- **Alcance**: CSM y Técnico solo ven y operan las **plataformas asignadas**; Administrador y Auditor ven todas. Un acceso fuera de alcance responde `404` (no revela existencia).
- Las **reglas de separación de funciones** se aplican siempre, aunque el usuario tenga el permiso.
- Todo cambio de rol, permiso o asignación queda en la bitácora de auditoría.
- La autorización se verifica **en el servidor** en cada endpoint; la interfaz solo oculta lo no permitido.

### Matriz de permisos por defecto
| Permiso (código) | Admin | CSM | Técnico | Auditor |
|---|:-:|:-:|:-:|:-:|
| `tablero.ver` — ver tableros y planes | ✅ | ✅ | ✅ | ✅ |
| `assessment.editar` — contenido del assessment (textos, plantilla) | ✅ | ✅ | — | — |
| `plan.crear` — crear planes manuales | ✅ | ✅ | — | — |
| `plan.decidir` — aprobar / diferir / rechazar | ✅ | ✅ | — | — |
| `plan.ejecutar` — programar, pasos, n.º de cambio, aplicado | ✅ | — | ✅ | — |
| `evidencia.cargar` | ✅ | — | ✅ | — |
| `plan.verificar` | ✅ | ✅ | — | — |
| `revision.crear` — observaciones | ✅ | ✅ | — | ✅ |
| `revision.responder` | ✅ | ✅ | ✅ | — |
| `revision.cerrar` | ✅ | ✅ | — | ✅ |
| `horas.registrar` — horas propias | ✅ | ✅ | ✅ | — |
| `datos.exportar` — JSON, CSV, PDF, HTML | ✅ | ✅ | ✅ | ✅ |
| `datos.importar` — importar / restablecer | ✅ | — | — | — |
| `auditoria.ver` — bitácora | ✅ | — | — | ✅ |
| `usuarios.gestionar` — usuarios, roles, permisos, asignaciones | ✅ | — | — | — |

### Pendiente
- Equivalencia con los roles internos del dashboard de Control (`jefe`, `csm`, `analista`, `admin` de plataforma); propuesta: Administrador → jefe, CSM → csm, Técnico → analista, Auditor → solo lectura. Se registrará en un ADR relacionado al confirmarse.

## Consecuencias
- **Positivas**: cumple "por defecto + personalizable"; auditable; menor exposición de datos por el alcance por plataforma.
- **Negativas / costos**: pantalla de administración de permisos y asignaciones a construir.

## Cumplimiento / verificación
Pruebas por permiso: cada endpoint devuelve `403` sin el permiso, `404` fuera de alcance, y respeta overrides y separación de funciones.
