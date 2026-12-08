# ADR-0034 — El usuario de AppAdmins es el correo corporativo @interlan.com.co

- **Estado**: Aceptado
- **Fecha**: 2026-12-07
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: la parte de [ADR-0008](0008-login-usuario-y-codigo-por-correo.md) que separaba usuario y correo ("el administrador registra usuario, nombre, correo y rol")
- **Relacionado con**: ADR-0010, ADR-0032
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4

## Contexto
Los usuarios de AppAdmins son personas de Interlan con correo corporativo. Tener un usuario y un correo aparte obliga a recordar dos datos y permite registrar un correo personal al que llegaría el código de acceso.

## Decisión
- **El usuario es el correo corporativo** de la persona (por ejemplo `nombre@interlan.com.co`), en minúsculas. El código de acceso (ADR-0008, ADR-0032) se envía a ese mismo correo con Microsoft Graph.
- Al crear un usuario (página de usuarios o comando `crear-usuario`) solo se aceptan correos del dominio permitido: `interlan.com.co` por defecto, configurable con `APPADMINS_DOMINIOS_USUARIO` (lista separada por comas). No se aceptan subdominios ni otros dominios.
- El correo no se cambia: si una persona cambia de correo, se crea un usuario nuevo y se desactiva el anterior.
- Al entrar se escribe el correo, sin distinguir mayúsculas.

## Alternativas consideradas
- **Usuario y correo separados (ADR-0008)**: dos datos para recordar y riesgo de registrar un correo externo.
- **Inicio de sesión con Microsoft Entra (SSO)**: sin códigos, pero requiere otro registro y permisos en Entra; se puede evaluar más adelante.

## Consecuencias
- **Positivas**: un solo dato para entrar; el código solo llega a buzones corporativos.
- **Negativas / costos**: un cambio de correo implica un usuario nuevo y reasignar sus plataformas. Los usuarios ficticios de `cargar-demo` no siguen la regla; son solo para pruebas locales.

## Cumplimiento / verificación
- `test_usuarios.py`: se crea un usuario con el correo corporativo y el código llega a ese correo; se rechazan otros dominios, subdominios y formatos; el correo no se cambia.
- `test_auth.py`: se entra con el correo sin distinguir mayúsculas.
