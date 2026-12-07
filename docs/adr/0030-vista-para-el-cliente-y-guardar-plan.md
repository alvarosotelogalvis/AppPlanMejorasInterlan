# ADR-0030 — Vista para el cliente en HTML de solo lectura y botón "Guardar plan"

- **Estado**: Aceptado
- **Fecha**: 2026-12-02
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: —
- **Relacionado con**: ADR-0015, ADR-0019, ADR-0025, ADR-0029
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4

## Contexto
En el flujo del assessment, el ingeniero le entrega al cliente el plan de mejora para que lo revise y le diga qué se aplica y qué no. Antes, ese entregable era el HTML que generaba la IA. Con la app (ADR-0029), el cliente necesita una vista igual a la del ingeniero, sin instalar nada y sin poder modificarla.

Además, "Publicar" no describe lo que hace el botón para los ingenieros: guarda el plan en la carpeta de SharePoint.

## Decisión
- **Vista para el cliente**: botón **"Vista para el cliente"** en el plan de mejora y en "Plan activo". Descarga `VistaCliente-<Solución>-<Cliente>-<Técnico>-<ddmmaaaa>.html`.
  - Es la misma app, con el plan incrustado en un bloque `<script type="application/json" id="datosCliente">`. Al abrirse, la app entra en modo cliente.
  - **Solo lectura**: muestra todo lo que ve el ingeniero en modo lectura (Actual y recomendada, prioridad, fase, decisión, aplicado en consola, observaciones, "No aplica", "Actualizado" y el detalle +), con búsqueda, filtros y tema.
  - Sin acciones del ingeniero: no tiene modo edición, guardar, respaldo, retomar, nuevo ni vista para el cliente.
  - No guarda nada en el navegador, así que abrirla en el equipo del ingeniero no cambia su plan activo.
  - No incluye los planes eliminados ni el historial de archivos guardados.
  - Funciona sin internet (tipografías y logos incrustados, ADR-0019).
- **Respuesta del cliente**: fuera de la app (correo o reunión). El ingeniero registra Aprobado, Diferido o Rechazado y "Aplicado en consola" en la app, y guarda en SharePoint.
- **Ajustes que pida el cliente**: por ahora el ingeniero no edita los planes; puede dejarlos en Observaciones.
- **"Publicar" pasa a "Guardar plan"** en el botón, el menú y los mensajes de la app. No cambia el comportamiento (ADR-0015, ADR-0017) ni el formato del archivo (`plan-publicado.schema.json`).

## Alternativas consideradas
- **Imprimir a PDF desde el modo lectura**: pierde el detalle (+), la búsqueda y los filtros.
- **Que el cliente marque sus decisiones en el HTML y devuelva un archivo**: más completo, pero agrega un flujo de importación; queda para una versión posterior.
- **Un HTML separado solo para el cliente**: duplica el diseño y el código de la vista.

## Consecuencias
- **Positivas**: el cliente ve exactamente lo mismo que el ingeniero, en un solo archivo que puede abrir sin instalar nada.
- **Negativas / costos**:
  - El HTML del cliente lleva el código de la app (unos 370 KB). Está en modo solo lectura, pero no está protegido contra alguien que edite el archivo; no es un documento firmado.
  - Contiene datos del cliente: se envía solo a ese cliente.

## Cumplimiento / verificación
- **E2E** (`test_e2e.py`):
  - la vista del cliente muestra la decisión, las observaciones y el Actual, sin cajas de texto, selectores ni botones del ingeniero;
  - no incluye los planes eliminados y no escribe en el navegador;
  - abrirla en el equipo del ingeniero no reemplaza el plan activo;
  - el botón y la pantalla dicen "Guardar plan".
- **Construcción** (`test_build.py`): el HTML de la app sigue teniendo un solo bloque de script.
