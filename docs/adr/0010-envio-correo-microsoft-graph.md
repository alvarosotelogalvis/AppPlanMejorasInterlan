# ADR-0010 — Enviar los correos de la app (códigos de acceso) con Microsoft Graph API

- **Estado**: Aceptado
- **Fecha**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo)
- **Relacionado con**: [ADR-0008](0008-login-usuario-y-codigo-por-correo.md)
- **Origen en la guía**: `01-Comun-Transversal.md` §6 (servicios externos y correo) · §3 (secretos)

## Contexto
El login (ADR-0008) envía un código de 6 caracteres al correo del usuario. La empresa usa Microsoft 365. Microsoft está retirando SMTP AUTH (autenticación básica) en Exchange Online.

## Opciones consideradas
1. **Microsoft Graph API (`sendMail`)** — Pros: autenticación moderna (OAuth 2.0 client credentials); sin contraseña de buzón; soportado a futuro. Contras: requiere registrar una app en Entra ID y que TI otorgue y restrinja el permiso.
2. **SMTP AUTH en Office 365** — Contras: en retiro; usa credenciales de buzón.
3. **Relay SMTP interno** — Contras: no disponible / no elegido.

## Decisión
- **Registro de app en Entra ID** (single tenant) con permiso de aplicación **`Mail.Send`**, con consentimiento de administrador.
- **Restricción obligatoria**: limitar ese permiso a **un único buzón remitente** (p. ej. `no-reply-planes@…`) mediante *RBAC for Applications* de Exchange Online (o *Application Access Policy*). Sin esta restricción, la app podría enviar correo como cualquier usuario del tenant.
- **Autenticación**: flujo *client credentials* con la librería `msal`; credencial de **certificado** (preferido) o *client secret* con expiración corta. Tenant ID, Client ID, remitente y credencial en variables de entorno / almacén de secretos, nunca en el repositorio.
- **Envío**: `POST https://graph.microsoft.com/v1.0/users/{remitente}/sendMail`, `saveToSentItems=false`. Timeout de 10 s; reintentos con backoff exponencial solo ante `429`/`5xx`, respetando `Retry-After`; máximo 3 intentos.
- **Caché del token** de acceso en memoria hasta su expiración.
- **Desarrollo y pruebas**: proveedor de correo intercambiable (interfaz `EmailSender`); en local, un proveedor de consola/archivo que nunca se habilita en producción.
- **Observabilidad**: se registra el resultado del envío (usuario, correlation ID, código HTTP) **sin** el código de acceso.

## Consecuencias
- **Positivas**: sin contraseñas de buzón; alineado con la dirección de Microsoft.
- **Negativas / costos**: dependencia de Entra ID/Graph para iniciar sesión; requiere gestión de TI (registro, consentimiento, restricción del buzón, renovación del certificado/secreto).
- **Riesgos y mitigación**: caída de Graph → código temporal emitido por un administrador (ADR-0008), auditado; expiración de la credencial → alerta antes del vencimiento y registro de la fecha en el README de despliegue.

## Cumplimiento / verificación
Checklist de despliegue: app registrada, `Mail.Send` restringido al buzón remitente (verificado con `Test-ServicePrincipalAuthorization` o equivalente), credencial en el almacén de secretos, prueba de envío exitosa.

## Referencias
- Microsoft Graph `user: sendMail` · RBAC for Applications en Exchange Online · MSAL for Python
