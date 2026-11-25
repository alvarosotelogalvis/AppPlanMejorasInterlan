# ADR-0008 — Login con usuario + código alfanumérico de un solo uso enviado al correo

- **Estado**: Aceptado
- **Fecha**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0004](0004-login-usuario-y-totp.md)
- **Origen en la guía**: `01-Comun-Transversal.md` §3.0 (OTP por correo) · doc. base §7.1

## Contexto
ADR-0004 definía usuario + TOTP de app autenticadora (6 dígitos numéricos). El usuario cambió el requerimiento: el código debe ser **alfanumérico de 6 caracteres** y llegar **al correo del usuario** para confirmar el ingreso. Los códigos TOTP estándar (RFC 6238) son solo numéricos y los generan las apps autenticadoras, por lo que no cumplen; esto es un **OTP por correo**. La app sigue detrás de VPN.

## Opciones consideradas
1. **Usuario + OTP alfanumérico por correo** — Pros: sin contraseñas ni apps adicionales; cumple el requerimiento. Contras: depende del correo (su disponibilidad y su seguridad); un solo factor.
2. **Mantener TOTP numérico (ADR-0004)** — Contras: no cumple el formato pedido.

## Decisión
- **Flujo**: el usuario ingresa su usuario → el servidor genera un código y lo envía al correo registrado → el usuario ingresa el código → se crea la sesión.
- **Formato del código**: 6 caracteres de un alfabeto sin caracteres ambiguos (`ABCDEFGHJKMNPQRSTUVWXYZ23456789`: sin `0/O`, `1/I/L`), generado con `secrets` (CSPRNG). No distingue mayúsculas de minúsculas al validarlo. Unas 7,3×10⁸ combinaciones.
- **Vigencia**: 5 minutos; **un solo uso**; solicitar un código nuevo invalida el anterior.
- **Almacenamiento**: solo se guarda el hash del código (HMAC-SHA256 con clave del servidor), nunca el código en claro; no se escribe en logs.
- **Anti-fuerza bruta**: máximo 5 intentos por código (después se invalida); límite de envíos por usuario y por IP (p. ej. 1 cada 60 s, 5 por hora); bloqueo temporal progresivo; todo queda en auditoría.
- **Sin enumeración de usuarios**: la respuesta al pedir un código es la misma exista o no el usuario.
- **Correo**: envío por SMTP con TLS (servidor 🔶 por confirmar); credenciales en variables de entorno, nunca en el código. El correo incluye la fecha y hora, la IP de origen y un aviso de "si no fuiste tú, avisa al administrador".
- **Alta de usuarios**: el administrador registra usuario, nombre, correo y rol; no hay enrolamiento de apps.
- **Sesión**: cookie `HttpOnly`, `Secure`, `SameSite=Lax`, con expiración por inactividad y absoluta; CSRF en peticiones que modifican datos (sin cambios respecto de ADR-0004).

## Consecuencias
- **Positivas**: experiencia simple; sin contraseñas que custodiar.
- **Negativas / costos**: el acceso depende de que el servidor de correo esté disponible; requiere configurar SMTP.
- **Riesgos y mitigación**: quien controle el buzón del usuario puede entrar → la VPN es la primera barrera, los códigos son de vida corta y los avisos van en el correo. Caída del correo → un administrador puede emitir un código de acceso temporal, que queda auditado.
- **Deuda técnica aceptada**: un solo factor (el buzón). Reevaluar si la app se expone fuera de la VPN.
- **Plan de migración**: no hay código implementado de ADR-0004; no requiere migración.

## Cumplimiento / verificación
Pruebas automáticas: formato y alfabeto del código, expiración, un solo uso, invalidación al pedir otro, bloqueo tras 5 intentos, límite de envíos, respuesta idéntica para usuarios inexistentes, ausencia del código en logs.

## Referencias
- `01-Comun-Transversal.md` §3.0 · `03-API-Backend.md` §6–§7 · OWASP ASVS V2 (autenticación)
