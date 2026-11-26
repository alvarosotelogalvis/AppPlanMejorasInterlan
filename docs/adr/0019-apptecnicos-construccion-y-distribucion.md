# ADR-0019 — AppTecnicos: construcción en un solo HTML y distribución manual

- **Estado**: Aceptado; nombre del archivo generado reemplazado por [ADR-0020](0020-nombre-html-apptecnicos.md) y luego por [ADR-0021](0021-nombre-html-apptecnicos-con-version.md); "original sin modificar en `src/vista/`" reemplazado por [ADR-0022](0022-vista-ses-generica-y-capturador.md)
- **Fecha**: 2026-11-26
- **Fecha de cambio de estado**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo) eligió la distribución manual; construcción propuesta por agente de IA
- **Relacionado con**: ADR-0011, ADR-0012
- **Origen en la guía**: `01-Comun-Transversal.md` §11.1 (mecanismo de actualización) · `02-App-Web.md` §2, §3.12–§3.13 · `04-App-Escritorio.md` §2–§3

## Contexto
La vista SES debe verse idéntica al original. Los técnicos reciben un archivo HTML; el usuario decidió que las nuevas versiones se envíen manualmente.

## Decisión
- **Fuente**: el HTML original de la vista SES se guarda **sin modificar** en `AppTecnicos/src/vista/`. Lo nuevo (crear plan, publicar, carpeta de SharePoint) vive en módulos JS/CSS propios en `AppTecnicos/src/apptec/`.
- **Construcción**: un script Python (`AppTecnicos/build.py`, solo biblioteca estándar) inserta los módulos en el HTML original y genera **un único archivo** `AppTecnicos/dist/AppTecnicos_SES_v<versión>.html`. Una versión nueva de la vista SES se incorpora reemplazando el original en `src/vista/` y reconstruyendo.
- **Sin dependencias externas en tiempo de ejecución** (sin CDN): funciona sin internet.
- **Versión** SemVer visible en la interfaz ("AppTecnicos v1.0.0") y escrita en cada archivo publicado (`generadoPor.version`). Tag git `tecnicos-vX.Y.Z` por versión (ADR-0012).
- **Distribución**: **manual** — el administrador envía el HTML de `dist/` (correo/Teams) con una nota de cambios (`AppTecnicos/CHANGELOG.md`). Sin aviso automático de versión nueva.
- **Navegadores soportados**: Microsoft Edge y Google Chrome actuales en Windows 10/11. En otros navegadores la publicación cae en descarga del archivo.
- **Pruebas**: unitarias de la lógica nueva (normalización de nombres, consecutivo, armado del paquete, hash) y E2E con Playwright sobre el HTML construido.

## Consecuencias
- **Positivas**: un solo archivo para el técnico; la vista original no se toca.
- **Negativas / costos**: sin aviso automático, técnicos pueden quedarse con versiones viejas → AppAdmins muestra la versión de AppTecnicos con que se generó cada archivo.
