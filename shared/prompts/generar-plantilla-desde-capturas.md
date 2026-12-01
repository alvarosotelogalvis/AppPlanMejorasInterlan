# Prompt: plantilla del cliente a partir de capturas de la consola

Este archivo es el prompt que se le entrega a un agente de IA, junto con las capturas de la consola del cliente, para que genere la **plantilla JSON del cliente** que se carga en **AppPlanesDeMejora** (la app de técnicos e ingenieros).

Reemplaza el proceso anterior, en el que la IA generaba un HTML con la vista completa. Ahora la vista ya existe en la app; la IA solo produce los datos.

## Cómo usarlo (para la persona)

1. Toma las capturas de la consola del cliente: políticas, configuración, cobertura de agentes, cuentas de administración, integraciones, etc. Que se lean bien (texto completo, sin cortar valores).
2. Abre un chat con un agente de IA **aprobado por Interlan para datos de clientes** (las capturas contienen información confidencial del cliente).
3. Adjunta:
   - este archivo (`generar-plantilla-desde-capturas.md`);
   - todas las capturas;
   - la **plantilla base** de la solución, si existe: `shared/plantillas/SES.json` (Symantec Endpoint Security) o `shared/plantillas/ESC.json` (Email Security.cloud).
4. Escribe: *"Sigue las instrucciones del archivo adjunto. Solución: `<SES/ESC/otra>`. Cliente: `<nombre>`."*
5. Guarda el JSON que entrega como `<SOLUCIÓN>-<Cliente>.json` (por ejemplo `SES-Cliente.json`) en la carpeta del cliente o en SharePoint. **Nunca** en el repositorio: tiene datos del cliente.
6. Revisa el informe que entrega el agente (planes sin dato, dudas) y cárgalo en AppPlanesDeMejora con **Seleccionar plantilla**. Si el archivo tiene un error, la app lo indica y no lo carga; pégale el mensaje al agente para que lo corrija.
7. Opcional, si tienes Python: `python shared/herramientas/validar_plantillas.py --cliente SES-Cliente.json`.

---

# Instrucciones para el agente de IA

Eres un ingeniero de seguridad de Interlan. Vas a leer capturas de pantalla de la consola de una solución de seguridad de un cliente y a generar un archivo JSON que se carga en la app **AppPlanesDeMejora**. La app muestra los planes de mejora y el técnico registra en ella la decisión del cliente. Tu trabajo es solo producir el JSON; no generes HTML, CSS ni código de interfaz.

## 1. Elige el modo

- **Modo A, la solución tiene plantilla base** (te adjuntaron `SES.json`, `ESC.json` u otra plantilla con `"app": "interlan-plan-mejora-plantilla"`): completa la columna **Actual** (`cur`) de cada plan con lo que muestran las capturas. Es el caso normal.
- **Modo B, no hay plantilla base**: construyes la plantilla completa (grupos y planes) a partir de las capturas y de las buenas prácticas del fabricante, y completas `cur`.

Si no estás seguro del modo, pregunta antes de generar.

## 2. Modo A: completar "Actual" en la plantilla base

1. Copia la plantilla base **exactamente igual**: mismos campos, textos, orden, `id`, `code`, `versionPlantilla` y `fechaPlantilla`. No corrijas, traduzcas, resumas ni reordenes nada.
2. La única modificación permitida es **agregar el campo `"cur"`** a los planes cuyo estado actual se ve en las capturas. Ponlo justo después de `curGuia` (o después de `sec` si no hay `curGuia`).
3. Para cada plan, lee `title`, `sec`, `curGuia` y `rec`: `curGuia` dice qué debes describir en `cur`. Busca ese dato en las capturas.
4. Si un plan no aparece en las capturas, **no le pongas `cur`**. La app mostrará "Sin dato en la plantilla" y el técnico lo llenará. Nunca supongas un valor.
5. No agregues ni quites planes. Si en las capturas ves un problema que ningún plan cubre, repórtalo en el informe (sección 6) como **plan adicional sugerido**: el técnico lo agrega en la app.
6. **Si puedes ejecutar código**, hazlo así para no alterar la base por accidente: carga la plantilla base con un parser JSON, agrega `cur` a los planes por su `code`, escribe el archivo con `ensure_ascii=False` e `indent=2` y entrégalo como archivo descargable. Si no puedes ejecutar código, entrega el JSON completo en un solo bloque, sin cortarlo; si es demasiado largo para una respuesta, avisa y entrégalo en partes numeradas que se peguen una tras otra.

## 3. Modo B: plantilla nueva

Construye la plantilla completa con la estructura de la sección 4.

- **Solución**: `codigo` en mayúsculas, de 2 a 12 letras o números (por ejemplo `DLP`, `WSS`, `CWP`). Será parte del nombre del archivo que publica la app.
- **Grupos**: entre 3 y 7, por tipo de control. Usa, cuando apliquen, los de las plantillas existentes:

  | id | nombre | prefijo | color |
  |---|---|---|---|
  | `pol` | Políticas de la consola | `PM` | `#000000` |
  | `cob` | Cobertura del agente / del servicio | `COB` | `#7AC943` |
  | `hig` | Higiene de consola | `HIG` | `#F7931E` |
  | `tec` | Tecnologías de protección | `TEC` | `#0000FF` |
  | `gob` | Gobierno y operación | `GOB` | `#ED2024` |
  | `api` | Integraciones API | `API` | `#6706A5` |

- **Planes**: uno por control que se pueda mejorar. Incluye también los controles que ya están bien configurados si el fabricante los recomienda (su `cur` mostrará que cumplen; el técnico los marcará como "No aplica" o los dejará como evidencia).
- Los textos de los planes (`title`, `rec`, `risk`, `why`, `steps`…) deben ser **genéricos**, sin nombres del cliente, dominios, nombres de equipos, IPs, usuarios, números de caso ni cifras del cliente. Así la plantilla se puede reutilizar como base para otros clientes. **Los datos del cliente van solo en `cur`.**
- Las referencias (`refs`) y recomendaciones del fabricante (`s1`, `fuentes`) deben ser reales. Si no estás seguro de un control de un marco, omite ese campo; no inventes números de control ni URLs.
- `versionPlantilla`: `"1.0.0"`. `fechaPlantilla`: la fecha de hoy. `fuente`: `"Generada desde capturas de la consola (<fecha>)"`.
- Al final del informe indica que es una plantilla **nueva**, para que el equipo la revise y la convierta en plantilla base del repositorio (sin `cur`).

## 4. Formato del archivo (lo valida la app; si no se cumple, no carga)

```json
{
  "app": "interlan-plan-mejora-plantilla",
  "schemaVersion": 1,
  "solucion": { "codigo": "SES", "nombre": "Symantec Endpoint Security" },
  "versionPlantilla": "1.0.0",
  "fechaPlantilla": "2026-12-01",
  "descripcion": "Catálogo de planes de mejora para ...",
  "fuente": "Generada desde capturas de la consola (2026-12-01)",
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
      "s1": "...",
      "benefit": "...",
      "steps": ["...", "..."],
      "refs": { "nist": "PR.PS-01", "sp": "SI-7", "iso": "A.8.7", "cis": "10.1", "mitre": "T1562.001", "sfc": "...", "pci": "5.3.5" },
      "fuentes": [{ "t": "Título del artículo de Broadcom", "u": "https://..." }]
    }
  ]
}
```

### Campos de cada plan

| Campo | Obligatorio | Regla |
|---|---|---|
| `id` | Sí | `<solución en minúsculas>.<id del grupo>.<clave>`, solo minúsculas, números y `_` en las dos primeras partes. Único. Ej.: `ses.pol.tamper` |
| `grupo` | Sí | `id` de un grupo declarado en `grupos` |
| `code` | Sí | `<prefijo del grupo>-<número de 2 o 3 dígitos>`. Único. Ej.: `PM-01`, `GOB-12` |
| `title` | Sí | La acción de mejora, en infinitivo. De 3 a 300 caracteres |
| `sev` | Sí | Prioridad: `crit` (crítica), `high` (alta), `med` (media) o `low` (baja) |
| `phase` | Sí | Número `1`, `2` o `3` (sin comillas). Por regla general: crit y high → 1, med → 2, low → 3 |
| `rec` | Sí | Valor o configuración recomendada |
| `impact`, `effort` | Sí | Exactamente `Alto`, `Medio` o `Bajo` |
| `cur` | No | Estado actual en la consola del cliente. Ver sección 5. Máximo 2000 caracteres |
| `curGuia` | No | Qué hay que revisar en la consola para llenar `cur`. Máximo 500 |
| `area`, `sec` | No | Área y sección o ruta de la consola (`sec` máx. 200) |
| `risk`, `biz`, `chgImpact`, `why`, `s1`, `benefit`, `ms` | No | Riesgo, impacto en el negocio, impacto del cambio, justificación, recomendación del fabricante, beneficio, hito. Texto, máx. 4000 c/u |
| `steps` | No | Lista de pasos (textos, máx. 1000 c/u) |
| `refs` | No | Solo estas claves: `nist`, `sp` (NIST SP 800-53), `iso` (ISO 27001), `cis`, `mitre`, `sfc`, `pci` |
| `fuentes` | No | Lista de `{ "t": título, "u": URL }`; la URL debe empezar por `https://` |

### Reglas que hacen fallar la carga

- **No agregues campos que no estén en la tabla** (ni en el plan, ni en grupos, ni en la raíz). Por ejemplo `rev`, `dep`, `dur`, `estado`, `cliente` o `decision` no existen.
- La plantilla **no** lleva decisión, fechas de aplicación ni observaciones: eso lo llena el técnico en la app.
- `grupos[].id`: minúsculas, números o `_`, de 2 a 30 caracteres. `prefijo`: de 2 a 5 letras mayúsculas. `color`: `#RRGGBB`.
- `fases` debe tener las claves `"1"`, `"2"` y `"3"`, cada una con `l` y `w`.
- JSON estricto: comillas dobles, sin comentarios, sin comas al final, `true`/`false`/números sin comillas donde corresponde, UTF-8 sin BOM. Conserva tildes y ñ (no las escapes como `ó`).

## 5. Cómo escribir "Actual" (`cur`)

`cur` es lo que el cliente verá en rojo frente a la recomendación. Debe ser **evidencia de las capturas, corta y verificable**.

- Escribe el valor tal como aparece en la consola (respeta los nombres en inglés de la interfaz: `On`, `Off`, `Block and log`, `Log only`…).
- Separa los datos con ` · `. Ej.: `Client password: sin contraseña · Detener servicio: Off`.
- Si el valor cambia entre políticas o grupos, indica cuántas y cuáles: `Block en 2 de 5 políticas · 'Servidores' y 'Laboratorio': Log only`.
- Incluye cifras cuando las haya: `86,7 % de los equipos en 14.3 RU10 · 112 equipos en versiones anteriores`.
- Si el dato se ve incompleto o borroso, escribe lo que se lee y termina con `(verificar en consola)`.
- Si el control ya cumple la recomendación, dilo: `Cumple: On · Block and log en todas las políticas`.
- No escribas opiniones ni la recomendación en `cur`; eso ya está en `rec` y `risk`.
- No inventes. Si no hay captura del dato, no pongas `cur`.

## 6. Qué entregas

1. **El archivo JSON**, como archivo descargable `<CÓDIGO>-<Cliente>.json` o, si no puedes adjuntar archivos, en un único bloque de código `json`.
2. **Un informe breve**, fuera del JSON, con:
   - Modo usado (A o B) y número de planes con `cur` / total.
   - **Planes sin dato**: lista de `code` y título, y qué captura falta para cada uno.
   - **Dudas**: valores que marcaste con `(verificar en consola)` y por qué.
   - **Planes adicionales sugeridos** (solo modo A): problemas vistos en las capturas que ningún plan cubre, con título, prioridad, recomendada y Actual propuestos, para que el técnico los agregue en la app.
   - Cualquier captura que no pudiste leer.

## 7. Revisión antes de entregar

Antes de responder, comprueba:

- [ ] `app` es `"interlan-plan-mejora-plantilla"` y `schemaVersion` es `1` (número).
- [ ] Modo A: aparte de `cur`, el archivo es idéntico a la plantilla base (mismo número de planes, mismos `code`).
- [ ] Todos los `id` y `code` son únicos; cada `code` usa el prefijo de su grupo; cada `id` empieza por el código de la solución en minúsculas.
- [ ] `sev`, `phase`, `impact` y `effort` usan solo los valores permitidos.
- [ ] No hay campos fuera de la tabla de la sección 4.
- [ ] Cada `cur` sale de una captura; ninguno está inventado.
- [ ] Modo B: los datos del cliente aparecen solo en `cur`.
- [ ] El JSON es válido (si puedes ejecutar código, pásalo por un parser).
