# Guía rápida · AppPlanesDeMejora

**Para**: los técnicos y administradores de solución que llenan los planes de mejora de los clientes.

## Lo que necesitas
- El archivo **`AppPlanesDeMejora_vX.Y.Z.html`**, que te envía el administrador. Si tenías una versión anterior, bórrala y quédate solo con la nueva. Tus datos y la carpeta elegida se conservan.
- **Microsoft Edge o Google Chrome**.
- La **plantilla JSON del cliente** para tu solución (por ejemplo `SES-<Cliente>.json`), que te entrega el líder técnico. Trae los planes y el valor **Actual** de cada uno. También puedes usar la plantilla base de la solución, sin valores Actual.
- La **carpeta de planes de SharePoint sincronizada** en tu equipo. Se hace una sola vez:
  1. Abre la carpeta de planes en SharePoint, en el navegador.
  2. Pulsa **"⋯" → "Sincronizar"** y acepta abrir OneDrive. No uses "Agregar acceso directo a OneDrive": en esa carpeta falla con "Access is denied".
  3. La carpeta aparece en el Explorador de archivos, bajo el nodo **Interlan** (ícono de edificio).

## Crear un plan
1. Abre el HTML con doble clic.
2. Escribe **tu nombre** y el **cliente**, y pulsa **Seleccionar plantilla** para elegir la de tu solución.
3. Pulsa **Crear plan**.

Solo hay **un plan activo a la vez**. Para pasar a otro cliente, publica o descarga un respaldo y usa **Nuevo**.

## Llenar el plan
Cada fila es un plan de mejora.
- **Actual** (en rojo): cómo está hoy la consola del cliente. Viene en la plantilla; si dice "Sin dato en la plantilla" o cambió en la consola, escríbelo. El plan queda marcado **"Actualizado"** y en el detalle (+) ves el valor de la plantilla y el botón **Volver al valor de la plantilla**.
- **Decisión**: Pendiente, Aprobado, Diferido o Rechazado. La fecha se registra sola.
- **Aplicado en consola**: aparece cuando la decisión es **Aprobado**. Cuando apliques el cambio en la consola del cliente, marca la casilla **Por aplicar** y pasará a **Aplicado** con la fecha del día. Si la decisión cambia, la casilla se desmarca.
- **Observaciones**: lo que quieras dejar anotado.
- En el detalle **(+)** también puedes:
  - **Marcar "No aplica"**, escribiendo el motivo;
  - **Eliminar** un plan;
  - con **Agregar plan**, crear uno que no esté en la plantilla. En estos también escribes el Actual.

Todo se guarda solo en el navegador. El indicador "Guardado local" lo confirma.

## Publicar
1. Pulsa **Publicar**.
2. La primera vez, elige la carpeta sincronizada y pulsa **Permitir** cuando el navegador lo pida.
3. Se crea un archivo nuevo, por ejemplo `PlanM-SES-Bancolombia-JuanPerez-26112026.json`. Nunca se sobrescribe un archivo anterior: si publicas otra vez el mismo día, se crea `_2`, `_3`…
4. Espera unos minutos a que en el Explorador el archivo pase de 🔄 a ✅. Ahí ya está en SharePoint.

Publica cada vez que tengas avances.

## Seguir en otro equipo
Pulsa **Retomar** y elige el último `PlanM-….json` publicado. Si la app avisa que el archivo **fue modificado fuera de la app**, revisa con tu líder antes de continuar.

## Si algo falla
| Problema | Qué hacer |
|---|---|
| "Este navegador no permite guardar en carpetas" | Usa Edge o Chrome. Mientras tanto, **Solo descargar el archivo** y cópialo a la carpeta sincronizada. |
| "Carpeta sin marcador" | Elegiste una carpeta que no es la de planes. Usa **Cambiar carpeta**. |
| El archivo se queda en 🔄 mucho tiempo | Revisa que OneDrive esté abierto y con tu cuenta de Interlan. |
| "Corrige antes de publicar" | Algún plan está en "No aplica" sin motivo. Escríbelo en Observaciones. |
