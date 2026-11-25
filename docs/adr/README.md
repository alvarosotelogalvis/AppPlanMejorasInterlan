# Registro de Decisiones de Arquitectura (ADR)

> Proceso y reglas: ver `_MejoresPracticasDlloSotfware/Ambientes/07-ADR-Decisiones-Arquitectura.md`.
>
> Reglas rápidas: un ADR por decisión · numeración secuencial que no se reutiliza · un ADR `Aceptado` no se edita: si la decisión cambia, se crea uno nuevo que lo reemplaza y se actualiza esta tabla.

## Índice

| ADR | Título | Estado | Fecha | Reemplaza / Reemplazado por |
|---|---|---|---|---|
| [0001](0001-registrar-decisiones-de-arquitectura.md) | Registrar las decisiones de arquitectura mediante ADR | Aceptado | 2026-11-25 | — |
| [0002](0002-stack-python-flask.md) | Usar Python 3.11 + Flask 3.1 como backend | Aceptado | 2026-11-25 | — |
| [0003](0003-base-de-datos-sqlite.md) | Usar SQLite como base de datos | Aceptado | 2026-11-25 | — |
| [0004](0004-login-usuario-y-totp.md) | Login con usuario + código TOTP (sin contraseña) | Reemplazado | 2026-11-25 | Reemplazado por ADR-0008 |
| [0005](0005-servir-dashboards-originales.md) | Flask sirve los dashboards HTML originales sin modificar su apariencia | Aceptado | 2026-11-25 | — |
| [0006](0006-puente-persistencia-dashboards.md) | Puente de persistencia: localStorage → API | Propuesto | 2026-11-25 | — |
| [0007](0007-modelo-roles-y-permisos.md) | Roles con permisos por defecto, ajustes individuales y alcance por plataforma | Aceptado | 2026-11-25 | — |
| [0008](0008-login-usuario-y-codigo-por-correo.md) | Login con usuario + código alfanumérico de un solo uso por correo | Aceptado | 2026-11-25 | Reemplaza a ADR-0004 |
| [0009](0009-git-ramas-y-commits.md) | Git local con GitHub Flow, Conventional Commits y SemVer | Aceptado | 2026-11-25 | — |
| [0010](0010-envio-correo-microsoft-graph.md) | Enviar los correos de la app con Microsoft Graph API | Aceptado | 2026-11-25 | — |

## Decisiones vigentes (resumen)
- **Stack**: Python 3.11 + Flask 3.1, API REST `/api/v1` → ADR-0002
- **Base de datos**: SQLite (WAL) → ADR-0003
- **Login**: usuario + código alfanumérico de 6 caracteres enviado al correo (5 min, un solo uso) → ADR-0008
- **Vistas**: Flask sirve los HTML originales tras el login → ADR-0005
- **Correo**: Microsoft Graph `sendMail` (client credentials, `Mail.Send` restringido a un buzón remitente) → ADR-0010
- **Permisos**: 4 roles con permisos por defecto + overrides por usuario; CSM/Técnico limitados a plataformas asignadas; Auditor consulta y observa, no verifica → ADR-0007
- **Git**: GitHub Flow (`main` + `feature/*`, `fix/*`, `hotfix/*`…), Conventional Commits, tags SemVer → ADR-0009

## Decisiones pendientes (🔶 por confirmar con el usuario)
- Equivalencia de roles con el login interno del dashboard de Control → relacionado con ADR-0007
- Aprobación del puente de persistencia → ADR-0006 (Propuesto)
- Patrón de arquitectura (propuesta: monolito modular con blueprints)
- Sistema operativo del servidor y mecanismo de despliegue/actualización (el usuario lo definirá)
- Metodología de desarrollo (SDLC)

## Historial de cambios de decisión
| Fecha | Cambio | ADR nuevo | ADR reemplazado |
|---|---|---|---|
| 2026-11-25 | El código de acceso pasa de TOTP numérico (app autenticadora) a código alfanumérico de 6 caracteres enviado al correo | ADR-0008 | ADR-0004 |
