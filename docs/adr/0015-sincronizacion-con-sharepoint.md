# ADR-0015 — Sincronización con la carpeta de SharePoint

- **Estado**: Propuesto
- **Fecha**: 2026-11-25
- **Decisores**: Propuesto por agente de IA; pendiente de aprobación del usuario
- **Relacionado con**: ADR-0010 (registro de app en Entra ID), ADR-0011, ADR-0013, ADR-0014
- **Origen en la guía**: `01-Comun-Transversal.md` §6 · `04-App-Escritorio.md` §4–§5

## Contexto
- AppTecnicos es un HTML abierto localmente (`file://`), sin login. Un HTML local **no puede autenticarse directamente contra Microsoft Graph**: el inicio de sesión de Microsoft (MSAL) exige una dirección `http(s)` de retorno, que un archivo local no tiene. Además, poner un secreto de aplicación dentro del HTML lo expondría a cualquiera que lo abra.
- AppAdmins (servidor) sí puede usar Graph con un registro de aplicación.

## Opciones consideradas (AppTecnicos)
1. **Biblioteca de SharePoint sincronizada con OneDrive + File System Access API** — el técnico sincroniza la carpeta de SharePoint en su equipo (botón "Sincronizar" de SharePoint) y, la primera vez, la selecciona desde AppTecnicos; desde entonces "Publicar" escribe el archivo ahí y OneDrive lo sube con la identidad del técnico. Pros: sin login ni secretos en el HTML; SharePoint registra el autor real. Contras: requiere Edge o Chrome y el cliente de OneDrive.
2. **Descarga normal + mover el archivo a mano** — Pros: funciona en cualquier navegador. Contras: depende de que el técnico lo ubique en la carpeta correcta.
3. **Subida directa por Graph desde el HTML** — Contras: no viable desde `file://` sin servidor; un secreto embebido es inseguro.

## Decisión (propuesta)
- **AppTecnicos**: opción 1 como mecanismo principal y opción 2 como alternativa automática si el navegador no soporta la API o el técnico no ha elegido carpeta.
  - La carpeta elegida se recuerda en el navegador; si el navegador pide confirmar el permiso, se solicita con un clic.
  - Antes de escribir, se listan los archivos existentes para aplicar el consecutivo del nombre (ADR-0014) y no sobrescribir.
  - Se muestra el estado: "Guardado en la carpeta sincronizada; OneDrive lo subirá a SharePoint".
  - **Punto a verificar con una prueba temprana**: la persistencia del permiso de carpeta cuando el HTML se abre como `file://` en Edge/Chrome.
- **AppAdmins**: Microsoft Graph con permisos de aplicación **`Sites.Selected`**, concedido **solo** sobre el sitio de SharePoint de los planes (lectura). Reutiliza el registro de app de ADR-0010 (que ya tiene `Mail.Send` restringido).
  - Lista la carpeta, filtra los archivos que cumplen el patrón `PlanM-…json` y los muestra con cliente, solución, técnico, fecha y autor real de SharePoint.
  - El usuario elige uno; el servidor lo descarga, valida (JSON Schema + hash) y lo muestra en la vista Control.
  - CSM solo ve archivos de los clientes/soluciones asignados (ADR-0016).
  - Timeouts, reintentos con backoff y respeto de `Retry-After` como en ADR-0010.
- **Estructura de carpeta sugerida** en SharePoint: `PlanesMejora/<Cliente>/<Solucion>/PlanM-….json`, con permisos de escritura para técnicos y de lectura para la app.

## Consecuencias
- **Positivas**: ningún secreto en los equipos de los técnicos; trazabilidad de SharePoint.
- **Negativas / costos**: técnicos deben usar Edge/Chrome y tener la carpeta sincronizada; TI debe configurar `Sites.Selected` sobre el sitio.
- **Riesgos y mitigación**: retraso de sincronización de OneDrive → AppAdmins muestra la fecha de subida; conflictos → nombres únicos y nunca sobrescritura.
