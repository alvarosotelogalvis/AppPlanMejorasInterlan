# ADR-0001 — Registrar las decisiones de arquitectura mediante ADR

- **Estado**: Aceptado
- **Fecha**: 2026-11-25
- **Decisores**: Equipo AppPlanMejoraAssesments (propuesto por agente de IA siguiendo la guía de buenas prácticas de Interlan)
- **Origen en la guía**: `_MejoresPracticasDlloSotfware/Ambientes/07-ADR-Decisiones-Arquitectura.md` §6

## Contexto
La app interna de Planes de Mejora de Assessments reemplazará dashboards HTML autocontenidos (persistencia en `localStorage`) por una aplicación con backend, persistencia centralizada, roles y permisos. Habrá decisiones costosas de revertir (stack, base de datos, autenticación, modelo de permisos) que deben quedar trazables para el equipo y para agentes de IA.

## Opciones consideradas
1. **ADR en `docs/adr/`** versionados con el código.
   - Pros: trazabilidad del *por qué*; estándar de la guía Interlan; legible por agentes de IA.
   - Contras: disciplina de mantenerlos.
2. **Sin registro formal** (solo README/conversaciones).
   - Pros: cero esfuerzo inicial.
   - Contras: se pierde el contexto de decisiones; se re-discuten.

## Decisión
Usar ADR en `docs/adr/` con la plantilla de la guía (`Plantillas/ADR-0000-plantilla.md`), numeración secuencial de 4 dígitos que nunca se reutiliza, índice en `docs/adr/README.md`, y reemplazo (nunca edición) cuando una decisión cambie.

## Consecuencias
- **Positivas**: historial claro de decisiones; onboarding más rápido.
- **Negativas / costos**: cada decisión relevante requiere escribir un ADR corto.

## Cumplimiento / verificación
Revisión en PR: todo PR que implemente o cambie una decisión de arquitectura incluye o referencia su ADR.

## Referencias
- `_MejoresPracticasDlloSotfware/Ambientes/07-ADR-Decisiones-Arquitectura.md`
