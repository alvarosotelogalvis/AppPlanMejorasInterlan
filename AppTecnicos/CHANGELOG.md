# Cambios de AppAssessmentsIngenieros

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versiones: SemVer (ADR-0009, ADR-0021).

## [1.1.1] - sin publicar
### Agregado
- Paso 4 del asistente: **Pegar el código de la IA**. Cuando la IA muestra el JSON en el chat en lugar de entregar un archivo (Copilot suele hacerlo), el ingeniero copia el bloque o la respuesta completa y lo pega. La app extrae el JSON: quita las marcas ```json y el texto de antes y después, une las partes si vino en varias y corrige comas o comentarios sobrantes. No hace falta crear el archivo.
- El prompt pide a la IA que, si entrega el JSON en el chat, lo ponga completo en un solo bloque `json`, sin comentarios ni planes omitidos.

### Cambiado
- En el paso 3 del asistente, el prompt se puede descargar como **.md** o como **.txt** (mismo contenido), además de copiarlo. Los botones dicen "Descargar prompt .md", "Descargar prompt .txt" y "Copiar prompt".

## [1.1.0] - 2026-12-09
### Agregado
- Menú **Nuevo assessment**: un asistente de 4 pasos que guía al ingeniero sin tener que saberse el proceso. 1) Qué capturar en la consola. 2) Datos del assessment: solución, cliente, fecha y manuales por URL, carpeta o adjunto. 3) El prompt para la IA ya llenado, para descargar o copiar, con las instrucciones del chat. 4) Abrir el JSON: si es válido, pasa a crear el plan con la plantilla y el cliente ya cargados (ADR-0037). Con un plan activo, está en **Ayuda · Cómo hacer un assessment**.
- El prompt para la IA viene dentro de la app: ya no hace falta enviarlo aparte.
- Si el JSON no es válido, el botón **Copiar errores para la IA** copia los errores con la indicación para que la IA lo corrija. Un JSON incompleto muestra también el error exacto.

### Cambiado
- La app se llama **AppAssessmentsIngenieros**: el archivo es `AppAssessmentsIngenieros_v<versión>.html` y los planes guardados dicen ese nombre (ADR-0036). Borra `AppPlanesDeMejora_v1.0.0.html`; tus datos y la carpeta elegida se conservan. AppAdmins sigue leyendo los planes guardados con la versión anterior.

## [1.0.0] - 2026-12-07
### Agregado
- Crear un plan de mejora con el nombre del técnico, el cliente y el JSON del plan que el ingeniero genera con IA a partir de capturas de la consola y los manuales de mejores prácticas, con el prompt `generar-plantilla-desde-capturas.md`. El valor "Actual" de cada plan viene en el JSON y se muestra en rojo, como en las vistas de referencia. El técnico puede actualizarlo; la app conserva el valor original, marca el plan como "Actualizado" y permite volver al valor original.
- Tabla del plan con las columnas estándar: ID, Prioridad, Plan de mejora, Actual → Recomendada, Impacto, Esfuerzo, Fase, Decisión, Aplicado en consola y Observaciones. Cada plan tiene el detalle (+) con riesgo, impacto, justificación, plan de acción, marcos de referencia e historial de la decisión.
- Decisión del cliente como en la vista SES: Pendiente, Aprobado, Diferido o Rechazado, con fecha automática e historial. En los planes aprobados, la casilla "Aplicado en consola" ("Por aplicar" / "Aplicado") registra la fecha en que el técnico aplicó el cambio.
- Marcar un plan como "No aplica" (con motivo), agregar planes adicionales, eliminar y restaurar planes.
- **Guardar plan** en la carpeta de SharePoint sincronizada con OneDrive sin sobrescribir archivos (`PlanM-<Solución>-<Cliente>-<Técnico>-<ddmmaaaa>[_n].json`), con firma de integridad SHA-256. Si no se puede guardar en la carpeta, el archivo se descarga.
- **Vista para el cliente**: descarga un HTML de solo lectura con el plan, igual al que ve el técnico en modo lectura, para que el cliente lo revise sin instalar nada y responda qué se aplica.
- Retomar un plan guardado, por ejemplo desde otro equipo, con aviso si el archivo se modificó fuera de la app.
- Respaldo descargable y copias automáticas en el navegador (las últimas 3) antes de reemplazar el plan activo.
- Modo edición o lectura, búsqueda, filtros y tema claro u oscuro, con el mismo diseño de las vistas de referencia de Interlan.
- Funciona sin internet: tipografías y logos incluidos en el archivo.
