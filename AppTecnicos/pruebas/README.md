# Prueba de concepto — publicar en la carpeta de SharePoint (ADR-0015)

Página independiente (no modifica la vista SES) para validar que un HTML abierto localmente puede escribir planes de mejora en una carpeta de SharePoint sincronizada con OneDrive.

## Cómo probar
1. Ten a mano una carpeta sincronizada de OneDrive o SharePoint. Para la prueba sirve una carpeta propia, por ejemplo `OneDrive - Interlan\PruebaPlanesMejora`.
2. Abre `prueba-carpeta-sharepoint.html` con **doble clic** en **Microsoft Edge o Google Chrome**: debe abrirse como `file://`, que es como lo usarán los técnicos.
3. Pulsa **Elegir carpeta de SharePoint**, selecciona la carpeta y acepta el permiso de edición.
4. Pulsa **Crear marcador de prueba**. En producción, este archivo lo crea TI.
5. Llena técnico, cliente y solución, y pulsa **Publicar archivo de prueba** dos veces.
6. Revisa el Explorador (ícono de OneDrive) y luego la carpeta en SharePoint web.
7. Cierra el navegador, vuelve a abrir la página y publica otra vez (prueba de "recordar carpeta").
8. Pulsa **Copiar resultados** y comparte el texto.

## Qué verificar
La lista "Qué verificar" está al final de la página. El punto 6, que requiere el permiso de "solo agregar", se hace con TI sobre la carpeta definitiva.
