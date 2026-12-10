# Cambios de AppAdmins

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versiones: SemVer, tags `admins-vX.Y.Z` (ADR-0009).

## [0.7.0] - sin publicar
### Cambiado
- **Mis clientes**, la página de inicio, pensada para las CSM:
  - buscador de clientes y soluciones, sin importar tildes ni mayúsculas;
  - un botón por solución, que abre directo esa plataforma y muestra sus planes y cuántos están aprobados;
  - avisos de «Por importar» y de «PlanM nuevo». El Administrador importa desde ahí mismo o va a «Ver cambios»; la CSM ve que lo hace el Administrador.
- Dos roles (ADR-0038):
  - **Administrador**: gestiona usuarios, ve la bitácora, ve y edita todos los clientes, e importa y sincroniza los PlanM.
  - **CSM**: consulta y exporta los assessments y planes de los clientes que le asigna el Administrador. No modifica nada.
- Crear un cliente desde la carpeta ya no pide analista, administrador y CSM por solución. Se marcan, si se quiere, las CSM que lo consultan.
- En **Usuarios**, cada CSM tiene la lista de clientes que consulta (`PUT /api/v1/usuarios/<id>/clientes`).
- La vista Control ya no tiene el cuadro "Asignaciones por plataforma". Para la CSM no muestra botones de cambio.
- En la vista Control, el enlace de arriba para volver a la lista de clientes dice **Mis clientes**. Antes mostraba el nombre del cliente.
- La tarjeta de cada plataforma ya no muestra Analista, Administrador y CSM, y la guía ya no muestra la «Asignación vigente»: con dos roles esos nombres no controlan nada. En la dedicación, cada persona aparece con su rol real.

### Documentación
- README: «Arranque con un clic» (script y acceso directo **AppAssessments**) y «Actualizar el servidor» (copia de la base, zip de `main`, arranque y vuelta atrás).

### Migración
- Al iniciar con una base anterior (esquema 1 → 2), el cambio es automático:
  - Jefe y Administrador de AppAdmins pasan a Administrador.
  - Analista, Administrador de la plataforma y Auditor quedan desactivados (no se borran).
  - Cada CSM queda asignada a los clientes donde era la CSM de alguna plataforma.
  - Todo queda en la bitácora.
- **Copie la base de datos antes de actualizar.**

## [0.6.1] - sin publicar
### Cambiado
- La vista Control tiene el botón **Salir** arriba, junto al nombre del cliente; antes solo estaba al final del menú lateral.
- Al entrar basta escribir lo que va antes de la arroba: la página muestra fijo `@interlan.com.co` (el primer dominio de `APPADMINS_DOMINIOS_USUARIO`) y el servidor completa el correo. Si se escribe el correo completo, también funciona.

### Corregido
- El inicio tiene el botón «Volver a leer la carpeta» y muestra la hora de la última lectura, para ver los PlanM nuevos sin salir de la app.
- Ninguna página se guarda en el navegador (`Cache-Control: no-store`), solo los archivos estáticos: al volver a una página se ve la carpeta actualizada.
- Si la carpeta no tiene ningún PlanM válido, el inicio lo dice en lugar de «todos los PlanM pertenecen a clientes ya creados»; el aviso de carpeta sin configurar menciona también las variables de SharePoint.

### Documentación
- README: guía de producción con lo probado en el servidor (aplicación de Entra para correo y SharePoint, permiso `Sites.Selected` sobre el sitio, guardar el secreto, ids de SharePoint, arranque y pruebas con un solo buzón) y lo pendiente.
- ADR-0035: piloto por HTTP en la red interna; HTTPS y nombre DNS al final.

## [0.6.0] - sin publicar
### Cambiado
- El usuario es el correo corporativo (@interlan.com.co por defecto, `APPADMINS_DOMINIOS_USUARIO`) y el código llega a ese correo; ya no hay un campo de correo aparte y el correo no se cambia (ADR-0034).
- La página de entrada pide el correo.

## [0.5.0] - sin publicar
### Agregado
- Rol **Administrador de AppAdmins**: solo gestiona usuarios y permisos; no ve clientes, planes ni bitácora. El Jefe conserva también la gestión de usuarios (ADR-0032).
- El secreto de la aplicación de Entra se lee del Administrador de credenciales de Windows (`APPADMINS_GRAPH_SECRETO_WINCRED`), y el comando `guardar-secreto-graph` lo guarda sin dejarlo en el historial de la consola.

## [0.4.0] - sin publicar
### Agregado
- Página de usuarios para la jefatura: crear, editar nombre, correo, rol y estado, desbloquear y excepciones de permisos. Cambiar el nombre actualiza la vista Control; cambiar el rol o desactivar exige reasignar antes sus plataformas; siempre queda un Jefe activo.
- Página de bitácora para Jefe y Auditor, con filtros, páginas y exportación a CSV.
- Microsoft Graph: envío del código desde el buzón remitente (`Mail.Send`) y lectura de los PlanM en SharePoint (`Sites.Selected`), con certificado o secreto, timeout de 10 s y reintentos ante 429 y 5xx.
- Si el envío del código falla, la respuesta al usuario no cambia y el error queda en la bitácora.
### Cambiado
- El Jefe y el Auditor ven siempre la página de inicio (con accesos a usuarios y bitácora), aunque tengan un solo cliente.

## [0.3.0] - sin publicar
### Agregado
- Lectura de los PlanM de la carpeta de planes (`APPADMINS_CARPETA_PLANES`), con validación del formato y de la firma de integridad; los archivos con error se informan y no se usan.
- El Jefe crea los clientes desde la carpeta y asigna el equipo de cada solución; las soluciones se importan como plataformas con los planes del PlanM más reciente.
- Sincronización con un PlanM nuevo: planes nuevos, decisiones del cliente elegidas por el administrador de la plataforma con referencia del acta, textos actualizados opcionales; aplicados en consola y planes retirados se informan. El seguimiento no se modifica.
- Tarjeta «Planes de los ingenieros (PlanM)» en «Datos y equipo», en lugar de la carga manual del JSON del dashboard de assessment.
- Importación de soluciones nuevas de un cliente existente.

## [0.2.0] - sin publicar
### Agregado
- Vista Control de planes de mejora, genérica y sin datos de clientes, servida por Flask para cada cliente, con las 11 vistas (portafolio, plataformas, planes, revisiones, tablero, cronograma, bitácora, dedicación, informe de jefatura, datos y guía).
- Lista de clientes según el alcance del usuario.
- API de la vista Control con alcance por plataforma asignada, ETag y bitácora de cada cambio con los valores de antes y después.
- Reglas por rol de la vista comprobadas en el servidor, incluida la separación de funciones y las transiciones de estado; el Auditor es de solo lectura.
- Comando `cargar-demo` con un cliente y un equipo ficticios.
### Cambiado
- Los nombres de los usuarios son únicos: identifican a las personas en las asignaciones de la vista.

## [0.1.0] - sin publicar
### Agregado
- Aplicación Flask con configuración por variables de entorno; producción no arranca sin claves ni con el envío de códigos por consola.
- Base SQLite con roles (Jefe de Customer Success, CSM, Analista, Administrador de la plataforma, Auditor), permisos por rol con excepciones por usuario y bitácora que no se puede modificar ni borrar (ADR-0016, ADR-0031).
- Login con usuario y código de 6 caracteres por correo: vigencia de 5 minutos, un solo uso, 5 intentos, bloqueo progresivo, límites de envío por usuario e IP y mismo mensaje exista o no el usuario (ADR-0008). En desarrollo el código aparece en la consola.
- Sesión con cookie segura, vencimiento por inactividad y duración máxima, CSRF en las escrituras, cabeceras de seguridad y `X-Correlation-Id`.
- Comandos `init-db` y `crear-usuario`, y `servir.py` con Waitress.
