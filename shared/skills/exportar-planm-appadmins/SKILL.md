---
name: exportar-planm-appadmins
description: Úsala cuando generes o modifiques un tablero HTML de assessment de Interlan (vista de una solución de seguridad con planes de mejora y decisiones del cliente). Agrega el botón "Exportar plan para AppAdmins", que descarga el archivo PlanM-*.json con el formato que lee AppAdmins, sin que el ingeniero tenga que convertir nada.
---

# Exportar el plan del tablero para AppAdmins (PlanM)

## Para qué sirve
Los tableros HTML de assessment tienen un botón **Exportar** que guarda el estado del tablero para restaurarlo después. Ese JSON **no** lo entiende AppAdmins. Esta skill agrega un segundo botón, **Exportar plan para AppAdmins**, que genera `PlanM-<SOLUCIÓN>-<Cliente>-<Ingeniero>-<ddmmaaaa>.json`, con los planes de mejora y las decisiones del cliente, en el formato que AppAdmins valida (`shared/esquemas/plan-publicado.schema.json`). El ingeniero guarda ese archivo en la carpeta de planes de SharePoint y AppAdmins lo lee con **Volver a leer la carpeta**.

## Qué debes hacer
1. **No cambies el botón Exportar existente** ni su JSON: el tablero lo usa para importar y restaurar su estado.
2. Agrega el botón junto a las herramientas del tablero:
   ```html
   <button class="btn sm" id="bPlanM" title="Generar el PlanM con los planes y las decisiones para AppAdmins (guárdalo en la carpeta de planes de SharePoint)">Exportar plan para AppAdmins</button>
   ```
3. Escribe el **adaptador** `PLANM_ORIGEN` (sección "Adaptador"): es lo único que depende de cómo el tablero guarda sus datos.
4. Copia el **motor** (sección "Motor") **sin cambios**, después del adaptador, dentro del único `<script>` del tablero y después de que existan los datos y el botón.
5. Verifica con la lista de la sección "Verificación" antes de entregar.

## Adaptador (`PLANM_ORIGEN`)
Objeto global que el motor consulta en el momento de exportar, para que lleve las decisiones actuales.

| Miembro | Obligatorio | Qué devuelve |
|---|---|---|
| `solucion` | Sí | Código de la solución: de 2 a 12 letras mayúsculas o números (`SES`, `ESC`, `DLP`…). Debe ser el mismo en todos los tableros y PlanM de esa solución |
| `solucionNombre` | Sí | Nombre del producto, por ejemplo `Symantec Email Security.cloud` |
| `cliente` | Sí | Nombre del cliente tal como lo usa AppAdmins (máx. 80). Usa siempre el mismo nombre para el mismo cliente: AppAdmins agrupa por él |
| `grupos()` | Sí | Lista `{ id, nombre, sub?, prefijo, color? }`. `id`: minúsculas, números o `_`; `prefijo`: 2 a 5 letras mayúsculas; `color`: `#RRGGBB` |
| `planes()` | Sí | Planes vigentes del tablero, con la forma de la tabla siguiente |
| `fases()` | No | `{1: {l, w}, 2: {l, w}, 3: {l, w}}`. Por defecto: Inmediata 0–30, Corto plazo 30–60, Consolidación 60–90 días |
| `eliminados()` | No | Planes que el ingeniero quitó del tablero: `{ clave, grupo, code, title }` |
| `alExportar(nombre)` | No | Se llama al exportar; úsalo para registrar el evento en la bitácora del tablero y guardar |

Cada plan que devuelve `planes()`:

| Campo | Obligatorio | Regla |
|---|---|---|
| `clave` | Sí | Parte estable del id: minúsculas, números o `_`, máx. 40. Describe el control, no el número (`spf_dmarc`, no `pm01`). **No la cambies entre versiones del tablero**: con ella AppAdmins reconoce el mismo plan en cada PlanM nuevo |
| `grupo` | Sí | `id` de un grupo de `grupos()` |
| `code` | Sí | `<prefijo del grupo>-<2 o 3 dígitos>`, por ejemplo `PM-01`. Único |
| `title`, `rec` | Sí | Plan de mejora (máx. 300) y configuración recomendada (máx. 2000) |
| `sev` | Sí | `crit`, `high`, `med` o `low` |
| `phase` | No | 1, 2 o 3. Si falta: crit/high → 1, med → 2, low → 3 |
| `impact`, `effort` | No | `Alto`, `Medio` o `Bajo` (por defecto `Medio`) |
| `cur` | No | Estado actual en la consola (lo que se ve en rojo). Máx. 2000 |
| `area`, `sec`, `curGuia` | No | Área, sección o ruta de la consola, y qué se revisa |
| `risk`, `biz`, `chgImpact`, `why`, `s1`, `benefit`, `ms` | No | Riesgo, impacto al negocio, impacto del cambio (agrega aquí la reversión si el tablero la tiene), justificación, recomendación del fabricante, beneficio e hitos (texto; une duración e hitos con ` · `) |
| `steps` | No | Lista de pasos |
| `refs` | No | `{ nist, sp, iso, cis, mitre, sfc, pci }`, solo textos |
| `fuentes` | No | Lista `{ t, u }`; solo se exportan las URL `https://` |
| `estado` | Sí | Estado de la decisión en el tablero: `pendiente`, `aprobado`, `en_curso`, `implementado`, `verificado`, `diferido` o `rechazado` |
| `fechaEstado` | No | Fecha `aaaa-mm-dd` de la decisión |
| `noAplica`, `observaciones` | No | Si `noAplica` es `true`, `observaciones` debe traer el motivo |

### Cómo traduce el motor los estados
AppAdmins usa cuatro decisiones y la casilla "Aplicado en consola":

| Estado del tablero | Decisión | Aplicado en consola |
|---|---|---|
| `pendiente` | Pendiente | No |
| `aprobado`, `en_curso` | Aprobado | No |
| `implementado`, `verificado` | Aprobado | Sí, con la fecha del estado |
| `diferido`, `rechazado` | Igual | No |

Cuando el estado se transforma (`en_curso`, `implementado`, `verificado`), el original queda en Observaciones: `Estado en el tablero: Verificado (2026-12-05).`

### Ejemplo de adaptador (tablero ESC)
Este tablero guarda los planes en `ITEMS` (con `allPlanItems()`), los grupos en `MODS`, las decisiones en `S.decisions[id] = { st, date }`, las fuentes en `SRC` y la copia original en `BASE`. Adáptalo a las estructuras de tu tablero:

```js
/* ===== PlanM para AppAdmins · adaptador de este tablero (lo escribe el agente) ===== */
const PLANM_ORIGEN = {
  solucion: 'ESC',
  solucionNombre: PRODUCT,
  cliente: CLIENT,
  grupos: () => MODS.map(m => ({ id: m.id, nombre: m.name, sub: m.sub, prefijo: m.code, color: m.color })),
  fases: () => PHASES,
  planes: () => allPlanItems().map(x => {
    const P = x.plan || {}, d = (S.decisions || {})[x.id] || {};
    return {
      clave: String(x.id).replace(/^p_/, '').toLowerCase().replace(/[^a-z0-9_]/g, '_'),
      grupo: x.mod, code: x.code, title: P.title, sev: x.sev, phase: x.phase,
      area: x.p && x.p.name, sec: x.sec, cur: P.cur, rec: P.rec, impact: P.impact, effort: P.effort,
      risk: P.risk, biz: P.biz, chgImpact: [P.change, x.rev ? 'Reversión: ' + x.rev : ''].filter(Boolean).join(' '),
      why: P.why, s1: P.s1, benefit: P.benefit,
      ms: [x.dur ? 'Duración estimada: ' + x.dur : '', ...(x.ms || []).map(([f, t]) => `F${f}: ${t}`)].filter(Boolean).join(' · '),
      steps: P.steps, refs: P.refs, fuentes: (P.src || []).map(k => SRC[k]).filter(Boolean),
      estado: d.st || 'pendiente', fechaEstado: d.date
    };
  }),
  eliminados: () => { const v = new Set(ITEMS.map(x => x.id));
    return BASE.ITEMS.filter(x => !v.has(x.id)).map(x => ({ clave: String(x.id).replace(/^p_/, '').toLowerCase().replace(/[^a-z0-9_]/g, '_'), grupo: x.mod, code: x.code, title: x.plan.title })); },
  alExportar: nombre => { logChange('Sistema', `Exportación del plan para AppAdmins (${nombre})`); save(); }
};
```

## Motor
Cópialo tal cual. Valida los datos del adaptador (si algo no cumple, muestra un mensaje con los planes y las reglas que fallan y no genera el archivo), arma el PlanM, lo firma y lo guarda: en Edge o Chrome abre la ventana "Guardar como" para elegir la carpeta de SharePoint sincronizada; en otros navegadores lo descarga.

```js
/* ===== PlanM para AppAdmins · motor (copiar sin cambios) =====
   Contrato: shared/esquemas/plan-publicado.schema.json de AppPlanMejoras (app "interlan-plan-mejora", schemaVersion 1).
   Necesita el objeto PLANM_ORIGEN (adaptador del tablero) y un botón con id="bPlanM". */
const PLANM_MOTOR = (() => {
  const GENERADOR = { app: 'AppAssessmentsIngenieros', version: '1.1.1' };
  const CLAVE_ING = 'interlan-planm-ingeniero';
  /* estado del tablero → [decisión, aplicado en consola] */
  const ESTADOS = { pendiente: ['pendiente', false], aprobado: ['aprobado', false], en_curso: ['aprobado', false],
    implementado: ['aprobado', true], verificado: ['aprobado', true], diferido: ['diferido', false], rechazado: ['rechazado', false] };
  const NOMBRE_ESTADO = { en_curso: 'En curso', implementado: 'Implementado', verificado: 'Verificado' };
  const NIVELES = ['Alto', 'Medio', 'Bajo'], SEV = ['crit', 'high', 'med', 'low'], FASE_SEV = { crit: 1, high: 1, med: 2, low: 3 };
  const dos = n => String(n).padStart(2, '0');
  const fecha = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  const isoLocal = d => { const o = -d.getTimezoneOffset(), s = o >= 0 ? '+' : '-', a = Math.abs(o);
    return `${fecha(d)}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}${s}${dos(Math.floor(a / 60))}:${dos(a % 60)}`; };
  const normalizar = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map(p => p[0].toUpperCase() + p.slice(1)).join('');
  const txt = (v, max) => { const s = String(v == null ? '' : v).trim(); return max ? s.slice(0, max) : s; };
  /* JSON canónico: claves ordenadas y sin espacios. Igual a json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':')) */
  function canonico(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']';
    return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}';
  }
  async function sha256(t) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  function limpiar(o) {
    Object.keys(o).forEach(k => {
      const v = o[k];
      if (v === undefined || (v === '' && k !== 'cur' && k !== 'observaciones') || (Array.isArray(v) && !v.length && k !== 'decHist')
        || (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) delete o[k];
    });
    return o;
  }
  function plan(x, sol, ahora, errores) {
    const r = `Plan ${x.code || x.clave || '?'}`;
    const [decision, aplicado] = ESTADOS[x.estado || 'pendiente'] || (errores.push(`${r}: estado desconocido "${x.estado}".`), ESTADOS.pendiente);
    const f = /^\d{4}-\d{2}-\d{2}$/.test(x.fechaEstado || '') ? x.fechaEstado : fecha(ahora);
    if (!/^[a-z0-9_]{1,40}$/.test(x.clave || '')) errores.push(`${r}: "clave" debe ser minúsculas, números o _ (es la parte estable del id).`);
    if (!/^[A-Z]{2,5}-\d{2,3}$/.test(x.code || '')) errores.push(`${r}: "code" debe ser PREFIJO-NN, por ejemplo PM-01.`);
    if (!SEV.includes(x.sev)) errores.push(`${r}: "sev" debe ser crit, high, med o low.`);
    if (!txt(x.title)) errores.push(`${r}: falta el título.`);
    if (!txt(x.rec)) errores.push(`${r}: falta la recomendación.`);
    if (x.noAplica && !txt(x.observaciones)) errores.push(`${r}: "No aplica" exige el motivo en observaciones.`);
    const cur = txt(x.cur, 2000);
    const notas = [txt(x.observaciones), NOMBRE_ESTADO[x.estado] ? `Estado en el tablero: ${NOMBRE_ESTADO[x.estado]} (${f}).` : ''].filter(Boolean).join(' ');
    const fase = [1, 2, 3].includes(+x.phase) ? +x.phase : (FASE_SEV[x.sev] || 2);
    return limpiar({
      id: `${sol.toLowerCase()}.${x.grupo}.${x.clave}`, origen: 'plantilla', grupo: x.grupo, code: x.code,
      title: txt(x.title, 300), sev: x.sev, phase: fase, area: txt(x.area), sec: txt(x.sec, 200), curGuia: txt(x.curGuia, 500),
      rec: txt(x.rec, 2000), impact: NIVELES.includes(x.impact) ? x.impact : 'Medio', effort: NIVELES.includes(x.effort) ? x.effort : 'Medio',
      risk: txt(x.risk), biz: txt(x.biz), chgImpact: txt(x.chgImpact), why: txt(x.why), s1: txt(x.s1), benefit: txt(x.benefit), ms: txt(x.ms),
      steps: (x.steps || []).map(s => txt(s)).filter(Boolean),
      refs: Object.fromEntries(Object.entries(x.refs || {}).filter(([, v]) => typeof v === 'string' && v.trim())),
      fuentes: (x.fuentes || []).filter(s => s && /^https:\/\//.test(s.u || '')).map(s => ({ t: txt(s.t) || s.u, u: s.u })),
      cur, curPlantilla: cur || undefined,
      decision: x.noAplica ? 'pendiente' : decision,
      decDate: x.noAplica || decision === 'pendiente' ? null : f,
      decHist: x.noAplica || decision === 'pendiente' ? [] : [{ de: 'pendiente', a: decision, fecha: isoLocal(new Date(f + 'T12:00:00')) }],
      doneDate: !x.noAplica && aplicado ? f : null, state: !x.noAplica && aplicado ? 'aplic' : null,
      observaciones: txt(notas, 2000), noAplica: !!x.noAplica
    });
  }
  async function paquete(ingeniero, ahora = new Date()) {
    const O = PLANM_ORIGEN, sol = O.solucion, errores = [];
    if (!/^[A-Z0-9]{2,12}$/.test(sol || '')) errores.push('PLANM_ORIGEN.solucion debe tener de 2 a 12 letras mayúsculas o números.');
    if (!txt(O.cliente) || !normalizar(O.cliente)) errores.push('Falta PLANM_ORIGEN.cliente.');
    if (!txt(O.solucionNombre)) errores.push('Falta PLANM_ORIGEN.solucionNombre.');
    const grupos = O.grupos().map(g => limpiar({ id: g.id, nombre: txt(g.nombre), sub: txt(g.sub), prefijo: g.prefijo, color: g.color }));
    const planes = O.planes().map(x => plan(x, sol, ahora, errores));
    const ids = new Set(), codes = new Set(), gr = new Set(grupos.map(g => g.id));
    planes.forEach(p => {
      if (ids.has(p.id)) errores.push(`Id repetido: ${p.id}.`); ids.add(p.id);
      if (codes.has(p.code)) errores.push(`Código repetido: ${p.code}.`); codes.add(p.code);
      if (!gr.has(p.grupo)) errores.push(`${p.code}: el grupo "${p.grupo}" no está en PLANM_ORIGEN.grupos().`);
      const g = grupos.find(x => x.id === p.grupo); if (g && !String(p.code).startsWith(g.prefijo + '-')) errores.push(`${p.code}: no usa el prefijo ${g.prefijo} de su grupo.`);
    });
    if (!planes.length) errores.push('El tablero no tiene planes.');
    if (errores.length) throw new Error(errores.slice(0, 15).join(' '));
    const act = planes.filter(p => !p.noAplica), porPrioridad = { crit: 0, high: 0, med: 0, low: 0 }, porDecision = { pendiente: 0, aprobado: 0, diferido: 0, rechazado: 0 };
    act.forEach(p => { porPrioridad[p.sev]++; porDecision[p.decision]++; });
    const eliminados = (O.eliminados ? O.eliminados() : []).map(e => ({ id: `${sol.toLowerCase()}.${e.grupo}.${e.clave}`, code: e.code, title: txt(e.title) || e.code, origen: 'plantilla', fecha: isoLocal(ahora) }));
    const fases = O.fases ? O.fases() : { 1: { l: 'Fase 1 · Inmediata', w: '0 – 30 días' }, 2: { l: 'Fase 2 · Corto plazo', w: '30 – 60 días' }, 3: { l: 'Fase 3 · Consolidación', w: '60 – 90 días' } };
    const p = {
      app: 'interlan-plan-mejora', schemaVersion: 1, generadoEn: isoLocal(ahora), generadoPor: GENERADOR,
      meta: { tecnico: ingeniero, cliente: txt(O.cliente, 80), solucion: sol, solucionNombre: txt(O.solucionNombre) },
      plantilla: { codigoSolucion: sol, versionPlantilla: '1.0.0', hash: await sha256(canonico(O.planes().map(x => [x.clave, x.code, x.title, x.rec]))) },
      fases: Object.fromEntries([1, 2, 3].map(n => [String(n), { l: txt(fases[n].l), w: txt(fases[n].w) }])),
      grupos: grupos.filter(g => planes.some(x => x.grupo === g.id)),
      resumen: { total: planes.length, aplicables: act.length, noAplica: planes.length - act.length, eliminados: eliminados.length, adicionales: 0, porPrioridad, porDecision,
        porFase: { 1: act.filter(x => x.phase === 1).length, 2: act.filter(x => x.phase === 2).length, 3: act.filter(x => x.phase === 3).length },
        aplicados: act.filter(x => x.state === 'aplic').length },
      planes, planesEliminados: eliminados, creado: isoLocal(ahora)
    };
    p.integridad = { algoritmo: 'SHA-256', hash: await sha256(canonico(p)) };
    return p;
  }
  function aviso(m) { if (typeof toast === 'function') toast(m); else alert(m); }
  function descargar(nombre, contenido) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }));
    a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function exportar() {
    let ing = ''; try { ing = localStorage.getItem(CLAVE_ING) || ''; } catch (e) { /* sin almacenamiento */ }
    ing = prompt('Nombre del ingeniero que entrega el plan (va en el archivo):', ing);
    if (ing === null) return; ing = ing.trim();
    if (!normalizar(ing)) { aviso('Escribe el nombre del ingeniero.'); return; }
    try { localStorage.setItem(CLAVE_ING, ing); } catch (e) { /* sin almacenamiento */ }
    let p; try { p = await paquete(ing); } catch (e) { alert('No se pudo generar el plan para AppAdmins:\n' + e.message); return; }
    const h = new Date(), nombre = `PlanM-${p.meta.solucion}-${normalizar(p.meta.cliente)}-${normalizar(ing)}-${dos(h.getDate())}${dos(h.getMonth() + 1)}${h.getFullYear()}.json`;
    const contenido = JSON.stringify(p, null, 2) + '\n';
    if (PLANM_ORIGEN.alExportar) try { PLANM_ORIGEN.alExportar(nombre); } catch (e) { /* opcional */ }
    if (window.showSaveFilePicker) {
      try {
        const f = await showSaveFilePicker({ suggestedName: nombre, types: [{ description: 'Plan de mejora (JSON)', accept: { 'application/json': ['.json'] } }] });
        const w = await f.createWritable(); await w.write(contenido); await w.close(); aviso(`Plan guardado: ${f.name}`); return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    descargar(nombre, contenido); aviso('Plan descargado: cópialo a la carpeta de planes de SharePoint.');
  }
  return { paquete, exportar, canonico };
})();
document.getElementById('bPlanM').onclick = PLANM_MOTOR.exportar;
```

## Reglas que no se pueden romper
- `app` es `interlan-plan-mejora`, `schemaVersion` es `1` y `generadoPor` es `{ "app": "AppAssessmentsIngenieros", "version": "X.Y.Z" }`: AppAdmins solo acepta esos generadores.
- La **firma** `integridad.hash` es el SHA-256 del JSON canónico de todo el archivo menos `integridad` (claves ordenadas, sin espacios, sin escapar tildes). Si cambias cualquier valor después de firmar, AppAdmins rechaza el archivo con "La firma de integridad no coincide".
- `decision` solo puede ser `pendiente`, `aprobado`, `diferido` o `rechazado`. `doneDate` y `state` solo van en planes aprobados.
- No agregues campos a la raíz, a `meta`, a `plantilla` ni a `integridad`: el esquema los rechaza.
- El archivo se llama `PlanM-<SOLUCIÓN>-<Cliente>-<Ingeniero>-<ddmmaaaa>.json`, con cliente e ingeniero sin tildes ni espacios (`EmpresaEjemplo`, `JosePerez`).
- El tablero no debe cargar recursos externos: el motor usa solo APIs del navegador (`crypto.subtle`, `showSaveFilePicker`).

## Verificación
- [ ] El botón **Exportar** original sigue funcionando igual.
- [ ] Al pulsar **Exportar plan para AppAdmins** pide el nombre del ingeniero y genera `PlanM-….json`, sin errores en la consola del navegador.
- [ ] El archivo tiene todos los planes del tablero y las decisiones que se ven en pantalla.
- [ ] Si puedes ejecutar código, valídalo como lo hace AppAdmins, desde la raíz del repositorio AppPlanMejoras:
  ```powershell
  .venv\Scripts\python -c "import sys; sys.path.insert(0, 'AppAdmins'); from appadmins import carpeta; from pathlib import Path; p = Path(sys.argv[1]); r = carpeta.validar(p.name, p.read_bytes()); print('Válido' if r.valido else 'No válido: ' + r.error)" "<ruta del PlanM>"
  ```
- [ ] Guardado en la carpeta de planes de SharePoint, AppAdmins lo muestra con **Volver a leer la carpeta**.
