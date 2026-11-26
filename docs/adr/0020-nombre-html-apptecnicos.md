# ADR-0020 — El HTML distribuido de AppTecnicos se llama `AppPlanesDeMejora.html`

- **Estado**: Reemplazado por [ADR-0021](0021-nombre-html-apptecnicos-con-version.md)
- **Fecha**: 2026-11-26
- **Fecha de cambio de estado**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0019](0019-apptecnicos-construccion-y-distribucion.md) — **solo** el nombre del archivo generado; el resto de ADR-0019 sigue vigente
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 (cambio de decisión)

## Contexto
ADR-0019 definió que la construcción genera `AppTecnicos/dist/AppTecnicos_SES_v<versión>.html`. El usuario pidió que el archivo que reciben los técnicos se llame únicamente `AppPlanesDeMejora.html`.

## Opciones consideradas
1. **Nombre fijo `AppPlanesDeMejora.html`** — Pros: nombre claro y estable; al actualizar, el técnico reemplaza el archivo en la misma ubicación y conserva accesos directos y marcadores del navegador. Contras: la versión no se ve en el nombre.
2. **Nombre con versión (ADR-0019)** — Contras: rechazado por el usuario.

## Decisión
- La construcción genera **`AppTecnicos/dist/AppPlanesDeMejora.html`**, sin versión ni sufijos en el nombre.
- La versión se identifica por: el texto visible en la interfaz ("AppPlanesDeMejora v1.0.0"), `generadoPor.version` en cada plan publicado, el tag git `tecnicos-vX.Y.Z` y `AppTecnicos/CHANGELOG.md`.
- Recomendación para los técnicos: guardar el archivo siempre en la **misma carpeta** y reemplazarlo al recibir una versión nueva.

## Consecuencias
- **Positivas**: un solo nombre para comunicar y abrir.
- **Negativas / costos**: dos versiones del archivo no se distinguen por el nombre → la versión visible en la interfaz y en los planes publicados permite identificarla; AppAdmins muestra con qué versión se generó cada plan.
