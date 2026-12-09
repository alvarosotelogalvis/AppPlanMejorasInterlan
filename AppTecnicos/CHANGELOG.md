# Cambios de AppAssessmentsIngenieros

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versiones: SemVer (ADR-0009, ADR-0021).

## [1.1.0] - sin publicar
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
