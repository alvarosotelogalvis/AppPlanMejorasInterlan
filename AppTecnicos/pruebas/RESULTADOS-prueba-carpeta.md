# Resultados — prueba de concepto de publicación en carpeta sincronizada (ADR-0015)

- **Fecha**: 2026-11-26
- **Probó**: Alvaro Sotelo, en su equipo con Windows 11, navegador basado en Chromium (versión exacta no registrada) y el HTML abierto como `file://`
- **Carpeta de prueba**: `OneDrive › Alvaro de Jesus, Interlan › AppPlanesMejora` (OneDrive de empresa = SharePoint)
- **Página**: `AppTecnicos/pruebas/prueba-carpeta-sharepoint.html` (`prueba-0.1.0`)

## Resultados
| # | Verificación | Resultado | Evidencia |
|---|---|---|---|
| 1 | El selector permite elegir una carpeta sincronizada de OneDrive desde un HTML `file://` | ✅ Pasa | Archivos creados en `AppPlanesMejora` |
| 2 | Nombre `PlanM-<Solucion>-<Cliente>-<Tecnico>-<ddmmaaaa>.json` | ✅ Pasa | `PlanM-SES-Bancolombia-Alvaro-26112026.json` |
| 3 | No sobrescribe: consecutivo el mismo día | ✅ Pasa | `_2`, `_3`, `_4`, `_5` |
| 4 | Marcador de carpeta | ✅ Pasa | `.planm-carpeta.json` creado |
| 5 | OneDrive sube los archivos | ✅ Pasa | Estado 🔄 → ✅ en el Explorador, con algunos minutos de demora por la cola de sincronización |
| 6 | Sin archivos temporales `.crswap` visibles | ✅ Pasa | No aparecieron en la carpeta |
| 7 | Recuerda la carpeta tras cerrar y reabrir el navegador | ✅ Pasa | Publicó `_4` sin volver a elegir la carpeta |
| 8 | Recuerda la carpeta y los datos con el HTML renombrado (cambio de versión, ADR-0021) | ✅ Pasa | Con el archivo renombrado a `_v2` publicó `_5` |

## Segunda prueba — carpeta definitiva de SharePoint (2026-11-26)
- **Carpeta**: sitio *Gestion Servicios*, biblioteca *Gestión Lideres*, carpeta `12. ASSESMENT INTERLAN`, compartida por el administrador con permiso de **edición**.
- **Cómo se conectó al equipo**:
  - **"Agregar acceso directo a OneDrive"** falló con `Access is denied (0x80070005 E_ACCESSDENIED)`, incluso con permiso de edición.
  - **"⋯ → Sincronizar"** funcionó. La carpeta aparece en el Explorador bajo el nodo de la organización (ícono de edificio): `Interlan › Gestion Servicios - 12. ASSESMENT INTERLAN`.
- **Resultado**: se eligió esa carpeta en la página de prueba, se creó el marcador y se publicó `PlanM-SES-Bancolombia-Alvaro-26112026.json`. Los archivos pasaron de 🔄 a ✅ y el usuario confirmó que se ven correctamente en SharePoint web.
- **Conclusión**: las instrucciones para los técnicos usarán **"⋯ → Sincronizar"** y no el acceso directo.

## Pendiente
- **Permiso de "solo agregar"**: validar con TI, sobre la carpeta definitiva, que OneDrive sube los archivos cuando el técnico no tiene permiso de edición. Esta prueba se hizo con permiso de edición.
- **Confirmación de permiso por sesión**: no se registró si el navegador pidió un clic de "Permitir" al reabrir; se observará en las pruebas de la versión 1.0.0.

## Observaciones para la versión 1.0.0
- Las instrucciones de instalación para el técnico indicarán sincronizar la carpeta con **"⋯ → Sincronizar"** en SharePoint y elegirla bajo el nodo de la organización en el Explorador.
- Tras publicar, indicar al técnico que la subida a SharePoint puede tardar unos minutos y que debe esperar el ✅ en el Explorador.
- La carpeta y los datos se conservan al reemplazar el HTML por una versión nueva con otro nombre, así que el cambio de versión no requiere configurar nada de nuevo.
