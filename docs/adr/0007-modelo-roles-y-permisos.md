# ADR-0007 — Roles con permisos por defecto y ajustes individuales por usuario

- **Estado**: Propuesto
- **Fecha**: 2026-11-25
- **Decisores**: Roles definidos por el usuario (Alvaro Sotelo); modelo propuesto por agente de IA, matriz pendiente de aprobación
- **Relacionado con**: ADR-0006, ADR-0008
- **Origen en la guía**: `01-Comun-Transversal.md` §3 (Autorización) · `03-API-Backend.md` §6

## Contexto
La app maneja 4 roles: **administrador, csm, técnico y auditor**. Al registrarse, cada usuario recibe los permisos por defecto de su rol, pero debe poder personalizarse un usuario individualmente. El dashboard de Control ya trae roles (`jefe`, `csm`, `analista`, `admin` de plataforma) y reglas de separación de funciones (quien aplica no verifica; quien responde una revisión no la cierra).

## Opciones consideradas
1. **RBAC con permisos granulares + overrides por usuario** — Pros: simple de razonar; cubre "por defecto + personalizar". Contras: hay que mantener un catálogo de permisos.
2. **Roles fijos sin personalización** — Contras: no cumple el requerimiento.
3. **ABAC completo (políticas por atributos)** — Pros: máxima flexibilidad. Contras: complejidad innecesaria.

## Decisión (propuesta)
- Tablas: `permiso` (catálogo), `rol`, `rol_permiso` (por defecto), `usuario_permiso` (override con efecto `conceder` | `revocar`), opcional `usuario_plataforma` (alcance).
- **Permiso efectivo** = permisos del rol + concedidos − revocados (revocar prevalece).
- Cambiar el rol de un usuario conserva sus overrides; se puede "restablecer a los permisos del rol".
- Las **reglas de separación de funciones** se aplican siempre, aunque el usuario tenga el permiso.
- Todo cambio de rol o permiso queda en la bitácora de auditoría (quién, a quién, qué, cuándo).
- La verificación se hace **en el servidor** en cada endpoint; la interfaz solo oculta lo que el usuario no puede hacer.

## Consecuencias
- **Positivas**: cumple "por defecto + personalizable"; auditable.
- **Negativas / costos**: pantalla de administración de permisos a construir.

## Cumplimiento / verificación
Pruebas por permiso: cada endpoint devuelve `403` sin el permiso y respeta overrides y separación de funciones.
