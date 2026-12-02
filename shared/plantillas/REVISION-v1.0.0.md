# Revisión de las plantillas v1.0.0 (SES y ESC)

> **Sin vigencia desde 2026-12-02 (ADR-0029)**: ya no hay plantillas base por solución. El ingeniero genera el plan de cada cliente con IA. `SES.json` y `ESC.json` quedan como ejemplos del formato y datos de prueba.

**Para**: el equipo técnico que mantiene los planes de mejora de cada solución.
**Qué se pide**: revisar los planes de cada plantilla y responder las preguntas de la sección 3.

## 1. Qué son
En AppPlanesDeMejora el técnico carga la plantilla de su solución y llena, plan por plan, **Actual**, **Decisión** y **Observaciones** ([ADR-0024](../../docs/adr/0024-plantillas-de-planes-por-solucion.md)). Las plantillas no tienen datos de ningún cliente.

| Plantilla | Solución | Planes | Grupos |
|---|---|---|---|
| [SES.json](SES.json) | Symantec Endpoint Security | 28 | Políticas de la consola (PM) 10 · Cobertura del agente (COB) 2 · Higiene de consola (HIG) 3 · Tecnologías de protección (TEC) 2 · Gobierno y operación (GOB) 6 · Integraciones API (API) 4 · Integraciones disponibles (INT) 1 |
| [ESC.json](ESC.json) | Symantec Email Security.cloud | 25 | Configuraciones y políticas (PM) 8 · Tecnologías de protección (TEC) 4 · Cobertura del servicio (COB) 2 · Higiene de consola (HIG) 6 · Gobierno y operación (GOB) 5 |

**De dónde salieron**: se tomó el catálogo completo de planes de las vistas de referencia SES V24 y Assessment ESC, que se hicieron con datos de ACME. Los planes que la propia vista había retirado no se incluyeron.

**Qué se quitó o reescribió**:
- La columna "Actual" va vacía. En su lugar, cada plan tiene una guía (`curGuia`) que dice qué debe describir el técnico.
- Se reescribieron en genérico las frases con datos de ACME: nombres de políticas y reglas, dominios, cifras de equipos y correos, fechas, números de caso, hallazgos del informe, herramientas propias y menciones al sector financiero. Fueron 28 cambios en SES y 100 en ESC.
- Se conservaron las referencias genéricas: Broadcom (KB), NIST, ISO, CIS, MITRE, SFC y PCI DSS.

## 2. Cómo revisar
- Cada plan tiene:
  - las columnas de la tabla: ID (`code`), Plan (`title`), Prioridad (`sev`), Fase (`phase`), Recomendada (`rec`), Impacto (`impact`) y Esfuerzo (`effort`);
  - el detalle: riesgo (`risk`), impacto en el negocio (`biz`), impacto del cambio (`chgImpact`), justificación (`why`), recomendación de Broadcom (`s1`), pasos (`steps`), referencias (`refs`) y fuentes.
- Para proponer un cambio, edita el JSON o anota el código del plan y el cambio. Toda modificación sube la versión de la plantilla (`versionPlantilla`): usa 1.0.1 para correcciones de texto y 1.1.0 para planes nuevos o retirados.
- Antes de distribuir una plantilla, valídala: `python shared/herramientas/validar_plantillas.py`.

## 3. Preguntas para el equipo

### Ambas plantillas
1. **Códigos con huecos**: ESC conserva los códigos de la vista, así que faltan GOB-03, 04, 06 y 08. ¿Se mantienen, que es lo estable, o se renumeran?
2. **Fase frente a prioridad**: algunas fases vienen fijadas por la vista y no por la prioridad. En SES: TEC-01 (alta) está en fase 2, y API-02 y API-03 (media) en fase 1. En ESC: HIG-01 (baja) está en fase 1 por ser prerrequisito. ¿Se respetan?
3. **SFC y PCI DSS**: son marcos del sector financiero y aparecen en las referencias de todos los planes. ¿Se muestran siempre, o solo para clientes de ese sector?
4. **Campos extra de ESC**: la vista ESC tiene reversión (`rev`), dependencias (`dep`), duración (`dur`) y olas F1A/F1B, que el formato v1 no incluye. ¿Se agregan en una versión posterior? La reversión le sirve al técnico.

### SES
5. **HIG-03, "Renombrar las políticas cuyo nombre contradice su configuración"**: en la vista estaba atado a una política concreta del cliente. Se solapa con HIG-02. ¿Se mantiene, se fusiona o se elimina?
6. **TEC-01 (TDAD)**: se reescribió como condicional ("si hay servidores protegidos con otro EDR…"). ¿Es coherente para un cliente sin otro EDR?
7. **COB-01**: la meta "≥ 95 %" de cobertura, ¿es la meta estándar de Interlan?
8. **Recomendaciones menores**: la vista mostraba dos recomendaciones sin código, sobre notificaciones al usuario, que quedaron fuera. ¿Se agregan como planes de prioridad baja?
9. **"este dashboard"** en API-01 y HIG-03: se refiere a la herramienta de Interlan. ¿Lo cambiamos por "el informe del assessment"?

### ESC
10. **Planes muy ligados al caso ACME**, ya generalizados. ¿Siguen en el catálogo?
    - PM-05: filtrado por idioma; originalmente era japonés.
    - HIG-06: revisión de cuarentena.
    - GOB-05: posible cuenta comprometida, que es más un incidente que un plan.
    - GOB-01: incidentes ETDR.
11. **SFC calculado**: las referencias SFC de ESC se calcularon con una correspondencia aproximada desde NIST. La vista indicaba que había que validarlas con el área de cumplimiento.
