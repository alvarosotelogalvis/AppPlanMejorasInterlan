# ADR-0037 — Asistente "Nuevo assessment" en la app, con el prompt para la IA incluido

- **Estado**: Aceptado
- **Fecha**: 2026-12-09
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: —
- **Relacionado con**: [ADR-0019](0019-apptecnicos-construccion-y-distribucion.md), [ADR-0029](0029-plan-del-cliente-generado-con-ia-sin-plantillas-base.md), [ADR-0036](0036-apptecnicos-se-llama-appassessmentsingenieros.md)
- **Origen en la guía**: `04-App-Escritorio.md` (experiencia del usuario)

## Contexto
Para obtener el JSON del cliente, el ingeniero tenía que saberse el proceso de memoria o leer la guía: tomar capturas, copiar el prompt que le envió el administrador, llenar a mano "Datos del assessment", entregárselo a la IA y luego cargar el JSON en la app. El prompt viajaba aparte de la app y podía quedar desactualizado.

## Opciones consideradas
1. **Asistente de 4 pasos dentro de la app, con el prompt incrustado al construir**. Pros: el ingeniero no necesita saberse el proceso; el prompt siempre va con su versión de la app; funciona sin internet. Contras: un cambio en el prompt exige publicar una versión nueva de la app.
2. **Página de ayuda estática en la app**. Contras: el ingeniero igual llena el prompt a mano.
3. **Seguir con la guía en Markdown**. Contras: es el problema actual.

## Decisión
- Menú **Nuevo assessment** (o **Ayuda · Cómo hacer un assessment** si hay un plan activo) con 4 pasos: capturas, datos del assessment, prompt para la IA y abrir el JSON.
- `build.py` incrusta `shared/prompts/generar-plantilla-desde-capturas.md` en el HTML. La app arma el prompt quitando la sección "Cómo usarlo" y llenando "Datos del assessment" con lo que escribe el ingeniero. Lo descarga como `Prompt-<SOLUCIÓN>-<Cliente>.md` o `.txt` (mismo contenido), o lo copia.
- La lógica sin interfaz está en `src/js/guia.js`, con pruebas unitarias.
- En el paso 4, además de seleccionar el archivo, el ingeniero puede **pegar el código** que la IA mostró en el chat (Copilot suele entregar el JSON en pantalla y no como archivo). La app extrae el JSON del texto pegado: bloques ```json, texto alrededor, partes numeradas, comas o comentarios sobrantes. Nunca inventa ni completa datos: si el JSON está cortado, lo rechaza y deja copiar el error para la IA.
- Los datos del asistente se guardan solo en el navegador del ingeniero (`localStorage`), como el plan activo.
- Al abrir un JSON válido, la app pasa a **Crear plan de mejora** con la plantilla y el cliente ya cargados. Si hay un plan activo, ofrece guardarlo o respaldarlo antes. Si el JSON no es válido, muestra los errores y permite copiarlos con una indicación para la IA.
- El prompt deja de enviarse aparte a los ingenieros.

## Consecuencias
- **Positivas**: menos errores al llenar el prompt; un solo archivo que distribuir; ciclo de corrección con la IA más corto.
- **Negativas / costos**: un cambio en el prompt requiere una versión nueva de la app. La vista para el cliente, que es una copia de la app, también lleva el prompt; no tiene datos de clientes.
