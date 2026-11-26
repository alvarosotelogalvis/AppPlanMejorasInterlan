# ADR-0023 — Columnas estándar de todo plan de mejora, con "Observaciones"

- **Estado**: Aceptado
- **Fecha**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0014](0014-contrato-archivo-plan-de-mejora.md), solo en lo que toca a los campos de cada plan: agrega `observaciones`. El resto de ADR-0014 sigue vigente.
- **Relacionado con**: ADR-0011, ADR-0016, ADR-0022
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 · `01-Comun-Transversal.md` §15 (contratos)

## Contexto
El usuario definió, con la imagen `Documentacion/imagen (8).png`, las columnas que deben llevar **todos** los planes de mejora, sin importar la solución (SES, ESC u otras). Además pidió agregar una columna de **Observaciones**.

## Decisión
Todo plan de mejora, de cualquier solución, se muestra en AppTecnicos y AppAdmins con estas columnas, en este orden. Cada una se guarda en estos campos del archivo publicado:

| # | Columna | Campo(s) en `planes[]` |
|---|---|---|
| 1 | ID | `code` (ej. `PM-01`) |
| 2 | Prioridad | `sev` (`crit`, `high`, `med`, `low`) |
| 3 | Plan de mejora | `title` y, debajo, `area` · `sec` · `aff[]` (perfiles o elementos afectados) |
| 4 | Actual → Recomendada | `cur` → `rec` |
| 5 | Impacto | `impact` (`Alto`, `Medio`, `Bajo`) |
| 6 | Esfuerzo | `effort` (`Alto`, `Medio`, `Bajo`) |
| 7 | Fase | `phase` (1, 2 o 3, con su ventana de días) |
| 8 | Decisión | `decision` y `decDate` |
| 9 | Aplicado en consola | `state` = `aplic` y su fecha `doneDate`, según el mapeo de ADR-0014; vacío si no se ha aplicado |
| 10 | **Observaciones** | **`observaciones`**: texto libre del técnico, opcional, máx. 2.000 caracteres |

- El botón de detalle (＋) sigue mostrando los demás campos del modelo (`risk`, `why`, `refs`, `steps`, etc.).
- La columna nueva se incorpora al JSON Schema de `shared/` con `schemaVersion: 1`. Aún no hay archivos publicados en producción, así que no hace falta una versión nueva del contrato.
- AppAdmins muestra la columna Observaciones en modo solo lectura y la incluye en la exportación CSV.

## Consecuencias
- **Positivas**: el técnico puede dejar contexto en cada plan; las columnas quedan definidas en un solo lugar para todas las soluciones.
- **Negativas / costos**: las vistas originales (SES y Control) no tienen esta columna, así que se agrega con un parche o módulo propio. Esto es una diferencia visual frente al original, aceptada por el usuario.
