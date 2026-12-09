# Guía rápida · AppAssessmentsIngenieros

**Para**: los técnicos e ingenieros que hacen los assessments y llevan los planes de mejora de los clientes.

## El proceso
1. **Capturas**: tomas capturas del estado actual de la consola del cliente.
2. **Plan con IA**: le das a la IA las capturas, el prompt y los manuales de mejores prácticas de la solución. Te devuelve el plan en JSON.
3. **App**: cargas el JSON en AppAssessmentsIngenieros y lo revisas.
4. **Cliente**: le envías la **vista para el cliente** (un HTML de solo lectura). El cliente te responde, por correo o en reunión, qué se aplica y qué no.
5. **Seguimiento**: en la app registras la decisión del cliente y lo que aplicas en la consola, y **guardas el plan** en SharePoint.

## Lo que necesitas
- El archivo **`AppAssessmentsIngenieros_vX.Y.Z.html`**, que te envía el administrador. El prompt para la IA ya viene dentro de la app. Si tenías una versión anterior de la app, bórrala y quédate solo con la nueva. Tus datos y la carpeta elegida se conservan.
- **Microsoft Edge o Google Chrome**.
- Los **manuales de mejores prácticas** de tu solución: su URL, la carpeta donde tienes los PDF o los PDF para adjuntar.
- Acceso a una **IA aprobada por Interlan para datos de clientes**. Las capturas tienen información confidencial: no uses herramientas de IA personales ni gratuitas.
- La **carpeta de planes de SharePoint sincronizada** en tu equipo. Se hace una sola vez:
  1. Abre la carpeta de planes en SharePoint, en el navegador.
  2. Pulsa **"⋯" → "Sincronizar"** y acepta abrir OneDrive. No uses "Agregar acceso directo a OneDrive": en esa carpeta falla con "Access is denied".
  3. La carpeta aparece en el Explorador de archivos, bajo el nodo **Interlan** (ícono de edificio).

## 1. Generar el plan con IA: menú **Nuevo assessment**
Abre la app con doble clic y entra a **Nuevo assessment** (si ya tienes un plan activo, está en **Ayuda · Cómo hacer un assessment**). El asistente tiene 4 pasos:

1. **Capturas**: la lista de lo que debes capturar en la consola del cliente. Que el texto se lea completo, sin valores cortados.
2. **Datos**: la solución (por ejemplo `SES` · `Symantec Endpoint Security`), el cliente, la fecha de las capturas y **los manuales que la IA debe consultar**. Cada manual se indica de una de estas formas:

| Forma | Cuándo usarla | Ejemplo |
|---|---|---|
| **URL** | El manual está publicado en internet sin iniciar sesión | `URL: https://techdocs.broadcom.com/…` |
| **Carpeta** | Tienes los PDF en tu equipo o en SharePoint sincronizado **y** la IA puede leer tus archivos (agente de escritorio o de VS Code). Un chat en el navegador no puede | `Carpeta: C:\Users\…\Manuales\SES\` |
| **Adjunto** | En cualquier otro caso. Es la opción más segura | `Adjunto: Best-Practices-SES.pdf` |

3. **Prompt para la IA**: pulsa **Descargar prompt .md** o **Descargar prompt .txt** (el contenido es el mismo; usa .txt si la IA o tu equipo no aceptan .md), o **Copiar prompt**. Sale ya llenado con tus datos. Abre un chat con una **IA aprobada por Interlan para datos de clientes**, adjunta el prompt, las capturas y los manuales marcados como **Adjunto**, y escribe: *"Sigue las instrucciones del archivo adjunto."* Antes de generar el plan, la IA comprueba que puede abrir todos los manuales. Si alguno falla, te pide que lo adjuntes. Si la IA te entrega un archivo, guárdalo como `<SOLUCIÓN>-<Cliente>.json` en la carpeta del cliente: tiene datos del cliente, no lo compartas fuera de Interlan. Si te muestra el código en el chat (Copilot suele hacerlo), no necesitas crear el archivo: cópialo en el paso 4.
4. **Abrir el JSON**: si la IA te mostró el código en el chat, pulsa el botón de copiar del bloque (o copia la respuesta completa, o todas las partes si lo entregó en varias), pégalo en **Pegar el código de la IA** y pulsa **Usar este JSON**. La app extrae el JSON sola. Si te entregó un archivo, pulsa **Seleccionar JSON**. Si es válido, pasas a **Crear plan de mejora** con la plantilla cargada y el cliente escrito. Si no, la app muestra los errores: pulsa **Copiar errores para la IA**, pégalos en el mismo chat y abre el JSON corregido.

Los datos del asistente se guardan en el navegador mientras trabajas. **Empezar otro assessment** los borra.

**Lee el informe** que entrega la IA junto con el JSON:
- **Planes sin dato**: no había captura. Tómala y pídele a la IA que actualice el JSON, o escribe el Actual directamente en la app.
- **Dudas** ("verificar en consola"): confirma el valor en la consola y corrígelo en la app.
- **Manuales que no pudo abrir**: adjúntalos en PDF y pídele que revise de nuevo.

## 2. Crear el plan en la app
1. Abre el HTML de la app con doble clic.
2. Si vienes del asistente, la plantilla y el cliente ya están: solo escribe **tu nombre**. Si no, escribe tu nombre y el cliente, pulsa **Seleccionar plantilla** y elige el JSON que generó la IA.
3. Pulsa **Crear plan** y revisa los planes antes de mostrárselos al cliente.

Solo hay **un plan activo a la vez**. Para pasar a otro cliente, guarda el plan o descarga un respaldo y usa **Nuevo**.

## 3. Enviar la vista al cliente
1. En el plan de mejora, pulsa **Vista para el cliente**. Se descarga `VistaCliente-<Solución>-<Cliente>-<Técnico>-<fecha>.html`.
2. Envíaselo al cliente. Lo abre con doble clic en su navegador, sin instalar nada ni conectarse a internet.
3. El cliente ve el plan igual que tú en modo lectura: Actual y recomendada, prioridad, fase, decisión, aplicado en consola, observaciones y el detalle (+). No puede modificar nada.
4. El cliente te responde, **por correo o en reunión**, qué planes se aplican y cuáles no.

Puedes generar la vista otra vez cuando quieras, por ejemplo para mostrarle el avance. La vista no incluye los planes que eliminaste. Para ver en la app lo mismo que verá el cliente, apaga el **Modo edición**.

## 4. Registrar las decisiones y lo aplicado
Cada fila es un plan de mejora.
- **Actual** (en rojo): cómo está hoy la consola del cliente. Viene en el JSON; si dice "Sin dato en la plantilla" o cambió en la consola, escríbelo. El plan queda marcado **"Actualizado"** y en el detalle (+) ves el valor original y el botón **Volver al valor de la plantilla**.
- **Decisión**: la respuesta del cliente: Pendiente, Aprobado, Diferido o Rechazado. La fecha se registra sola.
- **Aplicado en consola**: aparece cuando la decisión es **Aprobado**. Cuando apliques el cambio en la consola del cliente, marca la casilla **Por aplicar** y pasará a **Aplicado** con la fecha del día. Si la decisión cambia, la casilla se desmarca.
- **Observaciones**: lo que quieras dejar anotado, por ejemplo un ajuste que pidió el cliente.
- En el detalle **(+)** también puedes:
  - **Marcar "No aplica"**, escribiendo el motivo;
  - **Eliminar** un plan;
  - con **Agregar plan**, crear uno que no esté en el JSON. En estos también escribes el Actual.

Todo se guarda solo en el navegador. El indicador "Guardado local" lo confirma.

## 5. Guardar el plan en SharePoint
1. Pulsa **Guardar plan**.
2. La primera vez, elige la carpeta sincronizada y pulsa **Permitir** cuando el navegador lo pida.
3. Se crea un archivo nuevo, por ejemplo `PlanM-SES-ClienteEjemplo-JuanPerez-26112026.json`. Nunca se sobrescribe un archivo anterior: si guardas otra vez el mismo día, se crea `_2`, `_3`…
4. Espera unos minutos a que en el Explorador el archivo pase de 🔄 a ✅. Ahí ya está en SharePoint.

Guarda el plan cada vez que tengas avances.

## Seguir en otro equipo
Pulsa **Retomar** y elige el último `PlanM-….json` guardado. Si la app avisa que el archivo **fue modificado fuera de la app**, revisa con tu líder antes de continuar.

## Si algo falla
| Problema | Qué hacer |
|---|---|
| La app no carga el JSON que generó la IA | Pégale a la IA el mensaje de error de la app y pídele que corrija el JSON. Si sigue fallando, envíaselo al líder técnico. |
| La IA entregó HTML en lugar de JSON | Recuérdale que siga el prompt: solo genera el JSON y el informe. |
| La IA no pudo abrir un manual (URL con inicio de sesión o carpeta que no puede leer) | Adjunta el manual en PDF en el mismo chat. |
| "Este navegador no permite guardar en carpetas" | Usa Edge o Chrome. Mientras tanto, **Solo descargar el archivo** y cópialo a la carpeta sincronizada. |
| "Carpeta sin marcador" | Elegiste una carpeta que no es la de planes. Usa **Cambiar carpeta**. |
| El archivo se queda en 🔄 mucho tiempo | Revisa que OneDrive esté abierto y con tu cuenta de Interlan. |
| "Corrige antes de guardar" | Algún plan está en "No aplica" sin motivo. Escríbelo en Observaciones. |
