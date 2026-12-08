# AppAdmins

Control de planes de mejora en el servidor, para el Jefe de Customer Success, CSM, analistas, administradores de plataforma y auditores (ADR-0031). Se entra con el correo corporativo (@interlan.com.co, que es el usuario) y un código de un solo uso que llega a ese correo, enviado con Microsoft Graph: no hay contraseñas (ADR-0008, ADR-0032, ADR-0034). Lee los `PlanM-….json` que guarda AppTecnicos en la carpeta de SharePoint y guarda el seguimiento en SQLite.

**Estado: v0.5.0, iteraciones 1 a 4 completas.** Falta lo que depende de TI (ver «Producción»).

| Iteración | Contenido | Estado |
|---|---|---|
| 1 | Flask, SQLite, usuarios y roles, login con código, sesión, CSRF y bitácora | ✅ |
| 2 | Vista Control genérica servida por Flask, adaptador `db` contra la API, reglas por rol en el servidor | ✅ |
| 3 | Portafolio por cliente desde los `PlanM` y sincronización | ✅ |
| 4 | Gestión de usuarios por el Jefe, bitácora en pantalla, Microsoft Graph (correo y SharePoint) | ✅ (Graph probado sin red; falta probarlo con las credenciales de TI) |

## Estructura
| Ruta | Contenido |
|---|---|
| `appadmins/__init__.py` | `create_app()`: configuración, blueprints, seguridad |
| `appadmins/config.py` | Configuración desde variables de entorno (ver `.env.example`) |
| `appadmins/db.py`, `esquema.sql` | SQLite (WAL, foreign keys), roles, permisos |
| `appadmins/auth.py` | API de login con código (ADR-0008) |
| `appadmins/seguridad.py` | Sesión, CSRF, permisos, respuestas JSON, cabeceras de seguridad |
| `appadmins/correo.py` | Envío del código: interfaz y proveedor de consola (desarrollo) |
| `appadmins/graph.py` | Microsoft Graph: token de aplicación, reintentos, envío del código y lectura de los PlanM en SharePoint |
| `appadmins/credenciales_windows.py` | Lectura del secreto de Graph en el Administrador de credenciales de Windows |
| `appadmins/usuarios.py` | API de gestión de usuarios (Jefe) |
| `appadmins/auditoria.py` | API de consulta y exportación de la bitácora |
| `appadmins/bitacora.py` | Bitácora de auditoría (solo agregar) |
| `appadmins/cli.py` | Comandos `init-db` y `crear-usuario` |
| `appadmins/control.py` | API de la vista Control por cliente, con alcance por plataforma |
| `appadmins/reglas.py` | Reglas por rol de la vista, comprobadas en el servidor |
| `appadmins/carpeta.py` | Lectura de los `PlanM` de la carpeta: formato (`plan-publicado.schema.json`) e integridad |
| `appadmins/planm.py` | API de clientes nuevos, estado por solución, importación y sincronización |
| `appadmins/importar.py` | Conversión de `PlanM` al modelo de Control y cálculo de diferencias |
| `appadmins/web.py`, `templates/` | Páginas de entrada, clientes y vista Control |
| `appadmins/static/control/` | Vista Control genérica: `nucleo.js`, `app.js`, `control.css`, `logo.js`, `adaptador.js` y tipografías |
| `servir.py` | Servidor de producción con Waitress |
| `pruebas/` | Pruebas con `unittest` |

## Correr en local
Desde la raíz del repositorio, con el `.venv`:
```bash
.venv/Scripts/pip install -r AppAdmins/requirements-dev.txt
cd AppAdmins
../.venv/Scripts/python -m flask --app appadmins init-db
../.venv/Scripts/python -m flask --app appadmins crear-usuario --usuario nombre@interlan.com.co --nombre "Nombre Apellido" --rol jefe
../.venv/Scripts/python -m flask --app appadmins cargar-demo   # opcional: cliente y equipo ficticios
../.venv/Scripts/python -m flask --app appadmins run
```
Abre `http://127.0.0.1:5000`, escribe el correo y pulsa **Enviar código**. En desarrollo el código no se envía por correo: aparece en la consola del servidor como `[SOLO DESARROLLO] Código para …`.

Con `cargar-demo` se crea «Cliente Demo» con SES y ESC (los ejemplos de `shared/plantillas/`) y un equipo ficticio: `ana.analista`, `bruno.analista`, `carla.csm`, `andres.admin` y `aura.auditora`. Sirve para ver cómo trabaja cada rol.

La base de datos queda en `AppAdmins/instance/appadmins.db` (fuera de git). Para otra ruta, usa `APPADMINS_BASE_DATOS`.

## Probar
```bash
.venv/Scripts/python -X utf8 -m unittest discover -s AppAdmins/pruebas -p "test_*.py"
```
Las pruebas de `PlanM` generan muestras con el núcleo real de AppTecnicos (requieren Node.js). Las E2E usan el Chrome instalado (`NAVEGADOR=msedge` para Edge); con `CAPTURAS=<carpeta>`, `test_e2e_planm.py` guarda capturas de la interfaz.

## API (v1)
Todas las respuestas tienen la forma `{"success": true, "data": …}` o `{"success": false, "error": {"codigo", "mensaje"}}`, y devuelven `X-Correlation-Id`. Las peticiones que modifican datos exigen la cabecera `X-CSRF-Token`.

| Método y ruta | Uso |
|---|---|
| `POST /api/v1/codigos-acceso` | Pide un código. Responde `202` igual exista o no el usuario |
| `POST /api/v1/sesiones` | Entra con usuario y código |
| `GET /api/v1/sesiones/actual` | Usuario, rol, permisos y token CSRF de la sesión |
| `DELETE /api/v1/sesiones/actual` | Sale |
| `GET /api/v1/clientes` | Clientes del alcance del usuario |
| `GET /api/v1/clientes/<cliente>/control` | Control del cliente: `platforms`, `plans`, `reviews`, `acts`, `audit`, `meta`. Admite `If-None-Match` (ETag) |
| `PUT /api/v1/clientes/<cliente>/control/<colección>/<id>` | Crea o reemplaza un documento. `403` con el motivo si la regla no lo permite |
| `DELETE /api/v1/clientes/<cliente>/control/<colección>/<id>` | Elimina un documento (actividades propias; el resto, solo la jefatura; el historial nunca) |
| `GET /api/v1/carpeta` | Clientes nuevos de la carpeta y archivos con error (Jefe) |
| `POST /api/v1/clientes` | Crea un cliente desde la carpeta e importa sus soluciones (Jefe) |
| `GET /api/v1/clientes/<cliente>/planm` | Estado de los `PlanM` por solución |
| `POST /api/v1/clientes/<cliente>/plataformas` | Importa una solución nueva (Jefe) |
| `GET /api/v1/clientes/<cliente>/plataformas/<p>/sincronizacion` | Cambios del `PlanM` más reciente |
| `POST /api/v1/clientes/<cliente>/plataformas/<p>/sincronizacion` | Aplica los cambios elegidos (Administrador de la plataforma o Jefe) |
| `GET /salud` | Comprobación del servicio y la base de datos |

## Seguridad implementada (ADR-0008)
- Código de 6 caracteres sin caracteres ambiguos, generado con `secrets`; se guarda solo su HMAC-SHA256. Vence a los 5 minutos y sirve una vez; pedir otro invalida el anterior.
- Máximo 5 intentos por código; después se invalida y el usuario queda bloqueado 5 minutos, con bloqueo progresivo (10, 20… hasta 24 h).
- Límites de envío: 1 código cada 60 s y 5 por hora por usuario; 20 solicitudes por hora por IP.
- Mismo mensaje exista o no el usuario.
- Cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción; sesión nueva al entrar; vence a los 30 minutos sin uso y a las 10 horas.
- CSP sin scripts en línea, `X-Frame-Options: DENY`, `nosniff`, `no-store` en la API y HSTS con cookie segura.
- Producción no arranca sin `APPADMINS_SECRET_KEY` y `APPADMINS_CODIGO_KEY`, ni con el envío por consola.
- La bitácora no se puede modificar ni borrar (triggers de SQLite) y nunca guarda códigos.

## Usuarios y bitácora
- **Usuarios** (`/usuarios`, permiso `usuarios.gestionar`): solo el Jefe y el **Administrador de AppAdmins** (rol que solo gestiona usuarios y no ve clientes, planes ni bitácora, ADR-0032) crean usuarios. crear, cambiar nombre, correo, rol y estado, desbloquear y excepciones a los permisos del rol (conceder o quitar; quitar prevalece).
  - El usuario es el correo corporativo y no se cambia; solo se aceptan correos de `APPADMINS_DOMINIOS_USUARIO` (por defecto `interlan.com.co`).
  - Cambiar el nombre actualiza las asignaciones y los registros de la persona en la vista Control.
  - Cambiar el rol o desactivar a alguien con plataformas asignadas se bloquea hasta reasignarlas, para que la vista no quede inconsistente.
  - Nadie puede cambiar su propio rol, desactivarse ni quitarse la gestión de usuarios, y siempre queda al menos un Jefe activo.
  - El comando `crear-usuario` queda solo para el primer Jefe o Administrador de AppAdmins.
- **Bitácora** (`/bitacora`, permiso `auditoria.ver`, Jefe y Auditor): filtros por fechas, usuario, acción y referencia; 50 registros por página; detalle con los valores de antes y después; exportación a CSV (hasta 10 000 filas, queda registrada).

## PlanM: portafolio por cliente y sincronización
Configura `APPADMINS_CARPETA_PLANES` con la ruta de la carpeta de planes sincronizada con OneDrive en el servidor. AppAdmins solo lee los archivos: nunca los modifica.

- **Lectura:** cada `PlanM-*.json` se valida contra `shared/esquemas/plan-publicado.schema.json` y su firma de integridad (la misma de AppTecnicos). Los archivos con error se muestran con el motivo y no se usan.
- **Clientes:** los `PlanM` se agrupan por el nombre del cliente sin tildes, mayúsculas ni signos (así «Cliente Ñandú» y «CLIENTE ÑANDU» son el mismo). En la página de inicio, el Jefe ve los clientes nuevos de la carpeta, escribe nombre y sigla y asigna analista, administrador y CSM a cada solución. Se sugiere como analista al ingeniero que guardó el `PlanM` si es un usuario con ese rol.
- **Importación:** cada solución se crea como plataforma con los planes del `PlanM` más reciente. No se importan los planes «No aplica» ni los eliminados. La decisión del cliente y sus fechas se conservan; las observaciones del ingeniero quedan en las notas.
- **Sincronización:** cuando llega un `PlanM` más reciente, «Datos y equipo» muestra «Hay un PlanM nuevo». El administrador de la plataforma (o el Jefe) revisa los cambios y aplica:
  - planes nuevos: se agregan por programar;
  - decisiones del cliente distintas: elige cuáles aplica y escribe la referencia del acta o del correo;
  - textos actualizados por el ingeniero: opcional;
  - aplicados en consola y planes retirados: solo se informan.

  Nunca cambia el seguimiento (estados, pasos, fechas, horas, revisiones). Si llega otro `PlanM` mientras revisa, el servidor responde `409` y pide revisar de nuevo.
- **Soluciones nuevas** de un cliente existente: el Jefe las importa desde «Datos y equipo».
- Cada importación y sincronización queda en el historial de la vista, en la bitácora y en la tabla `planm_importado`.

## Vista Control
- Los archivos de `static/control/` son la **fuente**: se generaron una vez desde la vista de referencia (fuera de git) quitando el cliente, las personas, el catálogo, el escenario de demostración y el login, y desde ahora se editan aquí. `pruebas/test_vista_generica.py` falla si aparece un término de la lista local de clientes.
- `adaptador.js` reemplaza el bloque de datos incrustado y el almacén de la vista: recibe el arranque del servidor y envía cada escritura a la API. Consulta los cambios del equipo cada 15 s y al volver a la pestaña.
- **El servidor vuelve a comprobar cada regla** de la vista (`reglas.py`): quién registra la decisión del cliente, quién verifica, separación de funciones, etapas y QA por responsable, revisiones, horas propias, ajustes de la jefatura y transiciones de estado. El Auditor es de solo lectura. Si una regla de `app.js` cambia, hay que cambiarla también en `reglas.py`.
- **Alcance:** Jefe y Auditor ven todo; CSM, Analista y Administrador de la plataforma solo las plataformas donde están asignados. Las personas se identifican por su nombre, que es único.
- La página de la vista permite estilos en línea (los usa la vista) pero ningún script en línea ni `eval`.

## Producción
Servidor: `python AppAdmins/servir.py` (Waitress) detrás del reverse proxy con TLS y `APPADMINS_DETRAS_DE_PROXY=1`. Variables en `.env.example`. La app no arranca en producción sin claves, con el correo por consola o con Graph incompleto.

### Qué pedir a TI (una sola solicitud)
1. **Servidor Windows** (ADR-0033), con una cuenta de servicio dedicada, el reverse proxy con TLS y el registro de Waitress como servicio.
2. **Registro de la aplicación en Microsoft Entra** (un solo inquilino), con un **secreto de cliente** (y su fecha de vencimiento):
   - permiso de aplicación `Mail.Send`, **limitado al buzón remitente** con RBAC for Applications de Exchange Online (ADR-0010);
   - permiso de aplicación `Sites.Selected`, con acceso de **solo lectura** concedido sobre el sitio de la carpeta de planes (ADR-0015).
3. **Buzón remitente** para los códigos (por ejemplo `no-reply-planes@…`).
4. **Ids de SharePoint**: sitio (`host,guid,guid`), biblioteca (drive) y ruta de la carpeta de planes.
5. **Permiso de solo agregar** para el grupo de técnicos en la carpeta (ADR-0015, pendiente desde la prueba de AppTecnicos).

Con eso:
1. Con la **misma cuenta de Windows que ejecuta el servicio**, guarda el secreto: `flask --app appadmins guardar-secreto-graph`. Queda en el Administrador de credenciales como `AppAdmins/Graph`; el comando lo pide oculto y no queda en el historial (no uses `cmdkey /pass:`).
2. Configura `APPADMINS_CORREO=graph`, `APPADMINS_FUENTE=graph`, `APPADMINS_GRAPH_TENANT_ID`, `APPADMINS_GRAPH_CLIENT_ID`, `APPADMINS_GRAPH_SECRETO_WINCRED=AppAdmins/Graph`, `APPADMINS_CORREO_REMITENTE` y `APPADMINS_SP_*`.
3. Antes de que venza el secreto en Entra, crea uno nuevo y vuelve a guardarlo con el mismo comando.

Si la credencial no existe para esa cuenta, la app no arranca y lo indica. Graph está probado con respuestas simuladas (reintentos, `Retry-After`, paginación, caché por `eTag`); la primera prueba real se hace con esas credenciales.
