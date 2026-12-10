# AppAdmins

Control de planes de mejora en el servidor, con dos roles: el **Administrador**, que gestiona usuarios y ve y edita todos los clientes, y las **CSM**, que consultan los clientes que se les asignan (ADR-0031, ADR-0038). Se entra con el correo corporativo (@interlan.com.co, que es el usuario) y un código de un solo uso que llega a ese correo, enviado con Microsoft Graph: no hay contraseñas (ADR-0008, ADR-0032, ADR-0034). Lee los `PlanM-….json` que guarda AppTecnicos en la carpeta de SharePoint y guarda el seguimiento en SQLite.

**Estado: v0.7.0 (sin publicar; dos roles, ADR-0038). v0.6.1 iteraciones 1 a 4 completas y probadas en el servidor con Microsoft Graph real.** Falta el despliegue definitivo (ver «Producción»).

| Iteración | Contenido | Estado |
|---|---|---|
| 1 | Flask, SQLite, usuarios y roles, login con código, sesión, CSRF y bitácora | ✅ |
| 2 | Vista Control genérica servida por Flask, adaptador `db` contra la API, reglas por rol en el servidor | ✅ |
| 3 | Portafolio por cliente desde los `PlanM` y sincronización | ✅ |
| 4 | Gestión de usuarios por el Administrador, bitácora en pantalla, Microsoft Graph (correo y SharePoint) | ✅ (Graph probado en el servidor el 2026-12-09) |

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
| `appadmins/usuarios.py` | API de gestión de usuarios y clientes de cada CSM (Administrador) |
| `appadmins/auditoria.py` | API de consulta y exportación de la bitácora |
| `appadmins/bitacora.py` | Bitácora de auditoría (solo agregar) |
| `appadmins/cli.py` | Comandos `init-db`, `crear-usuario`, `guardar-secreto-graph` y `cargar-demo` |
| `appadmins/control.py` | API de la vista Control por cliente, con alcance por cliente (todos para el Administrador; los asignados para la CSM) |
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
../.venv/Scripts/python -m flask --app appadmins crear-usuario --usuario nombre@interlan.com.co --nombre "Nombre Apellido" --rol administrador
../.venv/Scripts/python -m flask --app appadmins cargar-demo   # opcional: cliente y equipo ficticios
../.venv/Scripts/python -m flask --app appadmins run
```
Abre `http://127.0.0.1:5000`, escribe tu usuario de correo (lo que va antes de `@interlan.com.co`, que la página completa sola) y pulsa **Enviar código**. En desarrollo el código no se envía por correo: aparece en la consola del servidor como `[SOLO DESARROLLO] Código para …`.

Con `cargar-demo` se crea «Cliente Demo» con SES y ESC (los ejemplos de `shared/plantillas/`) y un equipo ficticio: `andres.admin` (Administrador), `carla.csm` (CSM asignada al demo) y `diana.csm` (CSM sin clientes). Sirve para ver cómo trabaja cada rol.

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
| `DELETE /api/v1/clientes/<cliente>/control/<colección>/<id>` | Elimina un documento (solo el Administrador; el historial nunca) |
| `GET /api/v1/carpeta` | Clientes nuevos de la carpeta y archivos con error (Administrador) |
| `POST /api/v1/clientes` | Crea un cliente desde la carpeta, importa sus soluciones y asigna las CSM opcionales (`csms`: ids de usuario) (Administrador) |
| `GET /api/v1/clientes/<cliente>/planm` | Estado de los `PlanM` por solución |
| `POST /api/v1/clientes/<cliente>/plataformas` | Importa una solución nueva (Administrador) |
| `GET /api/v1/clientes/<cliente>/plataformas/<p>/sincronizacion` | Cambios del `PlanM` más reciente |
| `POST /api/v1/clientes/<cliente>/plataformas/<p>/sincronizacion` | Aplica los cambios elegidos (Administrador) |
| `GET /salud` | Comprobación del servicio y la base de datos |

## Seguridad implementada (ADR-0008)
- Código de 6 caracteres sin caracteres ambiguos, generado con `secrets`; se guarda solo su HMAC-SHA256. Vence a los 5 minutos y sirve una vez; pedir otro invalida el anterior.
- Máximo 5 intentos por código; después se invalida y el usuario queda bloqueado 5 minutos, con bloqueo progresivo (10, 20… hasta 24 h).
- Límites de envío: 1 código cada 60 s y 5 por hora por usuario; 20 solicitudes por hora por IP.
- Mismo mensaje exista o no el usuario.
- Cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción; sesión nueva al entrar; vence a los 30 minutos sin uso y a las 10 horas.
- CSP sin scripts en línea, `X-Frame-Options: DENY`, `nosniff`, HSTS con cookie segura y `Cache-Control: no-store` en todas las páginas y la API (solo los archivos estáticos se guardan en el navegador).
- Producción no arranca sin `APPADMINS_SECRET_KEY` y `APPADMINS_CODIGO_KEY`, ni con el envío por consola.
- La bitácora no se puede modificar ni borrar (triggers de SQLite) y nunca guarda códigos.

## Usuarios y bitácora
- **Usuarios** (`/usuarios`, permiso `usuarios.gestionar`, solo el Administrador): crear, cambiar nombre, rol y estado, desbloquear, excepciones a los permisos del rol (conceder o quitar; quitar prevalece) y **clientes que consulta cada CSM** (`PUT /api/v1/usuarios/<id>/clientes`).
  - El usuario es el correo corporativo y no se cambia; solo se aceptan correos de `APPADMINS_DOMINIOS_USUARIO` (por defecto `interlan.com.co`).
  - Cambiar el nombre actualiza los registros de la persona en la vista Control.
  - Al pasar una CSM a Administrador se le quitan las asignaciones: el Administrador ve todos los clientes.
  - Nadie puede cambiar su propio rol, desactivarse ni quitarse la gestión de usuarios, y siempre queda al menos un Administrador activo.
  - El comando `crear-usuario` queda solo para el primer Administrador.
- **Bitácora** (`/bitacora`, permiso `auditoria.ver`, Administrador): filtros por fechas, usuario, acción y referencia; 50 registros por página; detalle con los valores de antes y después; exportación a CSV (hasta 10 000 filas, queda registrada).

## PlanM: portafolio por cliente y sincronización
AppAdmins lee la carpeta de planes de SharePoint con Microsoft Graph (`APPADMINS_FUENTE=graph` y `APPADMINS_SP_*`, ver «Producción») o, en desarrollo, una carpeta local (`APPADMINS_CARPETA_PLANES`). Solo lee los archivos: nunca los modifica.

- **Mis clientes (inicio):** buscador y, por cliente, un botón por solución que abre esa plataforma en la vista Control (`/clientes/<cliente>#plataforma/<p>`), con sus planes y aprobados. Las soluciones por importar y los PlanM nuevos aparecen ahí: el Administrador importa con un clic o abre «Ver cambios»; la CSM solo ve el aviso. Si la carpeta no se puede leer, la lista se muestra sin avisos.
- **Inicio del Administrador:** la sección «En la carpeta de planes» se lee cada vez que se abre la página; el botón **Volver a leer la carpeta** la actualiza y muestra la hora de la lectura. Si no hay ningún `PlanM` válido, lo dice.

- **Lectura:** cada `PlanM-*.json` se valida contra `shared/esquemas/plan-publicado.schema.json` y su firma de integridad (la misma de AppTecnicos). Los archivos con error se muestran con el motivo y no se usan.
- **Clientes:** los `PlanM` se agrupan por el nombre del cliente sin tildes, mayúsculas ni signos (así «Cliente Ñandú» y «CLIENTE ÑANDU» son el mismo). En la página de inicio, el Administrador ve los clientes nuevos de la carpeta, escribe nombre y sigla y marca, si quiere, las CSM que lo consultan (también se asignan después en **Usuarios**).
- **Importación:** cada solución se crea como plataforma con los planes del `PlanM` más reciente. No se importan los planes «No aplica» ni los eliminados. La decisión del cliente y sus fechas se conservan; las observaciones del ingeniero quedan en las notas.
- **Sincronización:** cuando llega un `PlanM` más reciente, «Datos y equipo» muestra «Hay un PlanM nuevo». El Administrador revisa los cambios y aplica:
  - planes nuevos: se agregan por programar;
  - decisiones del cliente distintas: elige cuáles aplica y escribe la referencia del acta o del correo;
  - textos actualizados por el ingeniero: opcional;
  - aplicados en consola y planes retirados: solo se informan.

  Nunca cambia el seguimiento (estados, pasos, fechas, horas, revisiones). Si llega otro `PlanM` mientras revisa, el servidor responde `409` y pide revisar de nuevo.
- **Soluciones nuevas** de un cliente existente: el Administrador las importa desde «Datos y equipo».
- Cada importación y sincronización queda en el historial de la vista, en la bitácora y en la tabla `planm_importado`.

## Vista Control
- Los archivos de `static/control/` son la **fuente**: se generaron una vez desde la vista de referencia (fuera de git) quitando el cliente, las personas, el catálogo, el escenario de demostración y el login, y desde ahora se editan aquí. `pruebas/test_vista_generica.py` falla si aparece un término de la lista local de clientes.
- `adaptador.js` reemplaza el bloque de datos incrustado y el almacén de la vista: recibe el arranque del servidor y envía cada escritura a la API. Consulta los cambios del equipo cada 15 s y al volver a la pestaña.
- **El servidor vuelve a comprobar cada regla** de la vista (`reglas.py`): quién registra la decisión del cliente, quién verifica, separación de funciones, etapas y QA por responsable, revisiones, horas propias, ajustes y transiciones de estado. La CSM es de solo lectura: el servidor rechaza cualquier cambio suyo. Si una regla de `app.js` cambia, hay que cambiarla también en `reglas.py`.
- **Alcance:** el Administrador ve todo; la CSM, solo los clientes que tiene asignados. Las personas se identifican por su nombre, que es único. Los campos `analyst`, `csm` y `admin` de cada plataforma siguen en los datos (la vista los usa) y al importar se llenan con el Administrador que importa (ADR-0038).
- La página de la vista permite estilos en línea (los usa la vista) pero ningún script en línea ni `eval`.
- **Salir** está arriba, junto al nombre del cliente (que vuelve al inicio), y también al final del menú lateral.

## Producción
Estado (2026-12-09): AppAdmins corre en el servidor Windows (ADR-0033) con Microsoft Graph real: el código de acceso llega por correo y los `PlanM` se leen de la carpeta de SharePoint. El primer cliente se importó de punta a punta desde un plan guardado con AppPlanesDeMejora (hoy AppAssessmentsIngenieros). Por ahora se abre solo desde el propio servidor (`http://127.0.0.1:8080`); el piloto en la red interna va por HTTP (ADR-0035), y el reverse proxy con TLS y el nombre DNS se configuran al final (ADR-0002).

La app no arranca en producción sin claves, con el correo por consola o con Graph incompleto. Variables en `.env.example`.

### 1. Servidor
- Python 3.11 para todos los usuarios (en el instalador, `TargetDir` entre comillas si tiene espacios), el repositorio en una carpeta como `C:\Apps\AppPlanMejoras` y su `.venv` con `pip install -r AppAdmins/requirements.txt`.
- Base de datos fuera del código: `APPADMINS_BASE_DATOS=C:\ProgramData\AppAdmins\appadmins.db`.
- Primer usuario, desde `AppAdmins`: `python -m flask --app appadmins crear-usuario --usuario nombre@interlan.com.co --nombre "Nombre Apellido" --rol administrador`. Los demás se crean en la página **Usuarios**.
- Para actualizar el código: ver «Actualizar el servidor».

### 2. Aplicación de Entra (una sola, para correo y SharePoint)
1. Registro de la aplicación, de un solo inquilino, con un **secreto de cliente**. Anota la fecha de vencimiento.
2. **Correo** (ADR-0010): permiso de aplicación `Mail.Send` con consentimiento de administrador o, mejor, *RBAC for Applications* de Exchange Online limitado al buzón remitente. Con RBAC no se concede `Mail.Send` en Entra, porque valdría para todos los buzones.
3. **SharePoint** (ADR-0015): permiso de aplicación `Sites.Selected` con **consentimiento de administrador**. Por sí solo no da acceso a ningún sitio; un administrador de SharePoint concede la lectura en Graph Explorer:
   - `GET https://graph.microsoft.com/v1.0/sites/<tenant>.sharepoint.com:/sites/<sitio>` y copiar el `id`;
   - `POST https://graph.microsoft.com/v1.0/sites/<id>/permissions` con `{"roles": ["read"], "grantedToIdentities": [{"application": {"id": "<client id>", "displayName": "AppAdmins"}}]}`, que responde `201 Created`.

   Si la carpeta está en un **subsitio** (`/sites/<sitio>/<subsitio>`), el permiso se concede sobre el **sitio principal** `/sites/<sitio>` y da lectura a todo ese sitio y sus subsitios.

### 3. Guardar el secreto en el servidor (ADR-0032)
Con la **misma cuenta de Windows que ejecuta la app**: `python -m flask --app appadmins guardar-secreto-graph`. Queda en el Administrador de credenciales como `AppAdmins/Graph`.

- Se guarda el **Valor** del secreto (unos 40 caracteres, normalmente con `~`), no el **Id. de secreto** (un GUID). El error `AADSTS7000215: Invalid client secret` casi siempre es eso.
- En la pregunta oculta del comando **no se pega con Ctrl+V**: queda guardado el carácter de control. Pega con clic derecho, o usa este método, que muestra asteriscos:
  ```powershell
  $s = Read-Host 'Pega el Valor del secreto' -AsSecureString
  [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)) | ..\.venv\Scripts\python -c "import sys; from appadmins import credenciales_windows as c; s=sys.stdin.read().strip(); c.guardar('AppAdmins/Graph','<client id>',s); print('guardado', len(s), 'caracteres')"; Remove-Variable s
  ```
- Para comprobar lo guardado sin mostrarlo completo:
  `python -c "from appadmins import credenciales_windows as c; s=c.leer('AppAdmins/Graph'); print(len(s), repr(s[:4]), '...', repr(s[-4:]))"`
- Antes de que venza el secreto en Entra, crea uno nuevo y guárdalo de la misma forma.

### 4. Ids de SharePoint
Con el secreto guardado, este bloque (PowerShell, desde `AppAdmins`, con `APPADMINS_GRAPH_TENANT_ID` y `APPADMINS_GRAPH_CLIENT_ID` definidas) muestra el id del sitio y el de cada biblioteca:
```powershell
@'
import os
from appadmins import graph
c = graph.ClienteGraph(graph.ConfigGraph.desde({"GRAPH_TENANT_ID": os.environ["APPADMINS_GRAPH_TENANT_ID"],
    "GRAPH_CLIENT_ID": os.environ["APPADMINS_GRAPH_CLIENT_ID"], "GRAPH_SECRETO_WINCRED": "AppAdmins/Graph"}))
sitio = c.pedir("GET", "/sites/<tenant>.sharepoint.com:/sites/<sitio>").json()
print("SITIO_ID =", sitio["id"])
for d in c.pedir("GET", "/sites/" + sitio["id"] + "/drives").json()["value"]:
    print(d["name"], d["webUrl"], "=>", d["id"])
'@ | ..\.venv\Scripts\python -
```
- `APPADMINS_SP_UNIDAD_ID` es el id de la biblioteca (empieza por `b!`). En la dirección del navegador, la biblioteca es lo que sigue al sitio (`.../sites/<sitio>/<Biblioteca>/Forms/AllItems.aspx`).
- `APPADMINS_SP_CARPETA` es la ruta dentro de la biblioteca, sin su nombre: si en SharePoint ves *Biblioteca › Carpeta › Subcarpeta*, es `Carpeta/Subcarpeta`.
- Un `403` significa que falta el consentimiento de `Sites.Selected` o el permiso sobre el sitio.

### 5. Arrancar
```powershell
$env:APPADMINS_BASE_DATOS = 'C:\ProgramData\AppAdmins\appadmins.db'
$env:APPADMINS_CORREO = 'graph'
$env:APPADMINS_FUENTE = 'graph'
$env:APPADMINS_GRAPH_TENANT_ID = '<tenant id>'
$env:APPADMINS_GRAPH_CLIENT_ID = '<client id>'
$env:APPADMINS_GRAPH_SECRETO_WINCRED = 'AppAdmins/Graph'
$env:APPADMINS_CORREO_REMITENTE = '<buzón remitente>'
$env:APPADMINS_SP_SITIO_ID = '<id del sitio>'
$env:APPADMINS_SP_UNIDAD_ID = '<id de la biblioteca>'
$env:APPADMINS_SP_CARPETA = '<ruta de la carpeta>'
..\.venv\Scripts\python servir.py
```
Para producción se agregan `APPADMINS_ENTORNO=produccion`, `APPADMINS_SECRET_KEY` y `APPADMINS_CODIGO_KEY`. En el piloto por HTTP en la red interna (ADR-0035), también `APPADMINS_HOST=0.0.0.0`, `APPADMINS_COOKIE_SEGURA=0`, sesiones más cortas y una regla de firewall limitada a la red de los equipos.

Si el código no llega, la pantalla responde igual (no revela si el usuario existe): el motivo queda en la consola del servidor y en la **Bitácora** (`codigo.error_envio`). Errores frecuentes de Graph: `401` o `AADSTS…` (ids o secreto), `403` (falta permiso o consentimiento), `404` o `ErrorInvalidUser` (buzón remitente).

### Arranque con un clic
Para que el Administrador no tenga que escribir variables ni comandos:
- `C:\ProgramData\AppAdmins\iniciar-appadmins.ps1` guarda las variables del paso 5 (`$env:APPADMINS_…`), va a `C:\Apps\AppPlanMejoras\AppAdmins`, abre el navegador en `http://127.0.0.1:8080` y arranca `..\.venv\Scripts\python servir.py`. El secreto **no** va en el script: está en el Administrador de credenciales (paso 3).
- Acceso directo en el escritorio **AppAssessments** con destino `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\ProgramData\AppAdmins\iniciar-appadmins.ps1"`.
- La app corre mientras esa ventana de consola esté abierta: al cerrarla, se detiene. Mientras no haya arranque automático (ver «Pendiente»), tras reiniciar el servidor hay que volver a abrir el acceso directo.

### Actualizar el servidor
El servidor no tiene git: el código se actualiza con el zip de `main`. En PowerShell como administrador:

1. **Detener la app**: cerrar la ventana de consola de AppAdmins.
2. **Copiar la base de datos y el código actual** (obligatorio si la versión cambia el esquema, como la 0.7.0; ver el CHANGELOG):
   ```powershell
   $f = Get-Date -Format 'yyyyMMdd-HHmm'
   Copy-Item C:\ProgramData\AppAdmins\appadmins.db "C:\ProgramData\AppAdmins\appadmins-antes-$f.db"
   robocopy C:\Apps\AppPlanMejoras "C:\Apps\AppPlanMejoras-respaldo-$f" /E /XD .venv /NFL /NDL /NJH
   ```
3. **Descargar y copiar el código nuevo**:
   ```powershell
   $zip = "$env:TEMP\main.zip"
   Invoke-WebRequest https://github.com/alvarosotelogalvis/AppPlanMejorasInterlan/archive/refs/heads/main.zip -OutFile $zip
   Remove-Item "$env:TEMP\AppPlanMejorasInterlan-main" -Recurse -Force -ErrorAction SilentlyContinue
   Expand-Archive $zip -DestinationPath $env:TEMP -Force
   robocopy "$env:TEMP\AppPlanMejorasInterlan-main" C:\Apps\AppPlanMejoras /E /XD .venv /NFL /NDL /NJH
   Get-Content C:\Apps\AppPlanMejoras\AppAdmins\VERSION
   ```
   Si el CHANGELOG indica dependencias nuevas: `C:\Apps\AppPlanMejoras\.venv\Scripts\pip install -r C:\Apps\AppPlanMejoras\AppAdmins\requirements.txt`.
4. **Arrancar** con el acceso directo **AppAssessments**. Al arrancar se aplican solas las migraciones de la base (quedan en la **Bitácora**).
5. En el navegador, **Ctrl+F5** para cargar las páginas nuevas, y revisar la versión al pie de la página.

**Volver atrás** si algo falla (la base vieja solo funciona con el código viejo):
```powershell
Copy-Item "C:\ProgramData\AppAdmins\appadmins-antes-$f.db" C:\ProgramData\AppAdmins\appadmins.db -Force
robocopy "C:\Apps\AppPlanMejoras-respaldo-$f" C:\Apps\AppPlanMejoras /E /NFL /NDL /NJH
```
`$f` existe solo en la ventana donde se hizo la copia; si se cerró, se escribe la fecha que tiene el nombre de la copia.

### 6. Probar sin otras personas
Para probar los dos roles con un solo buzón se usan variantes con `+` (*plus addressing* de Exchange Online, que debe estar activo): `buzon@interlan.com.co` (Administrador) y `buzon+csm@interlan.com.co` (CSM), con nombres distintos. Todos los códigos llegan al mismo buzón. Cuando lleguen las personas reales: crearlas, asignar sus clientes a las CSM y desactivar los usuarios de prueba.

### Pendiente
1. Arranque automático con Windows con una **cuenta de servicio** dedicada (guardar el secreto con esa cuenta) y configuración fija fuera del código.
2. Acceso desde la red interna por HTTP con firewall limitado (ADR-0035).
3. Buzón remitente dedicado con RBAC for Applications, en lugar de un buzón de pruebas.
4. Permiso de **solo agregar** para el grupo de técnicos en la carpeta (ADR-0015).
5. Al final: nombre DNS, certificado y reverse proxy con TLS (IIS con URL Rewrite y ARR), `APPADMINS_DETRAS_DE_PROXY=1` y cookie segura (ADR-0002, ADR-0033).
6. `guardar-secreto-graph`: rechazar caracteres de control y valores con forma de Id. de secreto, y comprobar el secreto contra Microsoft al guardarlo.
