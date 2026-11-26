# Registro de Decisiones de Arquitectura (ADR)

> Proceso y reglas: ver `_MejoresPracticasDlloSotfware/Ambientes/07-ADR-Decisiones-Arquitectura.md`.
>
> Reglas rápidas: un ADR por decisión · numeración secuencial que no se reutiliza · un ADR `Aceptado` no se edita: si la decisión cambia, se crea uno nuevo que lo reemplaza y se actualiza esta tabla.

## Índice

| ADR | Título | Estado | Fecha | Reemplaza / Reemplazado por |
|---|---|---|---|---|
| [0001](0001-registrar-decisiones-de-arquitectura.md) | Registrar las decisiones de arquitectura mediante ADR | Aceptado | 2026-11-25 | — |
| [0002](0002-stack-python-flask.md) | Usar Python 3.11 + Flask 3.1 como backend | Aceptado | 2026-11-25 | — |
| [0003](0003-base-de-datos-sqlite.md) | Usar SQLite como base de datos | Reemplazado | 2026-11-25 | Reemplazado por ADR-0013 |
| [0004](0004-login-usuario-y-totp.md) | Login con usuario + código TOTP | Reemplazado | 2026-11-25 | Reemplazado por ADR-0008 |
| [0005](0005-servir-dashboards-originales.md) | Flask sirve los dashboards originales | Reemplazado | 2026-11-25 | Reemplazado por ADR-0011 |
| [0006](0006-puente-persistencia-dashboards.md) | Puente de persistencia localStorage → API | Obsoleto | 2026-11-25 | — |
| [0007](0007-modelo-roles-y-permisos.md) | Roles con permisos por defecto (4 roles en servidor) | Reemplazado | 2026-11-25 | Reemplazado por ADR-0016 |
| [0008](0008-login-usuario-y-codigo-por-correo.md) | Login con usuario + código alfanumérico por correo (AppAdmins) | Aceptado | 2026-11-25 | Reemplaza a ADR-0004 |
| [0009](0009-git-ramas-y-commits.md) | GitHub Flow, Conventional Commits y SemVer | Aceptado | 2026-11-25 | — |
| [0010](0010-envio-correo-microsoft-graph.md) | Enviar correos con Microsoft Graph API | Aceptado | 2026-11-25 | — |
| [0011](0011-dos-aplicaciones-tecnicos-y-admins.md) | Dos aplicaciones: AppTecnicos (SES local) y AppAdmins (Control en servidor) | Aceptado | 2026-11-25 | Reemplaza a ADR-0005 |
| [0012](0012-monorepo-apptecnicos-y-appadmins.md) | Monorepo para AppTecnicos y AppAdmins | Aceptado | 2026-11-25 | — |
| [0013](0013-planes-en-sharepoint-y-sqlite-solo-gestion.md) | Planes en SharePoint (JSON); SQLite solo para gestión de AppAdmins | Aceptado | 2026-11-25 | Reemplaza a ADR-0003 |
| [0014](0014-contrato-archivo-plan-de-mejora.md) | Contrato y nombre del archivo de plan de mejora | Aceptado (nombre reemplazado) | 2026-11-25 | Nombre reemplazado por ADR-0017 |
| [0015](0015-sincronizacion-con-sharepoint.md) | Sincronización con la carpeta de SharePoint | Propuesto | 2026-11-25 | — |
| [0016](0016-roles-appadmins-solo-verificacion.md) | Roles de AppAdmins (Admin, CSM, Auditor) en modo verificación | Aceptado | 2026-11-25 | Reemplaza a ADR-0007 |
| [0017](0017-nombre-archivo-con-anio-de-4-digitos.md) | Nombre del archivo con año de 4 dígitos (`ddmmaaaa`) | Aceptado | 2026-11-26 | Reemplaza la sección de nombre de ADR-0014 |

## Decisiones vigentes (resumen)
- **Aplicaciones**: AppTecnicos = HTML local con la vista SES, sin login, pide técnico/solución/cliente y publica el plan; AppAdmins = Flask en servidor con la vista Control en solo lectura → ADR-0011
- **Repositorio**: monorepo (`AppTecnicos/`, `AppAdmins/`, `shared/`, `docs/adr/`), GitHub Flow + Conventional Commits, tags por app → ADR-0012, ADR-0009
- **Datos**: planes como JSON en SharePoint; SQLite solo para usuarios, permisos y bitácora de AppAdmins → ADR-0013
- **Archivo**: `PlanM-<Solucion>-<Cliente>-<Tecnico>-<ddmmaaaa>.json` (ej. `PlanM-SES-ACME-JuanPerez-26112026.json`) con planes congelados + estado SES + hash → ADR-0014 (contenido), ADR-0017 (nombre)
- **Stack servidor**: Python 3.11 + Flask 3.1 → ADR-0002
- **Login AppAdmins**: usuario + código alfanumérico de 6 caracteres por correo (Graph) → ADR-0008, ADR-0010
- **Roles AppAdmins**: Admin, CSM, Auditor; solo verificación; CSM limitado a clientes/soluciones asignados → ADR-0016

## Decisiones pendientes (🔶 por confirmar con el usuario)
- Mecanismo de sincronización con SharePoint → ADR-0015 (Propuesto; opción en exploración: carpeta única compartida sincronizada con OneDrive)
- Carpeta única vs. subcarpetas por cliente; permisos de técnicos (solo agregar vs. editar)
- Distribución y actualización de AppTecnicos a los técnicos; navegadores soportados
- Sistema operativo del servidor y despliegue de AppAdmins (el usuario lo definirá)
- Patrón de arquitectura de AppAdmins (propuesta: monolito modular con blueprints)
- Metodología de desarrollo (SDLC)

## Historial de cambios de decisión
| Fecha | Cambio | ADR nuevo | ADR reemplazado |
|---|---|---|---|
| 2026-11-25 | El código de acceso pasa de TOTP numérico a código alfanumérico por correo | ADR-0008 | ADR-0004 |
| 2026-11-25 | El cliente separa la solución en dos apps: técnicos (local, SES) y admins (servidor, Control) | ADR-0011 | ADR-0005, ADR-0006 (obsoleto) |
| 2026-11-25 | Los planes pasan a JSON en SharePoint; SQLite queda solo para la gestión de AppAdmins | ADR-0013 | ADR-0003 |
| 2026-11-25 | Roles del servidor: Admin, CSM y Auditor en modo verificación; Técnico pasa a AppTecnicos | ADR-0016 | ADR-0007 |
| 2026-11-26 | La fecha del nombre del archivo pasa de `ddmmaa` a `ddmmaaaa` | ADR-0017 | ADR-0014 (solo nombre) |
