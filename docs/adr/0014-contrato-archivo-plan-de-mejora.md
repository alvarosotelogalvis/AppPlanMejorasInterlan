# ADR-0014 — Contrato y nombre del archivo de plan de mejora

- **Estado**: Aceptado; sección "Nombre del archivo" reemplazada por [ADR-0017](0017-nombre-archivo-con-anio-de-4-digitos.md); campos de cada plan ampliados por [ADR-0023](0023-columnas-estandar-del-plan-con-observaciones.md) (columna Observaciones); origen de los planes reemplazado por [ADR-0024](0024-plantillas-de-planes-por-solucion.md) (plantillas, sin `origen.S`)
- **Fecha**: 2026-11-25
- **Fecha de cambio de estado**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo) definió el nombre del archivo; estructura propuesta por agente de IA
- **Relacionado con**: ADR-0011, ADR-0013, ADR-0015
- **Origen en la guía**: `03-API-Backend.md` §7 (validación, JSON Schema) · `01-Comun-Transversal.md` §15 (contratos)

## Contexto
- El JSON que hoy exporta la vista SES (`politicas_ses_acme_<fecha>.json`) contiene solo el estado `S` (políticas, decisiones, ejecución). **Los planes no vienen en él**: la vista los calcula en tiempo de ejecución (`RULES`, `PLAN`, `consItems()`), con códigos `PM-NN` que se recalculan en cada render.
- La vista Control de Planes solo sincroniza *decisiones* sobre un catálogo fijo; no puede construir planes desde ese JSON.
- Quien verifica en AppAdmins debe identificar qué archivo cargar por su nombre.

## Decisión
### Nombre del archivo
`PlanM-<Solucion>-<Cliente>-<Tecnico>-<ddmmaa>.json` — ej. `PlanM-SES-ACME-JuanPerez-251125.json`
- Cada segmento se normaliza: sin tildes ni espacios, solo `A-Z a-z 0-9`, en *CamelCase* (el guion es el separador). Ej. "José Pérez" → `JosePerez`.
- Si ya existe un archivo con ese nombre ese día, se agrega un consecutivo: `…-251125_2.json` (nunca se sobrescribe).
- AppAdmins lista y ordena por la fecha del nombre y la fecha de modificación de SharePoint (el formato `ddmmaa` no ordena alfabéticamente).

### Contenido (JSON Schema versionado en `shared/`)
```jsonc
{
  "app": "interlan-plan-mejora",
  "schemaVersion": 1,
  "generadoEn": "2026-11-25T15:04:05-05:00",
  "generadoPor": { "app": "AppTecnicos", "version": "1.0.0", "vista": "SES V24" },
  "meta": { "solucion": "SES", "cliente": "ACME", "tecnico": "Juan Pérez" },
  "resumen": { "total": 12, "porPrioridad": {"crit":0,"high":5,"med":4,"low":3}, "porDecision": {"pendiente":12} },
  "planes": [ /* un objeto por plan, con los campos del modelo de plan de la vista Control:
     key, platform, code, srcKey, title, sev, phase, area, sec, cur, rec, risk, biz, chgImpact, why, s1,
     refs{nist,sp,iso,cis,mitre,sfc,pci}, impact, effort, benefit, ms, steps[{t,done,doneDate}],
     decision, decDate, state, owner, planEnd, doneDate, chg, notes, aff[] (perfiles afectados) */ ],
  "origen": { "vista": "ses", "storeKey": "acme-ses-policies-v1", "schema": 1, "S": { /* estado SES completo */ } },
  "integridad": { "algoritmo": "SHA-256", "hash": "<hash del contenido sin este campo>" }
}
```
- Los planes se generan **al publicar**, con las mismas funciones de la vista SES, y se **congelan** (código, texto actual→recomendada, perfiles afectados) en el archivo.
- Mapeo SES → modelo Control: `plan.change` → `chgImpact`; `steps[]` → `steps[{t,done:false}]`; `S.decisions[k].st` → `decision`; `S.exec[k]` → `state/owner/planEnd/doneDate/chg/notes`; `S.applied[k]` → `state:'aplic'`; `srcKey` = clave de decisión de SES (`pol:r_pwd`).
- `origen.S` permite reabrir o auditar el estado completo del assessment.
- **Integridad**: el hash detecta corrupción o ediciones accidentales; **no** es una firma (quien edite el archivo puede recalcularlo). La autoría y el historial confiables los da SharePoint.
- Cambios incompatibles del contrato → `schemaVersion` nuevo; AppAdmins soporta la versión actual y la anterior.

## Consecuencias
- **Positivas**: AppAdmins no necesita replicar el motor de reglas de SES; el archivo es autocontenido y legible.
- **Negativas / costos**: si cambia la vista SES (nueva versión), hay que verificar el mapeo con las pruebas de contrato de `shared/`.

## Cumplimiento / verificación
Pruebas de contrato: AppTecnicos genera un archivo que valida contra el JSON Schema; AppAdmins rechaza archivos que no validan, con un mensaje claro.
