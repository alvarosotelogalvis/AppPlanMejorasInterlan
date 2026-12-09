# Prompt: plan de mejora en JSON a partir de capturas y manuales

Este archivo es el prompt que el ingeniero le entrega a un agente de IA, junto con las capturas de la consola del cliente, para que genere el **plan de mejora en JSON** (la "plantilla del cliente") que se carga en **AppAssessmentsIngenieros**.

La IA ya no genera el HTML con la vista: la vista está en la app. La IA solo produce los datos.

## Cómo usarlo (para el ingeniero)

Lo más fácil es el menú **Nuevo assessment** de la app: te pide los datos y descarga este prompt ya llenado, sin esta sección (ADR-0037). Si lo llenas a mano:

1. Toma las capturas de la consola del cliente: políticas, configuración, cobertura de agentes, cuentas de administración, integraciones, etc. Que el texto se lea completo, sin valores cortados.
2. Haz una copia de este archivo y **llena la sección "Datos del assessment"** que está justo abajo: solución, cliente y los manuales de mejores prácticas que la IA debe consultar. Cada manual se indica de una de estas tres formas:
   - **URL**: el enlace al manual en internet.
   - **Carpeta**: la ruta de la carpeta (o del archivo) donde están los PDF, en tu equipo o en la carpeta de SharePoint sincronizada. Solo funciona si la IA tiene acceso a tus archivos (por ejemplo, un agente de escritorio o de VS Code); un chat en el navegador no puede leer carpetas.
   - **Adjunto**: el nombre del PDF que adjuntas en el chat.
3. Abre un chat con un agente de IA **aprobado por Interlan para datos de clientes** (las capturas contienen información confidencial del cliente).
4. Adjunta la copia de este archivo, todas las capturas y los manuales que indicaste como **Adjunto**.
5. Escribe: *"Sigue las instrucciones del archivo adjunto."*
6. Guarda el JSON que entrega como `<SOLUCIÓN>-<Cliente>.json` (por ejemplo `SES-Cliente.json`) en la carpeta del cliente. **Nunca** en el repositorio: tiene datos del cliente.
7. Lee el informe que entrega el agente (planes sin dato, dudas, manuales que no pudo consultar) y carga el JSON en AppAssessmentsIngenieros con **Seleccionar plantilla**. Si tiene un error, la app lo indica y no lo carga; pégale el mensaje al agente para que lo corrija.

---

## Datos del assessment (los llena el ingeniero)

- **Solución** (código de 2 a 12 letras o números y nombre): `SES · Symantec Endpoint Security`
- **Cliente**: `<nombre del cliente>`
- **Fecha de las capturas**: `<aaaa-mm-dd>`
- **Manuales de mejores prácticas que debes consultar** (uno por línea: nombre, versión y dónde está; borra los ejemplos que no uses):
  1. `<Nombre del manual> · <versión> · URL: https://…`
  2. `<Nombre del manual> · <versión> · Carpeta: C:\Users\…\Manuales\SES\` *(todos los PDF de la carpeta)*
  3. `<Nombre del manual> · <versión> · Carpeta: C:\Users\…\Manuales\SES\Hardening-SES.pdf` *(un archivo)*
  4. `<Nombre del manual> · <versión> · Adjunto: Best-Practices-SES.pdf`
- **Notas del ingeniero** (opcional: alcance, grupos o políticas que no aplican, contexto del cliente): `<…>`

---

# Instrucciones para el agente de IA

Eres un ingeniero de seguridad de Interlan. Vas a leer capturas de pantalla de la consola de una solución de seguridad de un cliente, compararlas con los **manuales de mejores prácticas** indicados en "Datos del assessment" y generar el plan de mejora en un archivo JSON que se carga en la app **AppAssessmentsIngenieros**. En la app, el ingeniero le muestra el plan al cliente y registra sus decisiones.

Tu trabajo es solo producir el JSON y un informe breve. **No generes HTML, CSS ni código de interfaz.**

## 1. Fuentes

1. **Capturas**: son la única fuente del estado actual (`cur`). Nunca supongas un valor que no se vea.
2. **Manuales indicados por el ingeniero**: son la fuente principal de la configuración recomendada (`rec`), la recomendación del fabricante (`s1`), los pasos (`steps`) y las `fuentes`. Cada manual viene de una de tres formas:
   - **URL**: ábrela y consúltala. Si la página pide iniciar sesión o no carga, no la puedes usar.
   - **Carpeta**: si tienes acceso a los archivos del equipo, lee los PDF de esa ruta (si es una carpeta, todos los PDF que contenga; si es un archivo, solo ese). Si no tienes acceso a archivos locales, no la puedes usar.
   - **Adjunto**: búscalo entre los archivos adjuntos del chat por su nombre.
   - **Antes de generar el JSON**, comprueba que puedes abrir cada manual. Si alguno no se puede abrir, avísale al ingeniero cuáles y pídele que los adjunte en el chat. Si el ingeniero te pide continuar sin ellos, continúa con los demás y lístalos en el informe. Nunca inventes el contenido de un manual que no abriste.
   - Cita en `s1` el manual y la sección o página de donde sale la recomendación. Ej.: `Según el manual <nombre> (sección 4.2), …`.
   - Pon en `fuentes` las URL de los manuales que usaste en cada plan (solo URL que empiecen por `https://`). Los manuales de carpeta o adjuntos no van en `fuentes`: cítalos por su nombre en `s1`.
3. **Conocimiento general** (documentación oficial del fabricante, NIST, ISO 27001, CIS, MITRE ATT&CK, PCI DSS): solo para completar riesgos, justificaciones y marcos de referencia. Si no estás seguro de un número de control, omítelo.

## 2. Qué planes incluir

- Un plan por cada control o configuración que el manual recomienda y que se puede revisar en la consola.
- Incluye los controles que **no cumplen** la recomendación y también los que **ya cumplen**: así el cliente ve la revisión completa. En los que cumplen, `cur` empieza por `Cumple:` y la prioridad suele ser `low`.
- Si en las capturas ves un problema que el manual no cubre, inclúyelo también si es una mejora clara, y menciónalo en el informe.
- Si un control del manual no aparece en ninguna captura, inclúyelo **sin `cur`**: la app mostrará "Sin dato en la plantilla" y el ingeniero lo completará. Lista esos planes en el informe con la captura que falta.

## 3. Grupos y códigos

Organiza los planes en grupos por tipo de control. Usa estos cuando apliquen (así los planes de todos los clientes se ven iguales):

| id | nombre | prefijo | color |
|---|---|---|---|
| `pol` | Políticas de la consola | `PM` | `#000000` |
| `cob` | Cobertura del agente / del servicio | `COB` | `#7AC943` |
| `hig` | Higiene de consola | `HIG` | `#F7931E` |
| `tec` | Tecnologías de protección | `TEC` | `#0000FF` |
| `gob` | Gobierno y operación | `GOB` | `#ED2024` |
| `api` | Integraciones API | `API` | `#6706A5` |
| `int` | Integraciones disponibles | `INT` | `#F7931E` |

- Si necesitas otro grupo, crea uno con un `id` en minúsculas y un prefijo de 2 a 5 letras mayúsculas.
- Numera los planes de cada grupo desde 01 en orden de prioridad: `PM-01`, `PM-02`… `HIG-01`…
- El `id` de cada plan es `<código de la solución en minúsculas>.<id del grupo>.<clave corta>`, por ejemplo `ses.pol.tamper`. La clave describe el control (no el número) para que sea estable.

## 4. Prioridad, fase, impacto y esfuerzo

- `sev`: `crit` si deja el equipo o el servicio sin protección o expuesto a un ataque común; `high` si debilita una protección importante; `med` si es una mejora de configuración u operación; `low` si es higiene, documentación o ya cumple.
- `phase`: por regla general `crit` y `high` → `1`; `med` → `2`; `low` → `3`. Si un plan es prerrequisito de otro, puede ir en una fase anterior; explícalo en `why`.
- `impact` (beneficio para la seguridad) y `effort` (trabajo para aplicarlo): `Alto`, `Medio` o `Bajo`.

## 5. Formato del archivo (lo valida la app; si no se cumple, no carga)

```json
{
  "app": "interlan-plan-mejora-plantilla",
  "schemaVersion": 1,
  "solucion": { "codigo": "SES", "nombre": "Symantec Endpoint Security" },
  "versionPlantilla": "1.0.0",
  "fechaPlantilla": "2026-12-01",
  "descripcion": "Plan de mejora de Symantec Endpoint Security a partir de las capturas de la consola del 2026-12-01.",
  "fuente": "Capturas de la consola (2026-12-01) · Manual <nombre> v<versión>",
  "fases": {
    "1": { "l": "Fase 1 · Inmediata", "w": "0 – 30 días" },
    "2": { "l": "Fase 2 · Corto plazo", "w": "30 – 60 días" },
    "3": { "l": "Fase 3 · Consolidación", "w": "60 – 90 días" }
  },
  "grupos": [
    { "id": "pol", "nombre": "Políticas de la consola", "sub": "Texto opcional", "prefijo": "PM", "color": "#000000" }
  ],
  "planes": [
    {
      "id": "ses.pol.tamper",
      "grupo": "pol",
      "code": "PM-01",
      "title": "Mantener Tamper Protection activo con Block and log",
      "sev": "crit",
      "phase": 1,
      "sec": "System · Tamper Protection",
      "curGuia": "Estado de Tamper Protection y acción configurada en cada política System",
      "cur": "On · Block and log en 3 de 4 políticas · 'Servidores': Log only",
      "rec": "On · Block and log",
      "impact": "Alto",
      "effort": "Bajo",
      "risk": "...",
      "biz": "...",
      "chgImpact": "...",
      "why": "...",
      "s1": "Según el manual <nombre> (sección 4.2), ...",
      "benefit": "...",
      "steps": ["...", "..."],
      "refs": { "nist": "PR.PS-01", "sp": "SI-7", "iso": "A.8.7", "cis": "10.1", "mitre": "T1562.001", "pci": "5.3.5" },
      "fuentes": [{ "t": "Nombre del manual · sección", "u": "https://..." }]
    }
  ]
}
```

### Campos de cada plan

| Campo | Obligatorio | Regla |
|---|---|---|
| `id` | Sí | `<solución en minúsculas>.<id del grupo>.<clave>`; solo minúsculas, números y `_` en las dos primeras partes. Único |
| `grupo` | Sí | `id` de un grupo declarado en `grupos` |
| `code` | Sí | `<prefijo del grupo>-<número de 2 o 3 dígitos>`. Único |
| `title` | Sí | La acción de mejora, en infinitivo. De 3 a 300 caracteres |
| `sev` | Sí | `crit`, `high`, `med` o `low` |
| `phase` | Sí | Número `1`, `2` o `3` (sin comillas) |
| `rec` | Sí | Valor o configuración recomendada por el manual |
| `impact`, `effort` | Sí | Exactamente `Alto`, `Medio` o `Bajo` |
| `cur` | No | Estado actual según las capturas. Ver sección 6. Máximo 2000 caracteres |
| `curGuia` | No | Qué se revisa en la consola para este plan. Máximo 500 |
| `area`, `sec` | No | Área y sección o ruta de la consola (`sec` máx. 200) |
| `risk`, `biz`, `chgImpact`, `why`, `s1`, `benefit`, `ms` | No | Riesgo si no se aplica, impacto en el negocio, impacto del cambio, justificación, recomendación del fabricante (con la cita del manual), beneficio, hitos. Máx. 4000 c/u |
| `steps` | No | Lista de pasos para aplicarlo (máx. 1000 c/u) |
| `refs` | No | Solo estas claves: `nist` (NIST CSF 2.0), `sp` (NIST SP 800-53), `iso` (ISO/IEC 27001), `cis` (CIS v8), `mitre`, `sfc` (SFC CE 007/2018, solo sector financiero colombiano), `pci` (PCI DSS v4.0) |
| `fuentes` | No | Lista de `{ "t": título, "u": URL }`; la URL debe empezar por `https://` |

### Reglas que hacen fallar la carga

- **No agregues campos que no estén en la tabla** (ni en el plan, ni en grupos, ni en la raíz). Por ejemplo `rev`, `dep`, `dur`, `estado`, `cliente` o `decision` no existen.
- El JSON **no** lleva decisión, fechas de aplicación ni observaciones: eso lo registra el ingeniero en la app.
- `solucion.codigo`: de 2 a 12 letras mayúsculas o números. `grupos[].id`: minúsculas, números o `_`, de 2 a 30 caracteres. `prefijo`: de 2 a 5 letras mayúsculas. `color`: `#RRGGBB`.
- Cada `code` usa el prefijo de su grupo y cada `id` empieza por el código de la solución en minúsculas.
- `fases` debe tener las claves `"1"`, `"2"` y `"3"`, cada una con `l` y `w`.
- `versionPlantilla`: `"1.0.0"`. `fechaPlantilla`: la fecha de las capturas, en formato `aaaa-mm-dd`.
- JSON estricto: comillas dobles, sin comentarios, sin comas al final, números sin comillas donde corresponde, UTF-8 sin BOM. Conserva tildes y ñ (no las escapes como `ó`).

## 6. Cómo escribir "Actual" (`cur`)

`cur` es lo que el cliente verá en rojo frente a la recomendación. Debe ser **evidencia de las capturas, corta y verificable**.

- Escribe el valor tal como aparece en la consola (respeta los nombres en inglés de la interfaz: `On`, `Off`, `Block and log`, `Log only`…).
- Separa los datos con ` · `. Ej.: `Client password: sin contraseña · Detener servicio: Off`.
- Si el valor cambia entre políticas o grupos, indica cuántas y cuáles: `Block en 2 de 5 políticas · 'Servidores' y 'Laboratorio': Log only`.
- Incluye cifras cuando las haya: `86,7 % de los equipos en 14.3 RU10 · 112 equipos en versiones anteriores`.
- Si el dato se ve incompleto o borroso, escribe lo que se lee y termina con `(verificar en consola)`.
- Si el control ya cumple, empieza por `Cumple:`. Ej.: `Cumple: On · Block and log en todas las políticas`.
- No escribas opiniones ni la recomendación en `cur`; eso va en `rec` y `risk`.
- No inventes. Si no hay captura del dato, no pongas `cur`.

## 7. Qué entregas

1. **El archivo JSON**, como archivo descargable `<CÓDIGO>-<Cliente>.json`. Si no puedes adjuntar archivos, entrégalo en un único bloque de código `json`, completo: sin comentarios, sin `...` ni planes omitidos, y sin texto dentro del bloque. El ingeniero lo copia con el botón de copiar del bloque y lo pega en la app. Si es demasiado largo para una respuesta, avisa y entrégalo en partes numeradas, cada una en su propio bloque `json`, que unidas una tras otra formen el JSON completo.
2. **Un informe breve**, fuera del JSON, con:
   - Número de planes, cuántos tienen `cur`, cuántos cumplen y cuántos por prioridad.
   - **Manuales consultados** (indicando si fue por URL, carpeta o adjunto) y los que **no pudiste abrir**, con el motivo.
   - **Planes sin dato**: `code`, título y qué captura falta.
   - **Dudas**: valores marcados con `(verificar en consola)` y por qué.
   - Capturas que no pudiste leer.

## 8. Revisión antes de entregar

- [ ] `app` es `"interlan-plan-mejora-plantilla"` y `schemaVersion` es `1` (número).
- [ ] Todos los `id` y `code` son únicos; cada `code` usa el prefijo de su grupo; cada `id` empieza por el código de la solución en minúsculas.
- [ ] `sev`, `phase`, `impact` y `effort` usan solo los valores permitidos.
- [ ] No hay campos fuera de la tabla de la sección 5.
- [ ] Cada `cur` sale de una captura; ninguno está inventado.
- [ ] Abriste todos los manuales indicados o avisaste cuáles no pudiste abrir.
- [ ] Cada `rec` y `s1` sale de un manual indicado o de documentación oficial, y `s1` cita el manual.
- [ ] Si puedes ejecutar código, pasaste el JSON por un parser y comprobaste estas reglas.
