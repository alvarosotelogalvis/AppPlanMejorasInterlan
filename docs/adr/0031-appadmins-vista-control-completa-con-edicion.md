# ADR-0031 — AppAdmins: vista Control completa, con edición y portafolio por cliente

- **Estado**: Aceptado (roles reemplazados por [ADR-0038](0038-appadmins-dos-roles-administrador-y-csm.md))
- **Fecha**: 2026-12-07
- **Decisores**: Usuario (Alvaro Sotelo); integración propuesta por agente de IA
- **Reemplaza a**: partes de [ADR-0011](0011-dos-aplicaciones-tecnicos-y-admins.md) (AppAdmins en solo lectura, un plan a la vez), [ADR-0013](0013-planes-en-sharepoint-y-sqlite-solo-gestion.md) (SQLite solo para gestión) y [ADR-0016](0016-roles-appadmins-solo-verificacion.md) (roles y modo verificación)
- **Relacionado con**: ADR-0008, ADR-0010, ADR-0014, ADR-0015, ADR-0025, ADR-0028
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4

## Contexto
AppTecnicos v1.0.0 está publicada: los técnicos guardan un `PlanM-….json` por solución, cliente y fecha en la carpeta de SharePoint (ADR-0014, ADR-0015).

La vista **Control de Planes** de referencia (HTML de demostración en `Documentacion/`, fuera de git por tener datos de un cliente, ADR-0028) no es un visor: es un sistema de seguimiento por cliente con portafolio de plataformas, ciclo de vida del assessment en 9 etapas, control de calidad de la CSM, revisiones, estados de ejecución (Por programar → Programado → En ejecución → Aplicado → Verificado / Revertido), registro de horas, Gantt, dedicación y vista de gerencia. Todo se edita, con reglas por rol y separación de funciones.

El usuario decidió que AppAdmins sea **esa vista completa, con edición**, y no la versión de solo lectura que preveían ADR-0011 y ADR-0016.

Hallazgos técnicos de la vista:
- Todas las escrituras pasan por un adaptador `db` con la forma `db.doc(ruta).set(v)`, `db.doc(ruta).delete()` y `db.collection(c).onSnapshot(fn)`, sobre las colecciones `platforms`, `plans`, `reviews`, `acts`, `audit` y `meta/settings`. Sin `db`, guarda en `localStorage`.
- Las reglas por rol (`wPlan`, `wPlat`, `wRev`, `wAct`, `wMeta`) se comprueban **solo en el navegador**.
- Tiene su propio login con usuarios y hashes incrustados, y los datos del cliente (cliente, usuarios, plataformas, catálogo de planes, escenario demo) están en el mismo HTML.
- El modelo de plan es el mismo de `plan-publicado.schema.json` (`code`, `title`, `sev`, `phase`, `area`, `sec`, `steps`, `decision`, `decDate`, `decHist`, `state: 'aplic'`): el archivo de AppTecnicos se diseñó para esta vista (ADR-0014). Ya trae una función para sincronizar decisiones desde un archivo del assessment (`syncDecisions`, `previewSync`).

## Decisión

### Vista
- AppAdmins sirve la vista Control **con su diseño y su funcionalidad**, en una versión **genérica sin datos de clientes** que sí va en git: se quitan cliente, usuarios, plataformas, catálogo y escenario demo, y esos datos los entrega el servidor. La copia original sigue fuera de git.
- Se elimina el login interno de la vista: la sesión es la del servidor (ADR-0008).
- Los cambios a la vista se hacen con un script adicional y un reemplazo mínimo de los bloques de datos, como en AppTecnicos; el verificador de marcadores de clientes (ADR-0028) revisa la versión genérica.

### Datos
- **Portafolio por cliente**: el usuario elige un cliente y ve como plataformas las soluciones que tienen `PlanM` de ese cliente en la carpeta de SharePoint.
- **Importación**: de cada solución se toma el `PlanM` más reciente. Plataforma `id` = código de la solución en minúsculas; clave del plan = `<id>:<code>`. Las validaciones de clave de la vista se amplían a los patrones de `plan-publicado.schema.json` (solución de 2 a 12 caracteres, `code` `^[A-Z]{2,5}-\d{2,3}$`). Los planes "No aplica" y eliminados no se importan como planes activos.
- **Técnico del `PlanM`**: el campo `tecnico` corresponde al **Analista** de la plataforma. Al importar una solución nueva, se propone como analista si existe ese usuario; el Jefe confirma o cambia las asignaciones.
- **Decisión del cliente**: llega del `PlanM` por sincronización y el **administrador de la plataforma** puede corregirla en AppAdmins. La corrección queda en el historial de la decisión y en la bitácora; si un `PlanM` posterior trae otra decisión, la vista previa muestra la diferencia y el administrador elige.
- **Nuevo `PlanM` de una solución ya importada**: AppAdmins muestra la vista previa de cambios de la vista (planes nuevos, cambios de decisión, planes que ya no están, "aplicado en consola") y el **administrador de la plataforma** la aplica. Nunca se sobrescribe el seguimiento ya registrado (estados, horas, revisiones).
- **SQLite guarda el seguimiento**: plataformas con sus etapas, QA y asignaciones; planes con su estado de ejecución; revisiones; actividades y horas; ajustes; bitácora; además de usuarios, roles, permisos y códigos de acceso. Los `PlanM` de SharePoint siguen siendo la fuente del contenido del plan y de lo que registró el técnico, y no se modifican.
- **Adaptador `db` en el servidor**: un script de AppAdmins implementa `doc().set/delete` y `collection().onSnapshot` contra una API REST de Flask. `onSnapshot` se actualiza por consulta periódica (por ejemplo, cada 15 s) y al guardar.

### Seguridad
- **El servidor vuelve a comprobar todas las reglas por rol** de `wPlan`, `wPlat`, `wRev`, `wAct` y `wMeta`, incluida la separación de funciones (quien aplicó no verifica; quien respondió una observación no la cierra). Las comprobaciones del navegador quedan solo para la experiencia de uso.
- Cada escritura queda en la bitácora del servidor con usuario, fecha y valores antes y después.
- El alcance se filtra en el servidor: un usuario solo recibe los clientes y plataformas que tiene asignados.

### Roles (mezcla de la vista Control y ADR-0016)
| Rol | Qué hace |
|---|---|
| **Jefe de Customer Success** | Todo lo de la vista: asigna analista, CSM y administrador por plataforma, cambia ajustes y **gestiona usuarios, roles, permisos y alcances de AppAdmins** (no hay un rol aparte para esto). Ve todos los clientes. |
| **CSM** | Gestiona el assessment de sus plataformas: valida etapas del analista, QA, revisiones. |
| **Analista** | Ejecuta los planes de sus plataformas y registra horas. |
| **Administrador de la plataforma** | Registra la decisión del cliente, aplica la sincronización desde `PlanM`, ejecuta y da la aprobación final (Verificado). |
| **Auditor** | Lectura de todos los clientes y de la bitácora; sin escrituras. |

Se mantiene el modelo de permisos por rol con excepciones por usuario de ADR-0016.

## Alternativas consideradas
- **Solo lectura primero (ADR-0011, ADR-0016)**: más rápido, pero la mayoría de las vistas (etapas, QA, horas, Gantt) quedarían vacías: el `PlanM` no trae esos datos.
- **Reescribir la vista en plantillas de Flask**: más control, pero se pierde el diseño probado y duplica la lógica.
- **Guardar el seguimiento en SharePoint como JSON**: evita SQLite, pero no maneja escrituras concurrentes de varios usuarios ni consultas por cliente.

## Consecuencias
- **Positivas**: el equipo usa la vista que ya conoce; AppAdmins aprovecha el formato `PlanM` tal como se diseñó; el adaptador `db` permite integrar sin reescribir la vista.
- **Negativas / costos**:
  - SQLite pasa a tener datos de seguimiento de clientes: respaldos y control de acceso al servidor más estrictos.
  - Hay que portar a Python las reglas por rol de la vista y mantenerlas iguales en los dos lados.
  - La vista es grande (unas 2.400 líneas): adaptarla sin cambiar el diseño requiere pruebas E2E.

## Cumplimiento / verificación
- Pruebas del servidor por cada regla de rol: la escritura prohibida responde `403` aunque se salte el navegador.
- Prueba de que la vista genérica no contiene datos de clientes (marcadores, ADR-0028).
- Prueba de importación y sincronización con `PlanM` de muestra (`AppTecnicos/pruebas/contrato`).
- E2E: login, portafolio por cliente, cambio de estado de un plan y verificación con separación de funciones.
