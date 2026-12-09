# ADR-0032 — Rol Administrador de AppAdmins, login solo con código por Graph y secreto en el Administrador de credenciales de Windows

- **Estado**: Aceptado (roles reemplazados por [ADR-0038](0038-appadmins-dos-roles-administrador-y-csm.md))
- **Fecha**: 2026-12-07
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: partes de [ADR-0031](0031-appadmins-vista-control-completa-con-edicion.md) (solo el Jefe gestiona usuarios), de [ADR-0008](0008-login-usuario-y-codigo-por-correo.md) (envío por SMTP) y de [ADR-0010](0010-envio-correo-microsoft-graph.md) (certificado preferido)
- **Relacionado con**: ADR-0002, ADR-0015, ADR-0016
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4

## Contexto
Con AppAdmins v0.4.0 terminada, el usuario precisó tres puntos:
1. El login es solo el usuario y un código de un solo uso enviado al correo con Microsoft Graph, para no manejar contraseñas. ADR-0008 todavía decía "envío por SMTP (por confirmar)", aunque ADR-0010 ya había elegido Graph.
2. El secreto de la aplicación de Entra se puede guardar en el Administrador de credenciales de Windows.
3. Además del Jefe, un administrador de la aplicación debe poder crear los usuarios que entran.

## Decisión
- **Login**: el usuario escribe solo su usuario; AppAdmins envía un código de un solo uso a su correo con Microsoft Graph (`Mail.Send` limitado al buzón remitente, ADR-0010). No hay contraseñas. Se mantienen las reglas del código de ADR-0008 (6 caracteres, 5 minutos, un solo uso, 5 intentos, límites de envío, mismo mensaje exista o no el usuario).
- **Secreto de la aplicación**: se guarda en el **Administrador de credenciales de Windows** del servidor, como credencial genérica (por defecto `AppAdmins/Graph`). AppAdmins la lee con la API de Windows (`CredReadW`), sin dependencias.
  - Se guarda con `flask --app appadmins guardar-secreto-graph`, que pide el secreto oculto y no lo deja en el historial de la consola.
  - La credencial pertenece a la cuenta de Windows que la guarda: debe ser **la misma cuenta que ejecuta el servicio** de AppAdmins.
  - Se configura con `APPADMINS_GRAPH_SECRETO_WINCRED`. El certificado sigue siendo una alternativa; la variable de entorno con el secreto queda solo para pruebas.
  - Si la credencial no existe, la app no arranca y explica cómo guardarla.
- **Rol nuevo "Administrador de AppAdmins"** (`admin_app`): solo gestiona usuarios, roles, permisos y desbloqueos (`usuarios.gestionar`). No ve clientes, planes ni la bitácora, y no forma parte del equipo de la vista Control. El **Jefe de Customer Success conserva** también la gestión de usuarios.
- Solo quienes tienen `usuarios.gestionar` (Jefe y Administrador de AppAdmins) crean usuarios; el comando `crear-usuario` queda para el primero.

## Alternativas consideradas
- **Certificado en lugar de secreto (ADR-0010)**: más fuerte, pero exige gestionar el certificado en el servidor; el usuario prefiere el secreto en el Administrador de credenciales.
- **Secreto en variable de entorno**: queda visible para cualquier proceso de la cuenta y en la configuración del servicio.
- **Solo el Jefe gestiona usuarios (ADR-0031)**: no permite separar la administración de la herramienta de la jefatura.

## Consecuencias
- **Positivas**: sin contraseñas que gestionar; el secreto queda cifrado por Windows (DPAPI) y ligado a la cuenta del servicio; la gestión de usuarios puede delegarse sin dar acceso a los datos de clientes.
- **Negativas / costos**:
  - Supone un **servidor Windows** (Waitress), confirmado en ADR-0033.
  - El secreto vence en Entra: hay que renovarlo y volver a guardarlo antes de su vencimiento.
  - Un Administrador de AppAdmins puede crear usuarios con cualquier rol, incluido Jefe: es un rol de confianza.

## Cumplimiento / verificación
- `test_graph.py`: la configuración toma el secreto del Administrador de credenciales; guardar, leer y borrar una credencial real en Windows; sin la credencial la app no arranca.
- `test_usuarios.py`: el Administrador de AppAdmins gestiona usuarios, no ve clientes, planes ni bitácora, y no aparece en el equipo de la vista Control; el Jefe sigue gestionando usuarios.
