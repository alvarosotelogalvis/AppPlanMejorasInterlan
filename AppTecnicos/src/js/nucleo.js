/* =========================================================================
   AppAssessmentsIngenieros · núcleo (lógica sin interfaz, probada con node:test)
   ADR-0014 (archivo publicado) · ADR-0017 (nombre) · ADR-0018 (flujo)
   ADR-0023 (columnas) · ADR-0024 (plantillas por solución) · ADR-0025 (decisión y aplicado) · ADR-0026 (Actual desde la plantilla) · ADR-0027 (Actual editable)
   ========================================================================= */
'use strict';

const APP_NOMBRE = 'AppAssessmentsIngenieros';
/* build.py reemplaza el marcador con AppTecnicos/VERSION; ejecutado desde src/ con Node (pruebas) se lee del archivo */
const APP_VERSION = (v => (v.startsWith('__') && typeof require === 'function')
  ? require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'VERSION'), 'utf8').trim() : v)('__APP_VERSION__');
const APP_PLANTILLA = 'interlan-plan-mejora-plantilla';
const APP_PUBLICADO = 'interlan-plan-mejora';
const SCHEMA_VERSION = 1;
const MAX_OBS = 2000;
const MAX_CUR = 2000;
const GRUPO_ADICIONAL = { id: 'adicionales', nombre: 'Planes adicionales', sub: 'Planes agregados por el técnico', prefijo: 'AD', color: '#6706A5' };

/* Estados de decisión: modelo de la vista SES (ADR-0025) */
const DEC = {
  pendiente: { l: 'Pendiente' }, aprobado: { l: 'Aprobado' },
  diferido: { l: 'Diferido' }, rechazado: { l: 'Rechazado' }
};
/* Estados del modelo ESC usados antes de la v1.0.0 → modelo SES (planes guardados durante las pruebas) */
const DEC_ANTERIOR = { en_curso: 'aprobado', implementado: 'aprobado', verificado: 'aprobado' };
const SEV_ORDEN = { crit: 0, high: 1, med: 2, low: 3 };
const NIVELES = ['Alto', 'Medio', 'Bajo'];
const REGEX_NOMBRE = /^PlanM-[A-Za-z0-9]+-[A-Za-z0-9]+-[A-Za-z0-9]+-(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])\d{4}(_\d+)?\.json$/;

/* ---------- textos y fechas ---------- */
function normalizar(txt) {
  return String(txt || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map(p => p[0].toUpperCase() + p.slice(1)).join('');
}
const dos = n => String(n).padStart(2, '0');
function fechaDDMMAAAA(d = new Date()) { return dos(d.getDate()) + dos(d.getMonth() + 1) + d.getFullYear(); }
function fechaISO(d = new Date()) { return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; }
/* ISO 8601 con desplazamiento local, ej. 2026-11-26T15:04:05-05:00 */
function isoLocal(d = new Date()) {
  const off = -d.getTimezoneOffset(), s = off >= 0 ? '+' : '-', a = Math.abs(off);
  return `${fechaISO(d)}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}${s}${dos(Math.floor(a / 60))}:${dos(a % 60)}`;
}
function recortar(v, max) { return String(v == null ? '' : v).slice(0, max); }

/* ---------- nombre del archivo publicado (ADR-0017) ---------- */
function nombreBase(meta, fecha = new Date()) {
  const seg = [meta.solucion, meta.cliente, meta.tecnico].map(normalizar);
  if (seg.some(s => !s)) throw new Error('Faltan datos para el nombre del archivo: solución, cliente y técnico deben tener letras o números.');
  return `PlanM-${seg[0]}-${seg[1]}-${seg[2]}-${fechaDDMMAAAA(fecha)}`;
}
function nombreValido(nombre) {
  if (!REGEX_NOMBRE.test(nombre)) return false;
  const m = nombre.match(/-(\d{2})(\d{2})(\d{4})(?:_\d+)?\.json$/);
  const d = +m[1], mes = +m[2], a = +m[3], f = new Date(a, mes - 1, d);
  return f.getFullYear() === a && f.getMonth() === mes - 1 && f.getDate() === d;
}

/* ---------- JSON canónico y hash (integridad, ADR-0014) ----------
   Claves ordenadas, sin espacios. Equivale en Python a
   json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':')). */
function canonico(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']';
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}';
}
async function sha256Hex(texto) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- plantillas (ADR-0024) ---------- */
function validarPlantilla(d) {
  const e = [];
  if (!d || typeof d !== 'object') return ['El archivo no es un objeto JSON.'];
  if (d.app !== APP_PLANTILLA) e.push('No es una plantilla de planes de mejora (campo "app").');
  if (d.schemaVersion !== SCHEMA_VERSION) e.push(`Versión de formato no soportada: ${d.schemaVersion}.`);
  if (!d.solucion || !/^[A-Z0-9]{2,12}$/.test(d.solucion.codigo || '') || !d.solucion.nombre) e.push('La plantilla no identifica la solución.');
  if (!/^\d+\.\d+\.\d+$/.test(d.versionPlantilla || '')) e.push('La plantilla no tiene versión válida.');
  if (!d.fases || ![1, 2, 3].every(n => d.fases[n] && d.fases[n].l)) e.push('La plantilla no define las fases 1, 2 y 3.');
  if (!Array.isArray(d.grupos) || !d.grupos.length) e.push('La plantilla no tiene grupos.');
  if (!Array.isArray(d.planes) || !d.planes.length) e.push('La plantilla no tiene planes.');
  if (e.length) return e;
  const grupos = new Set(d.grupos.map(g => g.id)), ids = new Set(), codes = new Set();
  d.planes.forEach((p, i) => {
    const r = `Plan ${i + 1}${p && p.code ? ' (' + p.code + ')' : ''}`;
    if (!p || typeof p !== 'object') { e.push(`${r}: no es un objeto.`); return; }
    if (!p.id || ids.has(p.id)) e.push(`${r}: id vacío o repetido.`);
    if (!p.code || codes.has(p.code)) e.push(`${r}: código vacío o repetido.`);
    ids.add(p.id); codes.add(p.code);
    if (!grupos.has(p.grupo)) e.push(`${r}: grupo no declarado.`);
    if (!p.title) e.push(`${r}: sin título.`);
    if (!(p.sev in SEV_ORDEN)) e.push(`${r}: prioridad inválida.`);
    if (![1, 2, 3].includes(p.phase)) e.push(`${r}: fase inválida.`);
    if (!p.rec) e.push(`${r}: sin recomendación.`);
    if (!NIVELES.includes(p.impact) || !NIVELES.includes(p.effort)) e.push(`${r}: impacto o esfuerzo inválido.`);
  });
  return e.slice(0, 20);
}

/* Campos que vienen de la plantilla y se conservan en el plan */
const CAMPOS_PLANTILLA = ['id', 'grupo', 'code', 'title', 'sev', 'phase', 'area', 'sec', 'curGuia', 'rec', 'impact', 'effort',
  'risk', 'biz', 'chgImpact', 'why', 's1', 'benefit', 'ms', 'steps', 'refs', 'fuentes'];
/* Campos que llena el técnico */
function camposTecnico() {
  return { cur: '', decision: 'pendiente', decDate: null, decHist: [], doneDate: null, observaciones: '', noAplica: false };
}
function copiar(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }

function crearPlan({ tecnico, cliente, plantilla, hashPlantilla, ahora = new Date() }) {
  tecnico = String(tecnico || '').trim(); cliente = String(cliente || '').trim();
  if (!tecnico || !normalizar(tecnico)) throw new Error('Escribe el nombre del técnico.');
  if (!cliente || !normalizar(cliente)) throw new Error('Escribe el nombre del cliente.');
  const err = validarPlantilla(plantilla);
  if (err.length) throw new Error('La plantilla no es válida: ' + err.join(' '));
  return {
    meta: { tecnico, cliente, solucion: plantilla.solucion.codigo, solucionNombre: plantilla.solucion.nombre },
    plantilla: { codigoSolucion: plantilla.solucion.codigo, versionPlantilla: plantilla.versionPlantilla, hash: hashPlantilla || null },
    fases: copiar(plantilla.fases),
    grupos: copiar(plantilla.grupos),
    planes: plantilla.planes.map(p => {
      const o = { origen: 'plantilla' };
      CAMPOS_PLANTILLA.forEach(k => { if (p[k] !== undefined) o[k] = copiar(p[k]); });
      /* "Actual" viene de la plantilla del cliente (ADR-0026); se guarda el valor original en curPlantilla
         para saber si el técnico lo actualizó (ADR-0027) */
      const cur = recortar(p.cur, MAX_CUR);
      return Object.assign(o, camposTecnico(), { cur }, cur ? { curPlantilla: cur } : {});
    }),
    planesEliminados: [],
    secuenciaAdicional: 0,
    creado: isoLocal(ahora),
    actualizado: isoLocal(ahora),
    publicaciones: []
  };
}

function buscar(plan, id) {
  const p = plan.planes.find(x => x.id === id);
  if (!p) throw new Error('No existe el plan ' + id);
  return p;
}
function tocar(plan, ahora) { plan.actualizado = isoLocal(ahora); }

/* Decisión con fecha automática e historial. Si deja de ser Aprobado se desmarca
   "Aplicado en consola", igual que en la vista SES (ADR-0025). */
function setDecision(plan, id, nuevo, ahora = new Date()) {
  if (!(nuevo in DEC)) throw new Error('Decisión no válida: ' + nuevo);
  const p = buscar(plan, id);
  if (p.noAplica) throw new Error('El plan está marcado como "No aplica".');
  const antes = p.decision;
  if (antes === nuevo) return p;
  p.decision = nuevo;
  p.decDate = nuevo === 'pendiente' ? null : fechaISO(ahora);
  p.decHist = (p.decHist || []).concat([{ de: antes, a: nuevo, fecha: isoLocal(ahora) }]);
  if (nuevo !== 'aprobado') p.doneDate = null;
  tocar(plan, ahora);
  return p;
}

/* "Aplicado en consola": casilla que el técnico marca solo en planes aprobados; guarda la fecha (ADR-0025) */
function setAplicado(plan, id, valor, ahora = new Date()) {
  const p = buscar(plan, id);
  if (p.noAplica) throw new Error('El plan está marcado como "No aplica".');
  if (valor && p.decision !== 'aprobado') throw new Error('Solo se marca como aplicado un plan aprobado por el cliente.');
  p.doneDate = valor ? fechaISO(ahora) : null;
  tocar(plan, ahora);
  return p;
}

/* Lleva al modelo actual los planes guardados con los estados ESC anteriores (sin efecto en planes nuevos) */
function migrarDecisiones(plan) {
  let n = 0;
  (plan.planes || []).forEach(p => {
    if (p.decision in DEC_ANTERIOR) { p.decision = DEC_ANTERIOR[p.decision]; n++; }
    if (p.decision !== 'aprobado') p.doneDate = null;
  });
  return n;
}

/* Planes de la plantilla: el técnico escribe Observaciones y puede actualizar "Actual" (ADR-0027) */
const EDITABLES_PLANTILLA = ['cur', 'observaciones'];
const EDITABLES_ADICIONAL = ['cur', 'observaciones', 'title', 'rec', 'sev', 'phase', 'impact', 'effort', 'sec', 'area'];
function setCampo(plan, id, campo, valor, ahora = new Date()) {
  const p = buscar(plan, id);
  const permitidos = p.origen === 'propio' ? EDITABLES_ADICIONAL : EDITABLES_PLANTILLA;
  if (!permitidos.includes(campo)) throw new Error(`El campo "${campo}" no se puede editar en este plan.`);
  if (campo === 'sev' && !(valor in SEV_ORDEN)) throw new Error('Prioridad no válida.');
  if (campo === 'phase') { valor = +valor; if (![1, 2, 3].includes(valor)) throw new Error('Fase no válida.'); }
  if ((campo === 'impact' || campo === 'effort') && !NIVELES.includes(valor)) throw new Error('Nivel no válido.');
  if (campo === 'title' || campo === 'rec') { valor = String(valor || '').trim(); if (!valor) throw new Error('El campo no puede quedar vacío.'); }
  if (typeof valor === 'string') valor = recortar(valor, campo === 'observaciones' ? MAX_OBS : MAX_CUR);
  p[campo] = valor;
  tocar(plan, ahora);
  return p;
}

/* "No aplica" exige el motivo en Observaciones (ADR-0024) */
/* "Actual" de un plan de la plantilla distinto del que trajo la plantilla (ADR-0027) */
function curModificado(p) {
  return !!p && p.origen === 'plantilla' && String(p.cur || '').trim() !== String(p.curPlantilla || '').trim();
}
function restaurarCur(plan, id, ahora = new Date()) {
  const p = buscar(plan, id);
  if (p.origen !== 'plantilla') throw new Error('Solo los planes de la plantilla tienen un valor original.');
  p.cur = p.curPlantilla || '';
  tocar(plan, ahora);
  return p;
}

function setNoAplica(plan, id, valor, motivo, ahora = new Date()) {
  const p = buscar(plan, id);
  if (valor) {
    const m = String(motivo == null ? p.observaciones : motivo).trim();
    if (!m) throw new Error('Escribe en Observaciones el motivo por el que el plan no aplica.');
    p.observaciones = recortar(m, MAX_OBS);
  }
  p.noAplica = !!valor;
  tocar(plan, ahora);
  return p;
}

function agregarPlan(plan, datos, ahora = new Date()) {
  const title = String(datos.title || '').trim(), rec = String(datos.rec || '').trim();
  if (!title) throw new Error('Escribe el nombre del plan de mejora.');
  if (!rec) throw new Error('Escribe la recomendación.');
  const sev = datos.sev in SEV_ORDEN ? datos.sev : 'med';
  const phase = [1, 2, 3].includes(+datos.phase) ? +datos.phase : ({ crit: 1, high: 1, med: 2, low: 3 })[sev];
  if (!plan.grupos.some(g => g.id === GRUPO_ADICIONAL.id)) plan.grupos.push(copiar(GRUPO_ADICIONAL));
  const usado = c => plan.planes.some(x => x.code === c) || plan.planesEliminados.some(x => x.code === c);
  let n = (plan.secuenciaAdicional || 0) + 1;
  while (usado(`${GRUPO_ADICIONAL.prefijo}-${dos(n)}`)) n++;
  plan.secuenciaAdicional = n;
  const code = `${GRUPO_ADICIONAL.prefijo}-${dos(n)}`;
  const p = Object.assign({
    origen: 'propio', id: `${plan.meta.solucion.toLowerCase()}.${GRUPO_ADICIONAL.id}.p${n}`, grupo: GRUPO_ADICIONAL.id, code,
    title: recortar(title, 300), sev, phase,
    impact: NIVELES.includes(datos.impact) ? datos.impact : 'Medio', effort: NIVELES.includes(datos.effort) ? datos.effort : 'Medio',
    rec: recortar(rec, MAX_CUR)
  }, datos.sec ? { sec: recortar(datos.sec, 200) } : {}, camposTecnico());
  if (datos.cur) p.cur = recortar(datos.cur, MAX_CUR);
  plan.planes.push(p);
  tocar(plan, ahora);
  return p;
}

function eliminarPlan(plan, id, ahora = new Date()) {
  const p = buscar(plan, id);
  plan.planes = plan.planes.filter(x => x !== p);
  plan.planesEliminados.push({ id: p.id, code: p.code, title: p.title, origen: p.origen, fecha: isoLocal(ahora), plan: p });
  tocar(plan, ahora);
  return p;
}
function restaurarPlan(plan, id, ahora = new Date()) {
  const i = plan.planesEliminados.findIndex(x => x.id === id);
  if (i < 0) throw new Error('No existe el plan eliminado ' + id);
  if (!plan.planesEliminados[i].plan) throw new Error('Este plan se eliminó antes de la última publicación y no se puede restaurar.');
  const [e] = plan.planesEliminados.splice(i, 1);
  plan.planes.push(e.plan);
  tocar(plan, ahora);
  return e.plan;
}

function ordenar(planes, grupos) {
  const gi = Object.fromEntries(grupos.map((g, i) => [g.id, i]));
  const num = c => +(String(c).split('-')[1] || 0);
  return planes.slice().sort((a, b) => (gi[a.grupo] - gi[b.grupo]) || (SEV_ORDEN[a.sev] - SEV_ORDEN[b.sev]) || (num(a.code) - num(b.code)));
}

function resumen(plan) {
  const ps = plan.planes, act = ps.filter(p => !p.noAplica);
  const porPrioridad = { crit: 0, high: 0, med: 0, low: 0 }, porDecision = Object.fromEntries(Object.keys(DEC).map(k => [k, 0]));
  act.forEach(p => { porPrioridad[p.sev]++; porDecision[p.decision]++; });
  return {
    total: ps.length, aplicables: act.length, noAplica: ps.length - act.length,
    eliminados: plan.planesEliminados.length, adicionales: ps.filter(p => p.origen === 'propio').length,
    porPrioridad, porDecision,
    porFase: { 1: act.filter(p => p.phase === 1).length, 2: act.filter(p => p.phase === 2).length, 3: act.filter(p => p.phase === 3).length },
    aplicados: act.filter(p => p.decision === 'aprobado' && p.doneDate).length
  };
}

/* ---------- archivo publicado ---------- */
function estadoControl(p) { return p.decision === 'aprobado' && p.doneDate ? 'aplic' : null; }

/* Condiciones que impiden publicar (el resto son avisos en la interfaz) */
function erroresPublicacion(plan) {
  const e = [];
  plan.planes.filter(p => p.noAplica && !String(p.observaciones || '').trim())
    .forEach(p => e.push(`${p.code}: está marcado "No aplica" y falta el motivo en Observaciones.`));
  plan.planes.filter(p => !String(p.title || '').trim() || !String(p.rec || '').trim())
    .forEach(p => e.push(`${p.code}: falta el nombre o la recomendación.`));
  return e;
}

/* validar=false solo para respaldos: guardan el trabajo aunque aún tenga pendientes que impiden publicar */
function armarPaquete(plan, ahora = new Date(), { validar = true } = {}) {
  const err = validar ? erroresPublicacion(plan) : [];
  if (err.length) throw new Error('No se puede guardar el plan todavía: ' + err.join(' '));
  const planes = ordenar(plan.planes, plan.grupos).map(p => {
    const o = copiar(p);
    o.state = estadoControl(p);
    return o;
  });
  return {
    app: APP_PUBLICADO,
    schemaVersion: SCHEMA_VERSION,
    generadoEn: isoLocal(ahora),
    generadoPor: { app: APP_NOMBRE, version: APP_VERSION },
    meta: copiar(plan.meta),
    plantilla: copiar(plan.plantilla),
    fases: copiar(plan.fases),
    grupos: copiar(plan.grupos),
    resumen: resumen(plan),
    planes,
    planesEliminados: plan.planesEliminados.map(e => ({ id: e.id, code: e.code, title: e.title, origen: e.origen, fecha: e.fecha })),
    creado: plan.creado
  };
}
async function firmar(paquete) {
  const sinIntegridad = Object.assign({}, paquete); delete sinIntegridad.integridad;
  return Object.assign(sinIntegridad, { integridad: { algoritmo: 'SHA-256', hash: await sha256Hex(canonico(sinIntegridad)) } });
}
async function verificarIntegridad(paquete) {
  if (!paquete || !paquete.integridad || paquete.integridad.algoritmo !== 'SHA-256') return false;
  const sin = Object.assign({}, paquete); delete sin.integridad;
  return (await sha256Hex(canonico(sin))) === paquete.integridad.hash;
}

/* Retomar: convierte un archivo publicado en el plan activo (ADR-0024) */
function validarPublicado(d) {
  const e = [];
  if (!d || typeof d !== 'object') return ['El archivo no es un objeto JSON.'];
  if (d.app !== APP_PUBLICADO) e.push('No es un plan de mejora publicado (campo "app").');
  if (d.schemaVersion !== SCHEMA_VERSION) e.push(`Versión de formato no soportada: ${d.schemaVersion}.`);
  if (!d.meta || !d.meta.tecnico || !d.meta.cliente || !d.meta.solucion) e.push('El archivo no tiene técnico, cliente y solución.');
  if (!d.plantilla || !d.fases || !Array.isArray(d.grupos) || !Array.isArray(d.planes)) e.push('Al archivo le faltan secciones del plan.');
  if (!e.length) d.planes.forEach((p, i) => {
    if (!p || !p.id || !p.code || !(p.decision in DEC || p.decision in DEC_ANTERIOR)) e.push(`Plan ${i + 1}: datos incompletos.`);
  });
  return e.slice(0, 20);
}
function planDesdePublicado(d, ahora = new Date()) {
  const err = validarPublicado(d);
  if (err.length) throw new Error('El archivo no es válido: ' + err.join(' '));
  const planes = d.planes.map(p => { const o = copiar(p); delete o.state; return Object.assign(camposTecnico(), o); });
  const adic = planes.filter(p => p.origen === 'propio').map(p => +(String(p.id).split('.p')[1] || 0));
  migrarDecisiones({ planes });
  return {
    meta: copiar(d.meta), plantilla: copiar(d.plantilla), fases: copiar(d.fases), grupos: copiar(d.grupos),
    planes,
    planesEliminados: (d.planesEliminados || []).map(e => Object.assign({}, e, { plan: null })),
    secuenciaAdicional: Math.max(0, ...adic),
    creado: d.creado || d.generadoEn || isoLocal(ahora),
    actualizado: isoLocal(ahora),
    publicaciones: [],
    retomadoDe: { generadoEn: d.generadoEn || null, version: d.generadoPor && d.generadoPor.version || null }
  };
}

/* Qué tipo de archivo es: plantilla o plan publicado */
function tipoArchivo(d) {
  if (d && d.app === APP_PLANTILLA) return 'plantilla';
  if (d && d.app === APP_PUBLICADO) return 'publicado';
  return null;
}

const NUCLEO = {
  APP_NOMBRE, APP_VERSION, APP_PLANTILLA, APP_PUBLICADO, SCHEMA_VERSION, MAX_OBS, DEC, SEV_ORDEN, NIVELES, GRUPO_ADICIONAL, REGEX_NOMBRE,
  normalizar, fechaDDMMAAAA, fechaISO, isoLocal, nombreBase, nombreValido, canonico, sha256Hex,
  validarPlantilla, crearPlan, setDecision, setAplicado, migrarDecisiones, setCampo, curModificado, restaurarCur, setNoAplica, agregarPlan, eliminarPlan, restaurarPlan,
  ordenar, resumen, erroresPublicacion, armarPaquete, firmar, verificarIntegridad, validarPublicado, planDesdePublicado, tipoArchivo
};
if (typeof module === 'object' && module.exports) module.exports = NUCLEO;
