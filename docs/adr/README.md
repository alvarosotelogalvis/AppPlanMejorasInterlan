# Registro de Decisiones de Arquitectura (ADR)

> Proceso y reglas: ver `_MejoresPracticasDlloSotfware/Ambientes/07-ADR-Decisiones-Arquitectura.md`.
>
> Reglas rápidas: un ADR por decisión · numeración secuencial que no se reutiliza · un ADR `Aceptado` no se edita: si la decisión cambia, se crea uno nuevo que lo reemplaza y se actualiza esta tabla.

## Índice

| ADR | Título | Estado | Fecha | Reemplaza / Reemplazado por |
|---|---|---|---|---|
| [0001](0001-registrar-decisiones-de-arquitectura.md) | Registrar las decisiones de arquitectura mediante ADR | Aceptado | 2026-11-25 | — |
| [0002](0002-stack-python-flask.md) | Usar Python 3.11 + Flask 3.1 como backend | Aceptado (servidor Windows) | 2026-11-25 | Sistema operativo definido por ADR-0033 |
| [0003](0003-base-de-datos-sqlite.md) | Usar SQLite como base de datos | Reemplazado | 2026-11-25 | Reemplazado por ADR-0013 |
| [0004](0004-login-usuario-y-totp.md) | Login con usuario + código TOTP | Reemplazado | 2026-11-25 | Reemplazado por ADR-0008 |
| [0005](0005-servir-dashboards-originales.md) | Flask sirve los dashboards originales | Reemplazado | 2026-11-25 | Reemplazado por ADR-0011 |
| [0006](0006-puente-persistencia-dashboards.md) | Puente de persistencia localStorage → API | Obsoleto | 2026-11-25 | — |
| [0007](0007-modelo-roles-y-permisos.md) | Roles con permisos por defecto (4 roles en servidor) | Reemplazado | 2026-11-25 | Reemplazado por ADR-0016 |
| [0008](0008-login-usuario-y-codigo-por-correo.md) | Login con usuario + código alfanumérico por correo (AppAdmins) | Aceptado (envío por Graph; usuario = correo) | 2026-11-25 | Reemplaza a ADR-0004; envío por SMTP reemplazado por ADR-0032 (Graph); usuario y correo separados reemplazados por ADR-0034 |
| [0009](0009-git-ramas-y-commits.md) | GitHub Flow, Conventional Commits y SemVer | Aceptado | 2026-11-25 | — |
| [0010](0010-envio-correo-microsoft-graph.md) | Enviar correos con Microsoft Graph API | Aceptado (secreto en Windows) | 2026-11-25 | Credencial: secreto en el Administrador de credenciales de Windows por ADR-0032 |
| [0011](0011-dos-aplicaciones-tecnicos-y-admins.md) | Dos aplicaciones: AppTecnicos (SES local) y AppAdmins (Control en servidor) | Aceptado (vista de AppTecnicos y alcance de AppAdmins reemplazados) | 2026-11-25 | Reemplaza a ADR-0005; vista de AppTecnicos reemplazada por ADR-0024; AppAdmins por ADR-0031 |
| [0012](0012-monorepo-apptecnicos-y-appadmins.md) | Monorepo para AppTecnicos y AppAdmins | Aceptado (`Documentacion/` fuera del repositorio) | 2026-11-25 | `Documentacion/` fuera del repositorio por ADR-0028 |
| [0013](0013-planes-en-sharepoint-y-sqlite-solo-gestion.md) | Planes en SharePoint (JSON); SQLite solo para gestión de AppAdmins | Aceptado (SQLite también guarda el seguimiento) | 2026-11-25 | Reemplaza a ADR-0003; uso de SQLite ampliado por ADR-0031 |
| [0014](0014-contrato-archivo-plan-de-mejora.md) | Contrato y nombre del archivo de plan de mejora | Aceptado (nombre y campos reemplazados) | 2026-11-25 | Nombre reemplazado por ADR-0017; campos ampliados por ADR-0023; origen de planes por ADR-0024 |
| [0015](0015-sincronizacion-con-sharepoint.md) | Carpeta única de SharePoint sincronizada con OneDrive; técnicos solo agregan | Aceptado (prueba superada; falta permiso "solo agregar" con TI) | 2026-11-26 | — |
| [0016](0016-roles-appadmins-solo-verificacion.md) | Roles de AppAdmins (Admin, CSM, Auditor) en modo verificación | Reemplazado (roles y modo verificación) | 2026-11-25 | Reemplaza a ADR-0007; roles y edición por ADR-0031; roles finales por ADR-0038 |
| [0017](0017-nombre-archivo-con-anio-de-4-digitos.md) | Nombre del archivo con año de 4 dígitos (`ddmmaaaa`) | Aceptado | 2026-11-26 | Reemplaza la sección de nombre de ADR-0014 |
| [0018](0018-apptecnicos-flujo-de-plan-de-mejora.md) | AppTecnicos: un plan por cliente y solución a la vez | Aceptado (solución desde plantilla) | 2026-11-26 | Solución desde la plantilla por ADR-0024 |
| [0019](0019-apptecnicos-construccion-y-distribucion.md) | AppTecnicos: un solo HTML construido y distribución manual | Aceptado (nombre y "original sin modificar" reemplazados) | 2026-11-26 | Nombre reemplazado por ADR-0020 → ADR-0021; vista base por ADR-0022 |
| [0020](0020-nombre-html-apptecnicos.md) | El HTML de AppTecnicos se llama `AppPlanesDeMejora.html` | Reemplazado | 2026-11-26 | Reemplazado por ADR-0021 |
| [0021](0021-nombre-html-apptecnicos-con-version.md) | El HTML de AppTecnicos se llama `AppPlanesDeMejora_v<versión>.html` | Aceptado (nombre reemplazado) | 2026-11-26 | Reemplaza a ADR-0020; nombre reemplazado por ADR-0036 |
| [0022](0022-vista-ses-generica-y-capturador.md) | AppTecnicos: vista SES genérica sin datos de cliente y capturador de políticas | Reemplazado | 2026-11-26 | Reemplaza parte de ADR-0019; reemplazado por ADR-0024 |
| [0023](0023-columnas-estandar-del-plan-con-observaciones.md) | Columnas estándar de todo plan de mejora, con "Observaciones" | Aceptado | 2026-11-26 | Amplía los campos de ADR-0014 |
| [0024](0024-plantillas-de-planes-por-solucion.md) | AppTecnicos: el técnico carga una plantilla JSON de planes por solución y la va llenando | Aceptado (Decisión, aplicado y Actual reemplazados) | 2026-11-26 | Reemplaza a ADR-0022 y partes de ADR-0011, ADR-0014, ADR-0018; Decisión y aplicado reemplazados por ADR-0025; Actual por ADR-0026; plantillas base por ADR-0029 |
| [0025](0025-decision-y-aplicado-en-consola-como-la-vista-ses.md) | Decisión con 4 estados y "Aplicado en consola" como casilla, igual que la vista SES | Aceptado | 2026-11-27 | Reemplaza parte de ADR-0024 |
| [0026](0026-actual-viene-en-la-plantilla-del-cliente.md) | El valor "Actual" viene en la plantilla del cliente y el técnico no lo edita | Aceptado (Actual de solo lectura reemplazado) | 2026-11-27 | Reemplaza parte de ADR-0024; Actual de solo lectura reemplazado por ADR-0027; plantilla base por ADR-0029 |
| [0027](0027-el-tecnico-puede-actualizar-el-valor-actual.md) | El técnico puede actualizar el valor "Actual" de cualquier plan; se guarda el valor de la plantilla | Aceptado | 2026-11-30 | Reemplaza parte de ADR-0026 |
| [0028](0028-repositorio-publico-en-github-sin-datos-de-clientes.md) | Repositorio público en GitHub, sin datos de clientes | Aceptado | 2026-11-30 | Reemplaza parte de ADR-0012 |
| [0029](0029-plan-del-cliente-generado-con-ia-sin-plantillas-base.md) | El ingeniero genera con IA el plan completo del cliente, sin plantillas base | Aceptado | 2026-12-02 | Reemplaza parte de ADR-0024 y ADR-0026 |
| [0030](0030-vista-para-el-cliente-y-guardar-plan.md) | Vista para el cliente en HTML de solo lectura y botón "Guardar plan" | Aceptado | 2026-12-02 | — |
| [0031](0031-appadmins-vista-control-completa-con-edicion.md) | AppAdmins: vista Control completa, con edición y portafolio por cliente | Aceptado (roles reemplazados) | 2026-12-07 | Reemplaza partes de ADR-0011, ADR-0013 y ADR-0016; gestión de usuarios por ADR-0032; roles por ADR-0038 |
| [0032](0032-admin-de-appadmins-y-secreto-graph-en-windows.md) | Rol Administrador de AppAdmins, login solo con código por Graph y secreto en el Administrador de credenciales de Windows | Aceptado (rol Administrador de AppAdmins reemplazado) | 2026-12-07 | Reemplaza partes de ADR-0008, ADR-0010 y ADR-0031; rol por ADR-0038 |
| [0033](0033-servidor-windows-con-waitress.md) | El servidor de AppAdmins es Windows, con Waitress | Aceptado | 2026-12-07 | Completa ADR-0002 |
| [0034](0034-usuario-es-el-correo-corporativo.md) | El usuario de AppAdmins es el correo corporativo @interlan.com.co | Aceptado | 2026-12-07 | Reemplaza parte de ADR-0008 |
| [0035](0035-piloto-appadmins-por-http-en-red-interna.md) | Piloto de AppAdmins por HTTP en la red interna; HTTPS y nombre DNS al final | Aceptado (temporal) | 2026-12-09 | Aplaza el reverse proxy con TLS de ADR-0002/ADR-0033 |
| [0036](0036-apptecnicos-se-llama-appassessmentsingenieros.md) | La app de los ingenieros se llama AppAssessmentsIngenieros | Aceptado | 2026-12-09 | Reemplaza el nombre de ADR-0021 |
| [0037](0037-asistente-nuevo-assessment.md) | Asistente "Nuevo assessment" en la app, con el prompt para la IA incluido | Aceptado | 2026-12-09 | — |
| [0038](0038-appadmins-dos-roles-administrador-y-csm.md) | AppAdmins con dos roles: Administrador y CSM | Aceptado | 2026-12-09 | Reemplaza los roles de ADR-0016, ADR-0031 y ADR-0032 |

## Decisiones vigentes (resumen)
- **Aplicaciones**: AppTecnicos = HTML local (editor de planes común a todas las soluciones), sin login; AppAdmins = Flask en servidor con la vista Control completa y editable, en versión genérica sin datos de clientes, portafolio por cliente desde los `PlanM` y reglas por rol comprobadas en el servidor → ADR-0011, ADR-0024, ADR-0031
- **Repositorio**: monorepo (`AppTecnicos/`, `AppAdmins/`, `shared/`, `docs/adr/`), GitHub Flow + Conventional Commits, tags por app → ADR-0012, ADR-0009; público en GitHub, sin datos de clientes: `Documentacion/` y la lista local de términos de clientes (`*.local.txt`) fuera de git, sin CI/CD por ahora → ADR-0028
- **Datos**: planes como JSON en SharePoint (fuente del contenido y de lo que registró el técnico); SQLite para usuarios, permisos, bitácora y el seguimiento de AppAdmins (etapas, QA, revisiones, estados de ejecución, horas) → ADR-0013, ADR-0031
- **Archivo**: `PlanM-<Solucion>-<Cliente>-<Tecnico>-<ddmmaaaa>.json` (ej. `PlanM-SES-ACME-JuanPerez-26112026.json`) con los planes llenados + origen de la plantilla + hash → ADR-0014, ADR-0017, ADR-0024
- **Columnas del plan** (todas las soluciones): ID, Prioridad, Plan de mejora, Actual → Recomendada, Impacto, Esfuerzo, Fase, Decisión, Aplicado en consola, Observaciones → ADR-0023
- **SharePoint**: carpeta única `PlanesMejora`, sincronizada por los técnicos con OneDrive; técnicos solo agregan; AppAdmins lee con `Sites.Selected`, con la misma aplicación de Entra que envía los códigos → ADR-0015, ADR-0032
- **Plantilla del cliente**: sin plantillas base; el ingeniero genera con IA el plan completo del cliente en JSON a partir de las capturas de la consola y los manuales de mejores prácticas que indica en el prompt (`shared/prompts/`) → ADR-0029. En la app lo carga y llena Decisión, Aplicado en consola y Observaciones; puede marcar "No aplica", agregar, eliminar y retomar planes → ADR-0024
- **Actual**: viene en el JSON del cliente (fuera de git) y se muestra en rojo → ADR-0026, ADR-0029; el técnico puede actualizarlo en cualquier plan, se guarda el valor de la plantilla (`curPlantilla`) y se marca "Actualizado" → ADR-0027
- **Vista para el cliente**: HTML de solo lectura con el plan, generado desde la app, para que el cliente decida qué se aplica; responde fuera de la app. El botón de SharePoint se llama "Guardar plan" → ADR-0030
- **Decisión y Aplicado en consola**: como la vista SES; Pendiente, Aprobado, Diferido o Rechazado, y la casilla "Por aplicar / Aplicado" con fecha solo en planes aprobados → ADR-0025
- **AppTecnicos**: el técnico escribe su nombre y el cliente y carga la plantilla (un plan activo a la vez); un solo HTML `AppAssessmentsIngenieros_v<versión>.html`; distribución manual; asistente "Nuevo assessment" con el prompt incluido → ADR-0018, ADR-0019, ADR-0021, ADR-0036, ADR-0037, ADR-0024
- **Stack servidor**: Python 3.11 + Flask 3.1; servidor Windows con Waitress detrás de un reverse proxy con TLS, ejecutado con una cuenta de servicio dedicada → ADR-0002, ADR-0033. Durante el piloto, Waitress por HTTP en la red interna, con firewall limitado y sesiones cortas; HTTPS y nombre DNS al final → ADR-0035
- **Login AppAdmins**: el usuario es el correo corporativo @interlan.com.co; se escribe lo que va antes de la arroba (la página completa el dominio) y llega ahí un código de un solo uso de 6 caracteres enviado con Microsoft Graph; sin contraseñas. Secreto de la aplicación de Entra en el Administrador de credenciales de Windows de la cuenta del servicio → ADR-0008, ADR-0010, ADR-0032, ADR-0034
- **Roles AppAdmins**: dos roles. Administrador: usuarios, bitácora, todos los clientes y todos los cambios. CSM: consulta y exporta los clientes que le asigna el Administrador. Permisos por rol con excepciones por usuario; migración automática desde los seis roles anteriores → ADR-0038 (antes ADR-0016, ADR-0031, ADR-0032)
- **Decisión del cliente en AppAdmins**: llega del `PlanM` y el administrador de la plataforma puede corregirla, con historial y bitácora → ADR-0031

## Decisiones pendientes (🔶 por confirmar con el usuario)
- Validar con TI la subida con permiso de "solo agregar" en la carpeta definitiva (`12. ASSESMENT INTERLAN`; probada con permiso de edición) → ADR-0015
- Despliegue de AppAdmins en el servidor Windows: arranque automático con una cuenta de servicio y acceso por la red interna (piloto, ADR-0035); al final, reverse proxy con TLS y nombre DNS (con TI) → ADR-0033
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
| 2026-11-26 | El HTML distribuido pasa de `AppTecnicos_SES_v<versión>.html` a `AppPlanesDeMejora.html` | ADR-0020 | ADR-0019 (solo nombre) |
| 2026-11-26 | El HTML distribuido vuelve a llevar versión: `AppPlanesDeMejora_v<versión>.html` | ADR-0021 | ADR-0020 |
| 2026-11-26 | La vista SES deja de ir sin modificar: vista base genérica sin datos de cliente (parches reproducibles) + capturador de políticas | ADR-0022 | ADR-0019 (solo vista original) |
| 2026-11-26 | Se agrega la columna "Observaciones" a todo plan de mejora | ADR-0023 | ADR-0014 (solo campos del plan) |
| 2026-11-26 | El técnico ya no hace diagnóstico: carga una plantilla JSON de planes por solución y la llena; AppTecnicos pasa a ser un editor común | ADR-0024 | ADR-0022; partes de ADR-0011, ADR-0014, ADR-0018 |
| 2026-11-27 | La Decisión vuelve a los 4 estados de la vista SES y "Aplicado en consola" pasa a ser una casilla del técnico, solo en planes aprobados | ADR-0025 | ADR-0024 (solo Decisión y aplicado) |
| 2026-11-27 | "Actual" deja de llenarlo el técnico: viene en la plantilla del cliente (base + valores actuales) y se muestra en rojo sin editar | ADR-0026 | ADR-0024 (solo Actual y plantilla por cliente) |
| 2026-11-30 | El técnico puede actualizar "Actual" aunque venga en la plantilla; se conserva el valor original y se marca "Actualizado" | ADR-0027 | ADR-0026 (solo Actual de solo lectura) |
| 2026-11-30 | Repositorio público en GitHub: historial reescrito sin el nombre del cliente, `Documentacion/` fuera de git y lista de términos de clientes local | ADR-0028 | ADR-0012 (solo `Documentacion/`) |
| 2026-12-02 | Sin plantillas base: el ingeniero genera con IA el plan completo del cliente a partir de capturas y manuales de mejores prácticas | ADR-0029 | ADR-0024 y ADR-0026 (origen de los planes) |
| 2026-12-02 | Vista para el cliente en HTML de solo lectura; "Publicar" pasa a "Guardar plan" | ADR-0030 | — |
| 2026-12-09 | Piloto de AppAdmins por HTTP en la red interna; el reverse proxy con TLS y el nombre DNS se configuran al final | ADR-0035 | — (aplaza parte de ADR-0002/ADR-0033) |
| 2026-12-09 | El HTML de los ingenieros pasa de `AppPlanesDeMejora_v<versión>.html` a `AppAssessmentsIngenieros_v<versión>.html` | ADR-0036 | ADR-0021 (solo nombre) |
| 2026-12-09 | El prompt para la IA va dentro de la app, en el asistente "Nuevo assessment"; ya no se envía aparte | ADR-0037 | — |
| 2026-12-09 | AppAdmins pasa de seis roles a dos: Administrador y CSM (solo consulta, asignada por cliente) | ADR-0038 | ADR-0016, ADR-0031 y ADR-0032 (solo roles) |
