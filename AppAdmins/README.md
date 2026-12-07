# AppAdmins

Control de planes de mejora en el servidor, para el Jefe de Customer Success, CSM, analistas, administradores de plataforma y auditores (ADR-0031). Lee los `PlanM-….json` que guarda AppTecnicos en la carpeta de SharePoint y guarda el seguimiento en SQLite.

**Estado: v0.2.0, iteración 2 de 4.**

| Iteración | Contenido | Estado |
|---|---|---|
| 1 | Flask, SQLite, usuarios y roles, login con código, sesión, CSRF y bitácora | ✅ |
| 2 | Vista Control genérica servida por Flask, adaptador `db` contra la API, reglas por rol en el servidor | ✅ |
| 3 | Portafolio por cliente desde los `PlanM` y sincronización | Pendiente |
| 4 | Gestión de usuarios por el Jefe, bitácora en pantalla, Microsoft Graph (correo y SharePoint) | Pendiente |

## Estructura
| Ruta | Contenido |
|---|---|
| `appadmins/__init__.py` | `create_app()`: configuración, blueprints, seguridad |
| `appadmins/config.py` | Configuración desde variables de entorno (ver `.env.example`) |
| `appadmins/db.py`, `esquema.sql` | SQLite (WAL, foreign keys), roles, permisos |
| `appadmins/auth.py` | API de login con código (ADR-0008) |
| `appadmins/seguridad.py` | Sesión, CSRF, permisos, respuestas JSON, cabeceras de seguridad |
| `appadmins/correo.py` | Envío del código: consola (desarrollo) o Graph (ADR-0010, iteración 4) |
| `appadmins/bitacora.py` | Bitácora de auditoría (solo agregar) |
| `appadmins/cli.py` | Comandos `init-db` y `crear-usuario` |
| `appadmins/control.py` | API de la vista Control por cliente, con alcance por plataforma |
| `appadmins/reglas.py` | Reglas por rol de la vista, comprobadas en el servidor |
| `appadmins/importar.py` | Conversión de planes al modelo de Control (plantilla; PlanM en la iteración 3) |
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
../.venv/Scripts/python -m flask --app appadmins crear-usuario --usuario <usuario> --nombre "<Nombre>" --correo <correo> --rol jefe
../.venv/Scripts/python -m flask --app appadmins cargar-demo   # opcional: cliente y equipo ficticios
../.venv/Scripts/python -m flask --app appadmins run
```
Abre `http://127.0.0.1:5000`, escribe el usuario y pulsa **Enviar código**. En desarrollo el código no se envía por correo: aparece en la consola del servidor como `[SOLO DESARROLLO] Código para …`.

Con `cargar-demo` se crea «Cliente Demo» con SES y ESC (los ejemplos de `shared/plantillas/`) y un equipo ficticio: `ana.analista`, `bruno.analista`, `carla.csm`, `andres.admin` y `aura.auditora`. Sirve para ver cómo trabaja cada rol.

La base de datos queda en `AppAdmins/instance/appadmins.db` (fuera de git). Para otra ruta, usa `APPADMINS_BASE_DATOS`.

## Probar
```bash
.venv/Scripts/python -X utf8 -m unittest discover -s AppAdmins/pruebas -p "test_*.py"
```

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

## Vista Control
- Los archivos de `static/control/` son la **fuente**: se generaron una vez desde la vista de referencia (fuera de git) quitando el cliente, las personas, el catálogo, el escenario de demostración y el login, y desde ahora se editan aquí. `pruebas/test_vista_generica.py` falla si aparece un término de la lista local de clientes.
- `adaptador.js` reemplaza el bloque de datos incrustado y el almacén de la vista: recibe el arranque del servidor y envía cada escritura a la API. Consulta los cambios del equipo cada 15 s y al volver a la pestaña.
- **El servidor vuelve a comprobar cada regla** de la vista (`reglas.py`): quién registra la decisión del cliente, quién verifica, separación de funciones, etapas y QA por responsable, revisiones, horas propias, ajustes de la jefatura y transiciones de estado. El Auditor es de solo lectura. Si una regla de `app.js` cambia, hay que cambiarla también en `reglas.py`.
- **Alcance:** Jefe y Auditor ven todo; CSM, Analista y Administrador de la plataforma solo las plataformas donde están asignados. Las personas se identifican por su nombre, que es único.
- La página de la vista permite estilos en línea (los usa la vista) pero ningún script en línea ni `eval`.

## Producción
`python AppAdmins/servir.py` (Waitress) detrás del reverse proxy con TLS y `APPADMINS_DETRAS_DE_PROXY=1`. Pendiente con TI: sistema operativo del servidor, registro de Entra para Graph y permisos de SharePoint (ADR-0002, ADR-0010, ADR-0015).
