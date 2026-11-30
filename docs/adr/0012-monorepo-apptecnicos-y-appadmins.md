# ADR-0012 — Un solo repositorio (monorepo) para AppTecnicos y AppAdmins

- **Estado**: Aceptado (`Documentacion/` fuera del repositorio por ADR-0028)
- **Fecha**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo)
- **Relacionado con**: [ADR-0009](0009-git-ramas-y-commits.md) (modelo de ramas y commits, se mantiene), ADR-0011
- **Origen en la guía**: `01-Comun-Transversal.md` §7.1 · `07-ADR-Decisiones-Arquitectura.md` (ADR por repositorio)

## Contexto
Hay dos aplicaciones (ADR-0011) unidas por el contrato del archivo de plan de mejora (ADR-0014). El repositorio se creó inicialmente dentro de `App/`.

## Opciones consideradas
1. **Monorepo** en la raíz del proyecto — Pros: un cambio del contrato actualiza ambas apps en el mismo commit; ADR únicos. Contras: versiones de dos apps en un solo historial.
2. **Dos repositorios** — Pros: independencia total. Contras: contrato duplicado; ADR repartidos.

## Decisión
- Repositorio git en la raíz `AppPlanMejoraAssesments/`:
  ```
  AppTecnicos/     app local de técnicos (HTML)
  AppAdmins/       app del servidor (Flask)
  shared/          contrato del archivo: JSON Schema + ejemplos + pruebas de contrato
  Documentacion/   vistas originales de referencia
  docs/adr/        ADR del proyecto
  .githooks/       hooks de commit (ADR-0009)
  ```
- Se mantiene ADR-0009. Ámbito en los commits: `feat(tecnicos): …`, `feat(admins): …`, `feat(contrato): …`, `docs(adr): …`.
- **Tags por app**: `tecnicos-vX.Y.Z` y `admins-vX.Y.Z`.
- La carpeta `App/` (creada al inicio) queda sin uso.

## Consecuencias
- **Positivas**: el contrato y sus pruebas viven en un solo lugar.
- **Riesgos y mitigación**: `Documentacion/` contiene datos reales de un cliente → antes de agregar un remoto, decidir si se versiona o se reemplaza por datos de ejemplo.
