# ADR-0011 — Dos aplicaciones: AppTecnicos (vista SES local) y AppAdmins (vista Control en servidor, solo verificación)

- **Estado**: Aceptado; "AppTecnicos muestra la vista SES" reemplazado por [ADR-0024](0024-plantillas-de-planes-por-solucion.md) (editor de planes común con plantillas por solución)
- **Fecha de cambio de estado**: 2026-11-26
- **Fecha**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo), según requerimiento aclarado por el cliente
- **Reemplaza a**: [ADR-0005](0005-servir-dashboards-originales.md)
- **Relacionado con**: ADR-0006 (queda obsoleto), ADR-0013, ADR-0014, ADR-0015, ADR-0016
- **Origen en la guía**: `02-App-Web.md` §2 · `04-App-Escritorio.md` §2

## Contexto
El cliente aclaró que no hay una sola app sino dos públicos:
- **Técnicos y administradores de la solución** trabajan en su propio computador con la vista `Documentacion_Politicas_Symantec_SES_ACME V24 - Nov 1.html`. **No tienen acceso al servidor.**
- **Administradores, CSM y auditores** usan, en el servidor (VPN), la vista `Demo_Control_Planes_Mejora_ACME_standalone.html` para **verificar** los planes de mejora que publican los técnicos. Por ahora no editan campos.

El vínculo entre ambos es una carpeta de SharePoint con archivos `.json` (ADR-0013).

## Opciones consideradas
1. **Dos apps separadas con un contrato de archivo común** — Pros: cada público tiene su vista; los técnicos no dependen del servidor. Contras: dos ciclos de distribución.
2. **Una app en el servidor para todos (ADR-0005)** — Contras: los técnicos no tienen acceso al servidor.

## Decisión
- **AppTecnicos** (`AppTecnicos/`): un HTML local, la vista SES **idéntica**, abierto en el navegador del técnico. **Sin validación de usuario.** Agrega solo:
  - datos de la publicación: **nombre del técnico, solución y cliente** (se recuerdan en el navegador);
  - acción **Publicar plan de mejora** que genera el archivo (ADR-0014) y lo guarda en la carpeta de SharePoint (ADR-0015).
- **AppAdmins** (`AppAdmins/`): Flask en el servidor, con login (ADR-0008) y roles (ADR-0016). Sirve la vista Control de Planes **idéntica**, en **modo solo lectura**, alimentada con el plan de mejora que el usuario elige de la carpeta de SharePoint. El login interno del HTML de Control se sustituye por la sesión del servidor.
- Los agregados a cada vista se hacen con un script adicional, sin modificar el diseño de la vista original.
- El Assessment ESC queda **fuera del alcance** de esta versión.

## Consecuencias
- **Positivas**: se ajusta a la red real (técnicos sin acceso al servidor); AppTecnicos funciona sin servidor.
- **Negativas / costos**: el formato del archivo es el contrato entre ambas apps y debe versionarse (ADR-0014).
- **Riesgos y mitigación**: sin validación de usuario en AppTecnicos, el nombre del técnico es declarativo → el autor real lo registra SharePoint (cuenta de Microsoft 365 que sincroniza el archivo) y AppAdmins lo muestra junto al nombre declarado.

## Cumplimiento / verificación
Pruebas de regresión visual de ambas vistas frente a los HTML de `Documentacion/`.
