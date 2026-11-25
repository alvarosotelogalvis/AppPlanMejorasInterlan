# ADR-0004 — Login con usuario + código TOTP (sin contraseña)

- **Estado**: Reemplazado por [ADR-0008](0008-login-usuario-y-codigo-por-correo.md)
- **Fecha**: 2026-11-25
- **Fecha de cambio de estado**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo)
- **Origen en la guía**: `01-Comun-Transversal.md` §3.0 · doc. base §7.1

## Contexto
La app solo es accesible por VPN (primera barrera). El usuario definió que el login sea **usuario + código TOTP** de una app autenticadora (Google/Microsoft Authenticator), sin contraseña. El dashboard de Control actual tiene un login solo en el cliente (hashes y contraseña inicial en el propio HTML), que no protege los datos.

## Opciones consideradas
1. **Usuario + TOTP** — Pros: sin contraseñas que robar o reutilizar; funciona sin red externa. Contras: es un solo factor ("algo que se tiene"); un código de 6 dígitos es vulnerable a fuerza bruta si no se limita.
2. **Usuario + contraseña + TOTP** — Pros: dos factores. Contras: más fricción; rechazado por el usuario.
3. **SSO Entra ID** — Pros: identidad corporativa. Contras: no elegido.

## Decisión
- Login: `usuario` + `código TOTP` (RFC 6238, SHA-1, 6 dígitos, 30 s, ventana de tolerancia ±1 paso).
- **Alta de usuario**: el administrador registra al usuario; se genera un secreto TOTP y un **enlace de enrolamiento de un solo uso con expiración** que muestra el QR una sola vez. El usuario confirma con un código válido para activar la cuenta.
- **Anti-reutilización**: se guarda el último paso de tiempo usado; un código no se acepta dos veces.
- **Anti-fuerza bruta**: límite de intentos por usuario y por IP, con bloqueo temporal progresivo y registro en auditoría.
- **Secretos TOTP cifrados en reposo** (AES-GCM, clave fuera del código vía variable de entorno / almacén de secretos).
- **Recuperación**: códigos de recuperación de un solo uso (guardados con hash) y re-enrolamiento por un administrador.
- **Sesión**: cookie de sesión `HttpOnly`, `Secure`, `SameSite=Lax`, firmada en servidor, con expiración por inactividad y absoluta; protección CSRF en peticiones que modifican datos. Los tokens no se guardan en `localStorage`.
- El login interno del dashboard de Control se reemplaza por la sesión del servidor (ver ADR-0006).

## Consecuencias
- **Positivas**: sin gestión de contraseñas; cumple la preferencia del usuario.
- **Negativas / costos**: un solo factor; la seguridad depende de la VPN, del límite de intentos y de la custodia del teléfono.
- **Riesgos y mitigación**: robo/pérdida del teléfono → revocación y re-enrolamiento por el administrador; fuerza bruta → rate limiting + bloqueo + alertas en auditoría.
- **Deuda técnica aceptada**: ausencia de segundo factor independiente. Reevaluar si la app se expone fuera de la VPN.

## Cumplimiento / verificación
Pruebas automáticas: código reutilizado rechazado, bloqueo tras N intentos, cookie con flags correctos, CSRF requerido.

## Referencias
- RFC 6238 · `02-App-Web.md` §3.10 · `03-API-Backend.md` §6
