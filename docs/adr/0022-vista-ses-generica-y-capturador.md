# ADR-0022 — AppTecnicos: vista SES genérica sin datos de cliente y capturador de políticas

- **Estado**: Reemplazado por [ADR-0024](0024-plantillas-de-planes-por-solucion.md)
- **Fecha de cambio de estado**: 2026-11-26
- **Fecha**: 2026-11-26
- **Decisores**: Usuario (Alvaro Sotelo) eligió la vista sin datos de cliente, el llenado manual y la vista genérica con capturador. El mecanismo técnico lo propuso el agente de IA.
- **Reemplaza a**: [ADR-0019](0019-apptecnicos-construccion-y-distribucion.md). Solo reemplaza el punto "el HTML original se guarda **sin modificar** en `AppTecnicos/src/vista/`"; el resto de ADR-0019 sigue vigente.
- **Resuelve**: el pendiente de [ADR-0018](0018-apptecnicos-flujo-de-plan-de-mejora.md) sobre cómo se cargan los perfiles de política de un cliente nuevo.
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 · `01-Comun-Transversal.md` (protección de datos de clientes)

## Contexto
El análisis de `Documentacion_Politicas_Symantec_SES_ACME V24 - Nov 1.html` mostró que la vista SES es un informe hecho a la medida de ACME:
- Los perfiles de política del cliente (144 campos en 10 pestañas, más listas de reglas CAB, firewall, dispositivos, exclusiones y escaneos) están escritos en el código (`seed()`).
- Higiene, cobertura, migración de SEPM, gobierno e integraciones se vuelven a llenar con datos de ACME cuando están vacíos (`hygSeed`, `covSeed`, `migSeed`, `ensure*`), y hay migraciones con cifras de ACME (`migrate*`).
- Hay textos del cliente fijos en pantalla (`CLIENT`, `CLIENT_S`, `CLI_DESC`, `CLI_SCOPE` y textos de análisis).
- El "modo edición" solo cambia estados y decisiones; **no hay pantalla para crear perfiles ni capturar valores de política**.

El usuario decidió:
- que no queden datos reales de clientes en git ni en el HTML distribuido;
- que el técnico capture manualmente las políticas del cliente;
- que la vista sirva para cualquier cliente.

## Opciones consideradas
1. **Vista genérica, derivada del original con parches + capturador de políticas.** Elegida.
   - Pros: sirve para cualquier cliente; no hay datos de clientes en git ni en el HTML.
   - Contras: es el camino más grande, y cada versión nueva del original exige volver a aplicar los parches.
2. **v1.0.0 con la vista ACME tal cual y la versión genérica después.**
   - Contras: datos de ACME en git y en el HTML distribuido mientras tanto.
3. **Una vista hecha a mano por cliente.**
   - Contras: no escala, y obliga a construir una vista por cliente.

## Decisión
- **Vista base sin datos de cliente**: el repositorio guarda en `AppTecnicos/src/vista/` una **vista base** derivada del original.
  - La genera un script reproducible, `AppTecnicos/herramientas/generar_vista_base.py` (solo biblioteca estándar), que lee el original desde `Documentacion/`. `Documentacion/` no se versiona.
  - El script aplica una lista documentada de **parches** que solo tocan:
    1. las fuentes de datos del cliente: `seed()`, `*Seed()` y las migraciones con cifras del cliente;
    2. las constantes y textos del cliente, que pasan a leerse de `meta` del plan activo (cliente, solución, técnico).
  - Diseño, CSS, reglas (`RULES`, `PLAN`), cálculo de planes y vistas **no cambian**.
  - Cada parche busca un ancla exacta. Si no la encuentra, el script **falla**, para detectar cambios en una versión nueva del original.
  - Una prueba verifica que la vista base no contiene marcadores de datos de cliente.
- **Plan nuevo vacío**: al crear un plan, el estado de la vista arranca sin perfiles y sin datos de higiene, cobertura, migración, gobierno ni integraciones. Los `ensure*` no vuelven a sembrar datos de un cliente.
- **Capturador de políticas** (módulo nuevo en `AppTecnicos/src/apptec/`):
  - permite crear, editar y eliminar perfiles (nombre, código, sistema operativo, alcance, equipos, grupos);
  - captura los valores de cada campo; el formulario se **genera a partir de `FIELDS`** de la vista (pestaña, sección, clave, etiqueta, tipo), así que se mantiene alineado con las reglas;
  - incluye editores para las listas: reglas CAB, reglas de firewall, lista de bloqueo de dispositivos, muestras de Allow List, escaneos y grupos.
- **Versión nueva del original**: se reemplaza el original en `Documentacion/`, se vuelve a ejecutar el script, se revisan los parches que fallen y se registra en `AppTecnicos/CHANGELOG.md`.
- **Pruebas**:
  - unitarias de los parches y del capturador;
  - E2E con Playwright: un plan vacío no muestra datos de ACME; capturar un perfil hace que se evalúen las reglas y se generen los planes de mejora.

## Consecuencias
- **Positivas**: una sola app para todos los clientes; sin datos reales de clientes en git ni en el HTML; las reglas y los planes de mejora siguen siendo los del original.
- **Negativas / costos**:
  - Más trabajo antes de la v1.0.0.
  - La vista ya no es byte a byte el original, aunque sí lo son el diseño y la lógica.
  - Mantener los parches cuando el original cambie.
  - Capturar 144 campos a mano es laborioso para el técnico.
- **Pendiente** 🔶: qué secciones, además de los perfiles de política, debe capturar el técnico en la v1.0.0 (higiene, cobertura, migración de SEPM, gobierno, integraciones), o si se ocultan hasta tener datos.
