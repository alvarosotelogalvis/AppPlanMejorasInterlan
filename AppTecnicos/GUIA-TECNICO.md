# Guía rápida · AppAssessmentsIngenieros

**Para**: los técnicos e ingenieros que hacen los assessments y llevan los planes de mejora de los clientes.

## El proceso
1. **Capturas**: tomas capturas del estado actual de la consola del cliente.
2. **Plan con IA**: le das a la IA las capturas, el prompt y los manuales de mejores prácticas de la solución. Te devuelve el plan en JSON.
3. **App**: cargas el JSON en AppAssessmentsIngenieros y lo revisas.
4. **Cliente**: le envías la **vista para el cliente** (un HTML de solo lectura). El cliente te responde, por correo o en reunión, qué se aplica y qué no.
5. **Seguimiento**: en la app registras la decisión del cliente y lo que aplicas en la consola, y **guardas el plan** en SharePoint.

## Lo que necesitas
- El archivo **`AppAssessmentsIngenieros_vX.Y.Z.html`** y el prompt **`generar-plantilla-desde-capturas.md`**, que te envía el administrador. Si tenías una versión anterior de la app, bórrala y quédate solo con la nueva. Tus datos y la carpeta elegida se conservan.
- **Microsoft Edge o Google Chrome**.
- Los **manuales de mejores prácticas** de tu solución: su URL, la carpeta donde tienes los PDF o los PDF para adjuntar.
- Acceso a una **IA aprobada por Interlan para datos de clientes**. Las capturas tienen información confidencial: no uses herramientas de IA personales ni gratuitas.
- La **carpeta de planes de SharePoint sincronizada** en tu equipo. Se hace una sola vez:
  1. Abre la carpeta de planes en SharePoint, en el navegador.
  2. Pulsa **"⋯" → "Sincronizar"** y acepta abrir OneDrive. No uses "Agregar acceso directo a OneDrive": en esa carpeta falla con "Access is denied".
  3. La carpeta aparece en el Explorador de archivos, bajo el nodo **Interlan** (ícono de edificio).

## 1. Generar el plan con IA
1. **Toma las capturas** de la consola del cliente: políticas, configuración, cobertura de agentes, cuentas de administración, integraciones… Que el texto se lea completo, sin valores cortados.
2. **Haz una copia del prompt** y llena la sección **"Datos del assessment"**:
   - la solución (por ejemplo `SES · Symantec Endpoint Security`);
   - el cliente y la fecha de las capturas;
   - **los manuales que la IA debe consultar**, uno por línea, con su nombre, versión y dónde está:

     | Forma | Cuándo usarla | Ejemplo |
     |---|---|---|
     | **URL** | El manual está publicado en internet sin iniciar sesión | `URL: https://techdocs.broadcom.com/…` |
     | **Carpeta** | Tienes los PDF en tu equipo o en SharePoint sincronizado **y** la IA puede leer tus archivos (agente de escritorio o de VS Code). Un chat en el navegador no puede | `Carpeta: C:\Users\…\Manuales\SES\` |
     | **Adjunto** | En cualquier otro caso. Es la opción más segura | `Adjunto: Best-Practices-SES.pdf` |

3. **Abre un chat con la IA** y adjunta la copia del prompt, las capturas y los manuales que indicaste como **Adjunto**.
4. **Escribe**: *"Sigue las instrucciones del archivo adjunto."* Antes de generar el plan, la IA comprueba que puede abrir todos los manuales. Si alguno falla, te pide que lo adjuntes en el chat.
5. **Guarda el JSON** que te entrega como `<SOLUCIÓN>-<Cliente>.json` en la carpeta del cliente. Tiene datos del cliente: no lo compartas fuera de Interlan.
6. **Lee el informe** que entrega la IA junto con el JSON:
   - **Planes sin dato**: no había captura. Tómala y pídele a la IA que actualice el JSON, o escribe el Actual directamente en la app.
   - **Dudas** ("verificar en consola"): confirma el valor en la consola y corrígelo en la app.
   - **Manuales que no pudo abrir**: adjúntalos en PDF y pídele que revise de nuevo.

Si la app no carga el archivo, muestra el motivo. Cópialo, pégaselo a la IA en el mismo chat y pídele que corrija el JSON.

## 2. Crear el plan en la app
1. Abre el HTML de la app con doble clic.
2. Escribe **tu nombre** y el **cliente**, pulsa **Seleccionar plantilla** y elige el JSON que generó la IA.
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
