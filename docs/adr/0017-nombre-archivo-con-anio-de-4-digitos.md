# ADR-0017 — Nombre del archivo de plan de mejora con año de 4 dígitos (`ddmmaaaa`)

- **Estado**: Aceptado
- **Fecha**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0014](0014-contrato-archivo-plan-de-mejora.md) — **solo** la sección "Nombre del archivo"; la sección "Contenido" de ADR-0014 sigue vigente
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 (cambio de decisión)

## Contexto
ADR-0014 definió el nombre `PlanM-<Solucion>-<Cliente>-<Tecnico>-<ddmmaa>.json`. Con el año en 2 dígitos la fecha puede leerse de forma ambigua (`251126` puede interpretarse como 25-11-26 o 26-11-25). El usuario pidió que el año se vea completo.

## Opciones consideradas
1. **`ddmmaaaa`** (ej. `26112026`) — Pros: lectura natural en Colombia, sin ambigüedad del año. Contras: el orden alfabético no es cronológico.
2. **`aaaammdd`** (ej. `20261126`) — Pros: ordena cronológicamente por nombre. Contras: menos natural de leer para el equipo.

## Decisión
Formato del nombre:

`PlanM-<Solucion>-<Cliente>-<Tecnico>-<ddmmaaaa>.json` — ej. `PlanM-SES-ACME-JuanPerez-26112026.json`

- Reglas de ADR-0014 que se mantienen: segmentos normalizados (sin tildes ni espacios, solo `A-Z a-z 0-9`, CamelCase; el guion es el separador) y consecutivo para el mismo día: `…-26112026_2.json` (nunca se sobrescribe).
- Patrón de validación: `^PlanM-[A-Za-z0-9]+-[A-Za-z0-9]+-[A-Za-z0-9]+-(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])\d{4}(_\d+)?\.json$`, más la comprobación de que la fecha existe en el calendario.
- AppAdmins ordena por la fecha interpretada del nombre y por la fecha de subida de SharePoint; en el Explorador se recomienda ordenar por "Fecha de modificación".

## Consecuencias
- **Positivas**: fecha legible sin ambigüedad.
- **Negativas / costos**: el orden alfabético en el Explorador no es cronológico (mitigado en AppAdmins).
- **Plan de migración**: no hay archivos publicados con el formato anterior; no requiere migración.
