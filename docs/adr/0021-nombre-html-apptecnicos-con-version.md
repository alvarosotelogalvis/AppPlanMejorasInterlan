# ADR-0021 — El HTML de AppTecnicos se llama `AppPlanesDeMejora_v<versión>.html`

- **Estado**: Aceptado (nombre reemplazado por [ADR-0036](0036-apptecnicos-se-llama-appassessmentsingenieros.md))
- **Fecha**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0020](0020-nombre-html-apptecnicos.md)
- **Relacionado con**: [ADR-0019](0019-apptecnicos-construccion-y-distribucion.md)
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 (cambio de decisión) · `04-App-Escritorio.md` §3 (versionado visible)

## Contexto
ADR-0020 fijó el nombre `AppPlanesDeMejora.html` sin versión. El usuario aclaró que el nombre también debe llevar la versión, para identificar a simple vista qué versión tiene cada técnico.

## Opciones consideradas
1. **`AppPlanesDeMejora_v<MAYOR.MENOR.PARCHE>.html`** — Pros: versión visible en el archivo; misma convención SemVer del proyecto (ADR-0009). Contras: al actualizar cambia el nombre, así que los accesos directos al archivo anterior dejan de apuntar a la versión nueva.
2. **Nombre fijo sin versión (ADR-0020)** — Contras: no muestra la versión.

## Decisión
- La construcción genera **`AppTecnicos/dist/AppPlanesDeMejora_v<MAYOR.MENOR.PARCHE>.html`**, ej. `AppPlanesDeMejora_v1.0.0.html`.
- La versión sale de una sola fuente (`AppTecnicos/VERSION`) y se usa igual en: el nombre del archivo, el texto visible en la interfaz ("AppPlanesDeMejora v1.0.0"), `generadoPor.version` de cada plan publicado, el tag git `tecnicos-vX.Y.Z` y `AppTecnicos/CHANGELOG.md`.
- Indicación para los técnicos al recibir una versión nueva: **borrar el archivo anterior** y abrir el nuevo, para no trabajar con dos versiones a la vez.
- Los datos de trabajo del técnico (guardados en el navegador) y la carpeta de SharePoint elegida **se conservan** al cambiar de versión. Esto se debe validar en la prueba de concepto, ya que el HTML se abre como `file://` desde otra ruta de archivo.

## Consecuencias
- **Positivas**: versión identificable por el nombre, en la interfaz y en cada plan publicado.
- **Negativas / costos**: accesos directos al archivo anterior deben recrearse; riesgo de que un técnico conserve versiones viejas → AppAdmins muestra con qué versión se generó cada plan.
