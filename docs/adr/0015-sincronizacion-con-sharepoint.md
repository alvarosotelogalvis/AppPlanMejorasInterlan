# ADR-0015 — Sincronización con una carpeta única de SharePoint vía OneDrive

- **Estado**: Aceptado — prueba de concepto superada el 2026-11-26 ([resultados](../../AppTecnicos/pruebas/RESULTADOS-prueba-carpeta.md)); pendiente validar el permiso de "solo agregar" con TI
- **Fecha**: 2026-11-26
- **Fecha de cambio de estado**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo) eligió carpeta única compartida y técnicos con permiso de solo agregar; mecanismo propuesto por agente de IA
- **Relacionado con**: ADR-0010, ADR-0011, ADR-0013, ADR-0014, ADR-0017
- **Origen en la guía**: `01-Comun-Transversal.md` §6 · `04-App-Escritorio.md` §4–§5

## Contexto
- AppTecnicos es un HTML abierto localmente (`file://`), sin login. Un HTML local **no puede leer** variables de entorno ni el Administrador de credenciales de Windows, **no puede** iniciar sesión de Microsoft (MSAL exige una dirección `http(s)` de retorno) y Entra ID **bloquea** el flujo *client credentials* desde un navegador. Un secreto de aplicación dentro del HTML quedaría expuesto.
- Se evaluaron: (1) carpeta sincronizada con OneDrive, (2) HTML + programa local con token personal en el Administrador de credenciales, (3) AppTecnicos publicado en una URL https, (4) Power Automate con disparador HTTP, (5) Microsoft Forms, (6) descargar y arrastrar, (7) secreto de aplicación en config/variables/Administrador de credenciales (descartada).

## Decisión
### Carpeta
- **Una sola carpeta** `PlanesMejora` en un sitio de SharePoint del equipo, propiedad de la empresa (no de un técnico). Todos los planes se guardan en ella, sin subcarpetas; la identificación la da el nombre del archivo (ADR-0017).
- Archivo marcador `.planm-carpeta.json` en la raíz, creado por TI, con el que AppTecnicos confirma que se eligió la carpeta correcta.
- Permisos:
  - Grupo **Técnicos**: **solo agregar** (crear archivos nuevos; sin modificar ni eliminar los publicados).
  - AppAdmins: Graph `Sites.Selected` de **solo lectura** sobre ese sitio.
  - Historial de versiones activado.
- Cuando el volumen lo requiera, lo antiguo se mueve a `Archivo/<año>`.

### AppTecnicos
- Cada técnico agrega un **acceso directo a Mis archivos** (o "Sincronizar") a esa misma carpeta; OneDrive la sube a SharePoint con la identidad del técnico.
- AppTecnicos usa la **File System Access API** (Edge/Chrome): el técnico elige la carpeta una vez, la app la recuerda (IndexedDB) y pide confirmar el permiso con un clic al publicar si el navegador lo exige.
- Nunca sobrescribe: si el nombre existe, agrega `_2`, `_3`…
- **Alternativa automática**: si el navegador no soporta la API, no hay carpeta elegida o el permiso se niega, el archivo se descarga con el mismo nombre y se indica moverlo a la carpeta.
- Sin credenciales, secretos ni llamadas de red desde el HTML.

## Consecuencias
- **Positivas**: cero credenciales en los equipos; autoría real registrada por SharePoint; sin instalación.
- **Negativas / costos**: requiere Edge/Chrome y la carpeta sincronizada; TI configura grupo, nivel de permiso y `Sites.Selected`.
- **Riesgos y mitigación**:
  - OneDrive pausado → aviso tras publicar; AppAdmins muestra la fecha real de subida.
  - Con permiso de "solo agregar", OneDrive podría no lograr subir si el navegador escribe primero un archivo temporal y luego lo renombra (operación de edición) → se verifica en la prueba; si falla, se usa el nivel "Contribuir sin eliminar" (agregar + editar, sin borrar) y el historial de versiones como control.

## Cumplimiento / verificación — prueba de concepto
Antes de construir la publicación definitiva, validar en Edge/Chrome de la empresa con el HTML abierto como `file://`:
1. El selector de carpetas funciona y permite elegir una carpeta sincronizada de OneDrive/SharePoint.
2. La carpeta se recuerda entre sesiones y cuántos clics requiere el permiso.
3. El archivo se escribe con el nombre correcto, sin sobrescribir, y OneDrive lo sube.
4. Si quedan archivos temporales (`.crswap`) visibles en SharePoint.
5. La subida funciona con el permiso de solo agregar.
