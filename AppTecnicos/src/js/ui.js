/* =========================================================================
   AppAssessmentsIngenieros · interfaz
   Reproduce la estructura y los componentes de la vista de referencia (cabecera, menú lateral,
   tabla de plan de mejora, detalle +, chips de prioridad/impacto/esfuerzo/fase/decisión) y
   agrega las acciones del técnico (ADR-0024).
   ========================================================================= */
'use strict';

const N = NUCLEO;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SEV = { crit: { l: 'Crítico' }, high: { l: 'Alto' }, med: { l: 'Medio' }, low: { l: 'Bajo' } };
const SEVCSS = { crit: 'var(--il-red)', high: 'var(--il-orange)', med: 'var(--il-yellow)', low: 'var(--il-blue)' };
const FASE_COLOR = { 1: '#ED2024', 2: '#F7931E', 3: '#0000FF' };
const FW = [
  ['nist', 'NIST CSF 2.0'], ['sp', 'NIST SP 800-53'], ['iso', 'ISO/IEC 27001'], ['cis', 'CIS v8'],
  ['mitre', 'MITRE ATT&CK'], ['sfc', 'SFC CE 007/2018'], ['pci', 'PCI DSS v4.0']
];
const ICON = {
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
  pub: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 7.97"/><path d="M12 12v9m0-9l-3 3m3-3l3 3"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/></svg>',
  bad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  guia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.3-2.5 3.9M12 17v.01"/></svg>',
  copiar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
  bajar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3"/></svg>',
  cv: '<svg class="sp-cv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>'
};

/* Vista para el cliente (ADR-0030): copia de la app tal como se cargó (antes de dibujar nada), que se exporta
   con el plan incrustado en #datosCliente. Si ese bloque existe, la página es la vista del cliente: solo lectura,
   sin guardar nada en el navegador y sin las acciones del técnico. */
const HTML_APP = '<!doctype html>\n' + document.documentElement.outerHTML;
const DATOS_CLIENTE = (() => {
  const s = document.getElementById('datosCliente'); if (!s) return null;
  try { const d = JSON.parse(s.textContent); return d && d.plan && Array.isArray(d.plan.planes) ? d : null; } catch (e) { return null; }
})();
const MODO_CLIENTE = !!DATOS_CLIENTE;

function cargarActivo() { const p = Almacen.cargarPlan(); if (p) N.migrarDecisiones(p); return p; }
let PLAN = MODO_CLIENTE ? DATOS_CLIENTE.plan : cargarActivo();
const ui = {
  view: PLAN ? 'plan' : 'inicio', edit: !MODO_CLIENTE, open: {}, q: '',
  f: { grupo: 'all', sev: 'all', phase: 'all', dec: 'all' },
  nuevo: { plantilla: null, hash: null, archivo: '' }, modoArchivo: null, carpeta: null,
  asis: { paso: 1, datos: null }  // asistente "Nuevo assessment" (ADR-0037)
};

/* ---------- utilidades de interfaz ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 3200); }
function setSaved(ok) { const s = $('#saveState'); s.classList.toggle('bad', !ok); s.innerHTML = `<span class="dot"></span>${ok ? 'Guardado local' : 'No se pudo guardar'}`; }
function guardar() { if (MODO_CLIENTE) return; setSaved(PLAN ? Almacen.guardarPlan(PLAN) : true); }
let tGuardar = null;
function guardarLuego() { clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 350); }
function fmtFecha(iso) {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  return isNaN(d) ? esc(iso) : d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtFechaHora(iso) { const d = new Date(iso); return isNaN(d) ? '—' : d.toLocaleString('es-CO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function sevChip(s) { return `<span class="pri pri-${s}"><i></i>${SEV[s].l}</span>`; }
function lvlChip(l) { const n = { Alto: 3, Medio: 2, Bajo: 1 }[l] || 0; return `<span class="lvm" title="${esc(l)}"><span class="lvm-b" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>${esc(l)}</span>`; }
function faseCell(n) { const f = (PLAN && PLAN.fases[n]) || {}; return `<span class="phs" style="--pc:${FASE_COLOR[n]}">F${n}</span><span class="pw">${esc(f.w || '')}</span>`; }
function decField(cur, id) {
  const o = N.DEC[cur];
  if (!ui.edit) return `<span class="dc dc-${cur}"><i></i>${o.l}</span>`;
  return `<label class="dc dc-${cur} dc-edit" title="Registrar decisión"><i></i><select data-dec="${esc(id)}" aria-label="Decisión del cliente">${Object.entries(N.DEC).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${v.l}</option>`).join('')}</select>${ICON.cv}</label>`;
}
/* "Aplicado en consola": igual que la vista SES, solo para planes aprobados (ADR-0025) */
function appCell(x) {
  if (x.noAplica || x.decision !== 'aprobado') return '<span class="nd" title="Disponible cuando el cliente aprueba el plan">—</span>';
  const a = !!x.doneDate;
  return `<label class="appck${a ? ' on' : ''}" title="El técnico lo aplicó y ejecutó en la consola"><input type="checkbox" data-app="${esc(x.id)}"${a ? ' checked' : ''}${ui.edit ? '' : ' disabled'}><span>${a ? 'Aplicado' : 'Por aplicar'}</span></label>${a ? `<small class="appd">${fmtFecha(x.doneDate)}</small>` : ''}`;
}
function grupoDe(id) { return PLAN.grupos.find(g => g.id === id) || { id, nombre: id, prefijo: '' }; }
function abrirModal(html, ancho) { const m = $('#modal'); m.className = 'card modal' + (ancho ? ' wide' : ''); m.innerHTML = html; $('#modalBg').style.display = 'flex'; const f = m.querySelector('textarea,input,select,button'); if (f) f.focus(); }
function cerrarModal() { $('#modalBg').style.display = 'none'; $('#modal').innerHTML = ''; }
/* Las cajas de "Actual" y "Observaciones" crecen con el texto para mostrarlo completo, como la vista SES */
/* Etiqueta "Actualizado" sin volver a dibujar la tabla (conserva el foco al escribir) */
function marcarMod(id) {
  const x = PLAN.planes.find(p => p.id === id); if (!x) return;
  document.querySelectorAll('[data-mod]').forEach(e => { if (e.dataset.mod === id) { e.hidden = !N.curModificado(x); e.title = tituloMod(x); } });
}
function ajustarAltura(t) { if (!t.value) { t.style.height = ''; return; } t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
function conScroll(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }

/* ---------- cabecera, menú y pie ---------- */
function renderMast() {
  if (PLAN) {
    $('#mEyebrow').textContent = `${PLAN.meta.cliente} · ${PLAN.meta.solucion}`;
    $('#mTitulo').innerHTML = `Plan de mejora <b>${esc(PLAN.meta.solucionNombre.toUpperCase())}</b>`;
    $('#mPlan').innerHTML = MODO_CLIENTE
      ? `<small>Plan de mejora</small><b>${esc(PLAN.meta.cliente)}</b><span>${esc(PLAN.meta.solucion)} · Ingeniero: ${esc(PLAN.meta.tecnico)}</span>`
      : `<small>Plan activo</small><b>${esc(PLAN.meta.cliente)}</b><span>${esc(PLAN.meta.solucion)} · ${esc(PLAN.meta.tecnico)}</span>`;
    document.title = MODO_CLIENTE ? `Plan de mejora ${PLAN.meta.solucion} · ${PLAN.meta.cliente} · Interlan` : `${PLAN.meta.cliente} · ${PLAN.meta.solucion} · AppAssessmentsIngenieros v${N.APP_VERSION}`;
  } else {
    $('#mEyebrow').textContent = 'Interlan · Planes de mejora';
    $('#mTitulo').innerHTML = 'Plan de mejora <b>APPASSESSMENTSINGENIEROS</b>';
    $('#mPlan').innerHTML = `<small>Sin plan activo</small><span>v${esc(N.APP_VERSION)}</span>`;
    document.title = `AppAssessmentsIngenieros v${N.APP_VERSION} · Interlan`;
  }
}
function renderNav() {
  const eb = $('#bEdit'); eb.classList.toggle('on', !!ui.edit); eb.setAttribute('aria-checked', ui.edit ? 'true' : 'false');
  const pend = PLAN ? PLAN.planes.filter(p => !p.noAplica && p.decision === 'pendiente').length : 0;
  const G = MODO_CLIENTE
    ? [['Plan de acción', [['plan', 'Plan de mejora', ICON.plan, pend || null]]]]
    : PLAN
    ? [['Plan de acción', [['plan', 'Plan de mejora', ICON.plan, pend || null]]],
       ['SharePoint', [['publicar', 'Guardar plan', ICON.pub]]],
       ['Plan', [['inicio', 'Plan activo', ICON.doc]]],
       ['Ayuda', [['asistente', 'Cómo hacer un assessment', ICON.guia]]]]
    : [['Assessment', [['asistente', 'Nuevo assessment', ICON.guia]]],
       ['Plan', [['inicio', 'Crear o retomar plan', ICON.doc]]]];
  $('#nav').innerHTML = G.map(([g, it], gi) => `<div class="ng"><div class="ng-t"><span>${String(gi + 1).padStart(2, '0')}</span>${g}</div>${it.map(([v, l, ic, c]) => `<button class="${ui.view === v ? 'on' : ''}" data-view="${v}" ${ui.view === v ? 'aria-current="page"' : ''}>${ic}<span class="nl">${l}</span>${c != null ? `<span class="count" title="Decisiones pendientes">${c}</span>` : ''}</button>`).join('')}</div>`).join('');
  ['bPublicar', 'bRespaldo'].forEach(id => { $('#' + id).disabled = !PLAN; });
}
const VIEWS = { inicio: () => viewInicio(), plan: () => viewPlan(), publicar: () => viewPublicar(), asistente: () => viewAsistente() };
function render() {
  if (!PLAN && ui.view !== 'inicio' && ui.view !== 'asistente') ui.view = 'inicio';
  if (MODO_CLIENTE) ui.view = 'plan';
  renderMast(); renderNav();
  $('#main').innerHTML = VIEWS[ui.view]();
  document.querySelectorAll('#main textarea.ta').forEach(ajustarAltura);
  const b =document.querySelector('#nav button.on'), c = $('#main .page-h .crumbs');
  if (b && c) c.textContent = `${b.closest('.ng').querySelector('.ng-t').childNodes[1].textContent} · ${b.querySelector('.nl').textContent}`;
  if (ui.view === 'publicar') refrescarCarpeta();
  if (!MODO_CLIENTE) Almacen.escribir(CLAVE_UI, { view: ui.view });
}
function go(view) { ui.view = view; render(); window.scrollTo({ top: 0 }); }

/* =========================================================================
   PLAN DE MEJORA · tabla (vista de referencia) + columna Observaciones
   ========================================================================= */
function coincide(p) {
  const f = ui.f, q = ui.q.trim().toLowerCase();
  if (f.grupo !== 'all' && p.grupo !== f.grupo) return false;
  if (f.sev !== 'all' && p.sev !== f.sev) return false;
  if (f.phase !== 'all' && String(p.phase) !== f.phase) return false;
  if (f.dec === 'na') { if (!p.noAplica) return false; }
  else if (f.dec !== 'all' && (p.noAplica || p.decision !== f.dec)) return false;
  if (q && ![p.code, p.title, p.sec, p.area, p.cur, p.observaciones, p.rec].some(t => String(t || '').toLowerCase().includes(q))) return false;
  return true;
}
function viewPlan() {
  const R = N.resumen(PLAN), todos = N.ordenar(PLAN.planes, PLAN.grupos), lista = todos.filter(coincide);
  const f = ui.f;
  const sel = (k, opts) => `<select class="sel" data-filtro="${k}">${opts.map(([v, l]) => `<option value="${v}" ${f[k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const abiertos = lista.some(p => ui.open[p.id]);
  const alta = R.porPrioridad.crit + R.porPrioridad.high;
  const cab = MODO_CLIENTE
    ? `<div class="sub">${esc(PLAN.meta.solucionNombre)} · preparado por ${esc(PLAN.meta.tecnico)}, de Interlan, el ${fmtFecha(DATOS_CLIENTE.generadoEn)}. En rojo, el estado <b>actual</b> de la consola y, a su lado, la configuración <b>recomendada</b>. El detalle (+) de cada plan muestra el riesgo, la justificación y el plan de acción. Indica a tu ingeniero de Interlan qué planes se aplican y cuáles no.</div></div>`
    : `<div class="sub">Plantilla ${esc(PLAN.plantilla.codigoSolucion)} v${esc(PLAN.plantilla.versionPlantilla)} · ${esc(PLAN.meta.solucionNombre)}. En rojo, el valor <b>actual</b> que trae la plantilla; si cambió en la consola, actualízalo. Registra en cada plan la <b>decisión</b> del cliente, si quedó <b>aplicado en consola</b> y tus <b>observaciones</b>; el detalle (+) muestra el riesgo, la justificación y el plan de acción.</div></div>
    <div class="toolbar">${ui.edit ? `<button class="btn" data-act="agregar">${ICON.mas}Agregar plan</button>` : ''}<button class="btn" data-act="vista-cliente" title="Descargar un HTML de solo lectura con este plan para enviárselo al cliente">${ICON.doc}Vista para el cliente</button><button class="btn primary" data-view="publicar">${ICON.pub}Guardar plan</button></div>`;
  return `<div class="page-h"><div><div class="crumbs">Plan de acción</div><h2>Plan de mejora</h2>
    ${cab}</div>
  <div class="pv-top">
    <div class="card pv-score"><small>Planes de mejora</small><div class="pv-sc"><b>${R.aplicables}</b></div><span class="pv-l">${alta} alta · ${R.porPrioridad.med} media · ${R.porPrioridad.low} baja${R.noAplica ? ` · ${R.noAplica} no aplican` : ''}</span></div>
    <div class="card pv-phases">${[1, 2, 3].map(n => `<div style="--pc:${FASE_COLOR[n]}"><small>Fase ${n}</small><b>${R.porFase[n]}</b><span>${esc((PLAN.fases[n].l.split('· ')[1]) || PLAN.fases[n].l)} · ${esc(PLAN.fases[n].w)}</span></div>`).join('')}</div>
    <div class="card pv-dec">${Object.entries(N.DEC).map(([k, v]) => `<div><b class="dc-${k}" style="border:0;background:none">${R.porDecision[k]}</b><span>${v.l}</span></div>`).join('')}<div title="Aprobados que el técnico ya aplicó y ejecutó en la consola"><b style="color:var(--accent-ink)">${R.aplicados}<small style="font-size:13px;color:var(--muted)">/${R.porDecision.aprobado}</small></b><span>Aplicados</span></div></div>
  </div>
  <div class="card pv-filter"><b>Filtrar</b>
    ${sel('grupo', [['all', 'Todo el plan'], ...PLAN.grupos.filter(g => PLAN.planes.some(p => p.grupo === g.id)).map(g => [g.id, g.nombre])])}
    ${sel('sev', [['all', 'Toda prioridad'], ...['crit', 'high', 'med', 'low'].map(s => [s, SEV[s].l])])}
    ${sel('phase', [['all', 'Todas las fases'], ['1', PLAN.fases[1].l], ['2', PLAN.fases[2].l], ['3', PLAN.fases[3].l]])}
    ${sel('dec', [['all', 'Toda decisión'], ...Object.entries(N.DEC).map(([k, v]) => [k, v.l]), ['na', 'No aplica']])}
    ${ui.q ? `<span class="chip">Búsqueda: ${esc(ui.q)} <a href="#" data-act="limpiar-q" aria-label="Quitar búsqueda">✕</a></span>` : ''}
    <span class="pv-n">${lista.length} de ${todos.length} planes</span>
    <button class="btn sm" data-act="${abiertos ? 'contraer' : 'expandir'}">${abiertos ? 'Contraer todo' : 'Expandir todo'}</button></div>
  ${PLAN.grupos.map(g => {
    const it = lista.filter(p => p.grupo === g.id); if (!it.length) return '';
    return `<section class="card pv-site" style="--sc:${esc(g.color || '#0000FF')}"><div class="pv-sh"><div><h3>${esc(g.nombre)}</h3><span>${g.sub ? esc(g.sub) + ' · ' : ''}${it.length} planes</span></div></div>${planTable(it)}</section>`;
  }).join('') || '<div class="card"><div class="card-b empty">No hay planes con estos filtros.</div></div>'}
  ${eliminadosBlock()}`;
}
function planTable(items) {
  return `<div class="ptab-wrap"><table class="ptab"><thead><tr><th style="width:60px">ID</th><th style="width:76px">Prioridad</th><th>Plan de mejora</th><th class="p-cc-h">Actual → recomendada</th><th style="width:62px">Impacto</th><th style="width:66px">Esfuerzo</th><th style="width:60px">Fase</th><th style="width:118px">Decisión</th><th class="p-app-h" style="width:92px">Aplicado en consola</th><th class="p-obs-h" style="width:120px">Observaciones</th><th class="p-exp-h" style="width:46px"><span class="sr">Detalle</span></th></tr></thead><tbody>
  ${items.map(x => {
    const open = !!ui.open[x.id], id = esc(x.id);
    /* "Actual": viene de la plantilla del cliente (ADR-0026) y el técnico puede actualizarlo (ADR-0027) */
    const deP = x.origen !== 'propio';
    const cur = (ui.edit
      ? `<textarea class="c1 ta" data-campo="cur" data-id="${id}" rows="2" placeholder="${deP ? 'Sin dato en la plantilla' : 'Describe el estado actual en el cliente'}" title="${esc(x.curGuia || '')}" aria-label="Estado actual de ${esc(x.code)}">${esc(x.cur)}</textarea>`
      : (x.cur ? `<span class="c1">${esc(x.cur)}</span>` : `<span class="c0" title="${esc(x.curGuia || '')}">${MODO_CLIENTE ? 'Sin dato' : deP ? 'Sin dato en la plantilla' : 'Sin registrar'}</span>`))
      + (deP ? `<span class="tg-mod" data-mod="${id}" title="${esc(tituloMod(x))}"${N.curModificado(x) ? '' : ' hidden'}>Actualizado</span>` : '');
    const obs = ui.edit
      ? `<textarea class="ta" data-campo="observaciones" data-id="${id}" rows="2" maxlength="${N.MAX_OBS}" placeholder="${x.noAplica ? 'Motivo por el que no aplica' : 'Observaciones'}" aria-label="Observaciones de ${esc(x.code)}">${esc(x.observaciones)}</textarea>`
      : (x.observaciones ? `<span class="obs">${esc(x.observaciones)}</span>` : '<span class="nd">—</span>');
    return `<tr class="pr ${open ? 'open' : ''} ${x.noAplica ? 'na' : ''}" style="--sc:${SEVCSS[x.sev]}" data-fila="${id}">
      <td class="p-id"><span class="pid">${esc(x.code)}</span></td><td class="p-pri" data-l="Prioridad">${sevChip(x.sev)}</td>
      <td class="p-tit"><a href="#" class="pt" data-act="toggle" data-id="${id}">${esc(x.title)}</a><div class="ps2">${esc(x.sec || x.area || grupoDe(x.grupo).nombre)}${x.origen === 'propio' ? '<span class="tg-ad">Adicional</span>' : ''}</div></td>
      <td class="p-cc"><div class="cc">${cur}<span class="c2">→ ${esc(x.rec)}</span></div></td>
      <td class="p-imp" data-l="Impacto">${lvlChip(x.impact)}</td><td class="p-eff" data-l="Esfuerzo">${lvlChip(x.effort)}</td>
      <td class="p-fase" data-l="Fase">${faseCell(x.phase)}</td>
      <td class="p-dec" data-l="Decisión del cliente">${x.noAplica ? '<span class="dc dc-na"><i></i>No aplica</span>' : decField(x.decision, x.id)}</td>
      <td class="p-app" data-l="Aplicado en consola">${appCell(x)}</td>
      <td class="p-obs" data-l="Observaciones">${obs}</td>
      <td class="p-exp"><button class="exp" data-act="toggle" data-id="${id}" aria-expanded="${open}" aria-label="${open ? 'Ocultar' : 'Ver'} detalle de ${esc(x.code)}" title="${open ? 'Ocultar' : 'Ver'} detalle">${open ? '−' : '+'}</button></td></tr>
      ${open ? `<tr class="prd"><td colspan="11">${planDetail(x)}</td></tr>` : ''}`;
  }).join('')}
  </tbody></table></div>`;
}
function tituloMod(x) {
  return x.curPlantilla ? `Actualizado por el técnico. Valor de la plantilla: ${x.curPlantilla}` : 'Registrado por el técnico: la plantilla no traía valor';
}
function planDetail(x) {
  const refs = FW.filter(([k]) => x.refs && x.refs[k]);
  const fuentes = (x.fuentes || []).filter(s => /^https:\/\//.test(s.u));
  const hist = (x.decHist || []).slice(-5).reverse();
  return `<div class="pd">
    <div class="pd-c">${x.curGuia ? `<div class="pd-guia"><b>Qué se revisa en la consola:</b> ${esc(x.curGuia)}</div>` : ''}
      ${N.curModificado(x) && x.curPlantilla ? `<div class="pd-guia pd-orig"><b>Actual según la plantilla:</b> ${esc(x.curPlantilla)}${ui.edit ? ` <button class="btn sm" data-act="restaurar-cur" data-id="${esc(x.id)}">Volver al valor de la plantilla</button>` : ''}</div>` : ''}
      <div class="pd-b r"><small>Riesgo si no se aplica</small>${esc(x.risk || '—')}</div>
      <div class="pd-b b"><small>Impacto al negocio · ${esc(x.impact)}</small>${esc(x.biz || '—')}</div>
      <div class="pd-b c"><small>Impacto del cambio · esfuerzo ${esc(x.effort)}</small>${esc(x.chgImpact || '—')}</div></div>
    <div class="pd-c"><h5>Por qué aplicarlo</h5><p>${esc(x.why || '—')}</p>${x.s1 ? `<p class="s1"><b>Buena práctica del fabricante:</b> ${esc(x.s1)}</p>` : ''}
      ${fuentes.length ? `<p class="src"><b>Fuente:</b> ${fuentes.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t)}</a>`).join(' · ')}</p>` : ''}
      ${x.steps && x.steps.length ? `<h5>Plan de acción</h5><ol>${x.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
      ${x.ms ? `<p class="ben"><b>Hitos:</b> ${esc(x.ms)}</p>` : ''}
      ${x.benefit ? `<p class="ben"><b>Beneficio esperado:</b> ${esc(x.benefit)}</p>` : ''}</div>
    <div class="pd-c">${refs.length ? `<h5>Marcos de referencia</h5><table class="pd-fw">${refs.map(([k, l]) => `<tr><th>${esc(l)}</th><td>${esc(x.refs[k])}</td></tr>`).join('')}</table>` : ''}
      <h5>Decisión del cliente</h5><p>${x.noAplica ? 'No aplica para este cliente.' : `${N.DEC[x.decision].l}${x.decDate ? ' · ' + fmtFecha(x.decDate) : ''}`}</p>
      ${hist.length ? `<ol class="pd-hist">${hist.map(h => `<li>${esc(N.DEC[h.de] ? N.DEC[h.de].l : h.de)} → ${esc(N.DEC[h.a] ? N.DEC[h.a].l : h.a)} · ${fmtFechaHora(h.fecha)}</li>`).join('')}</ol>` : ''}</div>
  </div>
  ${ui.edit ? `<div class="pd-act"><span class="hint">${x.origen === 'propio' ? 'Plan adicional creado por el técnico.' : `Plan de la plantilla ${esc(PLAN.plantilla.codigoSolucion)}.`}</span>
    ${x.origen === 'propio' ? `<button class="btn sm" data-act="editar" data-id="${esc(x.id)}">Editar plan</button>` : ''}
    <button class="btn sm" data-act="noaplica" data-id="${esc(x.id)}">${x.noAplica ? 'Quitar "No aplica"' : 'Marcar "No aplica"'}</button>
    <button class="btn sm warn" data-act="eliminar" data-id="${esc(x.id)}">Eliminar plan</button></div>` : ''}`;
}
function eliminadosBlock() {
  const L = PLAN.planesEliminados;
  if (!L.length) return '';
  return `<div class="card" style="margin-top:16px"><div class="card-h"><h2 class="bar-title" style="--bt:var(--il-red)">Planes eliminados</h2><span class="hint">No se guardan en el plan; su código queda registrado en el archivo</span></div>
    <div class="card-b"><table class="pub-h"><thead><tr><th>ID</th><th>Plan</th><th>Eliminado</th><th></th></tr></thead><tbody>
    ${L.map(e => `<tr><td><span class="pid">${esc(e.code)}</span></td><td>${esc(e.title)}</td><td>${fmtFechaHora(e.fecha)}</td><td style="text-align:right">${ui.edit && e.plan ? `<button class="btn sm" data-act="restaurar" data-id="${esc(e.id)}">Restaurar</button>` : ''}</td></tr>`).join('')}
    </tbody></table></div></div>`;
}

/* ---------- modales de planes ---------- */
function modalPlan(x) {
  const v = x || { sev: 'med', phase: 2, impact: 'Medio', effort: 'Medio' };
  const opt = (arr, cur) => arr.map(([k, l]) => `<option value="${k}"${String(k) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  abrirModal(`<h3>${x ? 'Editar plan adicional' : 'Agregar plan de mejora'}</h3>
    <p class="mdesc">${x ? esc(x.code) + ' · ' : ''}Los planes adicionales llevan las mismas columnas que los de la plantilla y se guardan en el grupo "Planes adicionales".</p>
    <form id="fPlan" class="fm-g" novalidate>
      <div class="row full"><label for="pTitle">Plan de mejora *</label><input class="input" id="pTitle" maxlength="300" value="${esc(v.title)}" required></div>
      <div class="row full"><label for="pSec">Sección o control de la consola</label><input class="input" id="pSec" maxlength="200" value="${esc(v.sec)}"></div>
      <div class="row full"><label for="pRec">Recomendada *</label><textarea class="input" id="pRec" maxlength="2000" required>${esc(v.rec)}</textarea></div>
      ${x ? '' : '<div class="row full"><label for="pCur">Actual</label><textarea class="input" id="pCur" maxlength="2000"></textarea></div>'}
      <div class="row"><label for="pSev">Prioridad</label><select class="input" id="pSev">${opt(['crit', 'high', 'med', 'low'].map(s => [s, SEV[s].l]), v.sev)}</select></div>
      <div class="row"><label for="pPhase">Fase</label><select class="input" id="pPhase">${opt([1, 2, 3].map(n => [n, PLAN.fases[n].l + ' · ' + PLAN.fases[n].w]), v.phase)}</select></div>
      <div class="row"><label for="pImp">Impacto</label><select class="input" id="pImp">${opt(N.NIVELES.map(n => [n, n]), v.impact)}</select></div>
      <div class="row"><label for="pEff">Esfuerzo</label><select class="input" id="pEff">${opt(N.NIVELES.map(n => [n, n]), v.effort)}</select></div>
      <p class="err full" id="pErr"></p>
      <div class="modal-acts full"><button type="button" class="btn" data-act="cerrar-modal">Cancelar</button><button type="submit" class="btn primary">${x ? 'Guardar cambios' : 'Agregar plan'}</button></div>
    </form>`, true);
  $('#fPlan').onsubmit = ev => {
    ev.preventDefault();
    const d = { title: $('#pTitle').value, sec: $('#pSec').value.trim(), rec: $('#pRec').value, sev: $('#pSev').value, phase: +$('#pPhase').value, impact: $('#pImp').value, effort: $('#pEff').value };
    try {
      if (x) { ['title', 'rec', 'sev', 'phase', 'impact', 'effort', 'sec'].forEach(k => { if (String(x[k] ?? '') !== String(d[k])) N.setCampo(PLAN, x.id, k, d[k]); }); toast(`${x.code} actualizado`); }
      else { d.cur = $('#pCur').value; const p = N.agregarPlan(PLAN, d); ui.open[p.id] = true; ui.f = { grupo: 'all', sev: 'all', phase: 'all', dec: 'all' }; toast(`Plan ${p.code} agregado`); }
      guardar(); cerrarModal(); conScroll(render);
    } catch (e) { $('#pErr').textContent = e.message; }
  };
}
function modalNoAplica(x) {
  abrirModal(`<h3>Marcar "No aplica"</h3><p class="mdesc"><b>${esc(x.code)}</b> · ${esc(x.title)}<br>El plan se guarda marcado como no aplicable. Escribe el motivo; queda en Observaciones.</p>
    <form id="fNa" novalidate><div class="row"><label for="naMot">Motivo *</label><textarea class="input" id="naMot" maxlength="${N.MAX_OBS}" required>${esc(x.observaciones)}</textarea></div>
    <p class="err" id="naErr"></p><div class="modal-acts"><button type="button" class="btn" data-act="cerrar-modal">Cancelar</button><button type="submit" class="btn primary">Marcar "No aplica"</button></div></form>`);
  $('#fNa').onsubmit = ev => {
    ev.preventDefault();
    try { N.setNoAplica(PLAN, x.id, true, $('#naMot').value); guardar(); cerrarModal(); conScroll(render); toast(`${x.code} marcado como "No aplica"`); }
    catch (e) { $('#naErr').textContent = e.message; }
  };
}
function confirmar({ titulo, texto, si, no = 'Cancelar', peligro = false }, fn) {
  abrirModal(`<h3>${esc(titulo)}</h3><p class="mdesc">${texto}</p><div class="modal-acts"><button class="btn" data-act="cerrar-modal">${esc(no)}</button><button class="btn ${peligro ? 'warn' : 'primary'}" id="mSi">${esc(si)}</button></div>`);
  $('#mSi').onclick = () => { cerrarModal(); fn(); };
}

/* =========================================================================
   INICIO · crear plan o retomar uno publicado (ADR-0018, ADR-0024)
   ========================================================================= */
function viewInicio() {
  const R = Almacen.respaldos();
  const resp = R.length ? `<div class="card" style="margin-top:16px"><div class="card-h"><h2 class="bar-title">Copias automáticas</h2><span class="hint">Las últimas ${R.length} copias guardadas en este navegador antes de reemplazar un plan</span></div>
    <div class="card-b"><table class="pub-h"><thead><tr><th>Fecha</th><th>Plan</th><th>Motivo</th><th></th></tr></thead><tbody>
    ${R.map((r, i) => `<tr><td>${fmtFechaHora(r.fecha)}</td><td>${esc(r.plan.meta.cliente)} · ${esc(r.plan.meta.solucion)} · ${esc(r.plan.meta.tecnico)}</td><td>${esc(r.motivo || '')}</td><td style="text-align:right"><button class="btn sm" data-act="usar-respaldo" data-i="${i}">Recuperar</button></td></tr>`).join('')}
    </tbody></table></div></div>` : '';
  if (PLAN) {
    const R2 = N.resumen(PLAN), ult = PLAN.publicaciones[0];
    return `<div class="page-h"><div><div class="crumbs">Plan</div><h2>Plan activo</h2><div class="sub">Hay un solo plan activo a la vez (un cliente y una solución). Para trabajar en otro, guárdalo en SharePoint o descarga un respaldo e inicia un plan nuevo.</div></div>
      <div class="toolbar"><button class="btn" data-act="vista-cliente">${ICON.doc}Vista para el cliente</button><button class="btn primary" data-view="plan">${ICON.plan}Ir al plan de mejora</button></div></div>
      <div class="card"><div class="card-b">
        <div class="act-plan">
          <div><small>Cliente</small><b>${esc(PLAN.meta.cliente)}</b></div>
          <div><small>Solución</small><b>${esc(PLAN.meta.solucion)} · ${esc(PLAN.meta.solucionNombre)}</b></div>
          <div><small>Técnico</small><b>${esc(PLAN.meta.tecnico)}</b> ${ui.edit ? '<button class="btn sm ghost" data-act="cambiar-tecnico">Cambiar</button>' : ''}</div>
          <div><small>Plantilla</small><b>${esc(PLAN.plantilla.codigoSolucion)} v${esc(PLAN.plantilla.versionPlantilla)}</b></div>
          <div><small>Planes</small><b>${R2.aplicables} aplican · ${R2.noAplica} no aplican · ${R2.eliminados} eliminados</b></div>
          <div><small>Último guardado en SharePoint</small><b>${ult ? fmtFechaHora(ult.fecha) : 'Sin guardar'}</b></div>
        </div>
        ${PLAN.retomadoDe ? `<p class="help" style="font-size:12px;color:var(--muted)">Retomado de un archivo guardado el ${fmtFechaHora(PLAN.retomadoDe.generadoEn)}${PLAN.retomadoDe.version ? ' con AppAssessmentsIngenieros v' + esc(PLAN.retomadoDe.version) : ''}.</p>` : ''}
        <div class="toolbar" style="margin-top:6px"><button class="btn" data-act="nuevo">Iniciar un plan nuevo</button><button class="btn" data-act="retomar">Retomar otro plan guardado</button><button class="btn ghost" data-act="respaldo">Descargar respaldo</button></div>
      </div></div>${resp}`;
  }
  const n = ui.nuevo, tec = $('#iTec') ? $('#iTec').value : Almacen.tecnico();
  return `<div class="page-h"><div><div class="crumbs">Plan</div><h2>Crear plan de mejora</h2><div class="sub">Escribe tu nombre y el del cliente, y carga la plantilla del cliente: el JSON que generaste con IA a partir de las capturas de la consola y los manuales de mejores prácticas.</div></div></div>
    <div class="ini">
      <div class="card"><div class="card-h"><h2 class="bar-title">Nuevo plan</h2></div><div class="card-b fm">
        <div class="row"><label for="iTec">Nombre del técnico *</label><input class="input" id="iTec" maxlength="80" autocomplete="name" value="${esc(tec)}"><span class="help">Se recuerda en este equipo.</span></div>
        <div class="row"><label for="iCli">Cliente *</label><input class="input" id="iCli" maxlength="80" value="${esc($('#iCli') ? $('#iCli').value : (n.cliente || ''))}"></div>
        <div class="row"><label>Plantilla de la solución *</label>
          <div class="pl-box ${n.plantilla ? 'ok' : ''}"><div class="pl-i">${n.plantilla
            ? `<b>${esc(n.plantilla.solucion.codigo)} · ${esc(n.plantilla.solucion.nombre)}</b>Versión ${esc(n.plantilla.versionPlantilla)} · ${n.plantilla.planes.length} planes en ${n.plantilla.grupos.length} grupos · ${esc(n.archivo)}`
            : '<b>Sin plantilla</b>Selecciona el archivo JSON que generó la IA (por ejemplo, SES-Cliente.json), desde la carpeta donde lo guardaste.'}</div>
            <button class="btn${n.plantilla ? '' : ' primary'}" data-act="cargar-plantilla">${n.plantilla ? 'Cambiar' : 'Seleccionar plantilla'}</button></div></div>
        <div class="row"><label>Nombre del archivo al guardar</label><div class="fname" id="iNombre">${esc(nombrePrevio())}</div></div>
        <p class="err" id="iErr"></p>
        <div class="toolbar"><button class="btn primary" data-act="crear">${ICON.mas}Crear plan</button></div>
      </div></div>
      <div>${n.plantilla ? '' : `<div class="card asis-cta"><div class="card-b"><div>${ICON.guia}</div><div><b>¿Aún no tienes el JSON del cliente?</b><p>El asistente te guía paso a paso: qué capturar en la consola, el prompt para la IA ya llenado y cómo abrir el JSON que te entrega.</p><button class="btn primary" data-view="asistente">Nuevo assessment</button></div></div></div>`}
        <div class="card"${n.plantilla ? '' : ' style="margin-top:16px"'}><div class="card-h"><h2 class="bar-title" style="--bt:var(--il-violet)">Retomar un plan guardado</h2></div><div class="card-b">
          <p class="sub" style="margin:0 0 12px">Abre un archivo <span class="fname" style="padding:1px 6px">PlanM-….json</span> ya guardado en SharePoint para seguir llenándolo, por ejemplo desde otro equipo. Al guardar de nuevo se crea un archivo nuevo; el anterior no se modifica.</p>
          <button class="btn" data-act="retomar">Seleccionar plan guardado</button></div></div>
        <div class="card" style="margin-top:16px"><div class="card-h"><h2 class="bar-title" style="--bt:var(--il-green)">Cómo funciona</h2></div><div class="card-b">
          <ol class="steps-i"><li>Crea el plan con tu nombre, el cliente y la plantilla JSON que generaste con IA.</li><li>Descarga la <b>vista para el cliente</b> y envíasela para que revise el plan y te diga qué se aplica y qué no.</li><li>En cada plan registra la decisión del cliente, marca "Aplicado en consola" cuando lo apliques y deja tus observaciones. Marca "No aplica" lo que no corresponda.</li><li>Guarda el plan en la carpeta de SharePoint cada vez que tengas avances. OneDrive sube el archivo en unos minutos.</li></ol></div></div></div>
    </div>${resp}`;
}
function nombrePrevio() {
  const n = ui.nuevo, tec = $('#iTec') ? $('#iTec').value : Almacen.tecnico(), cli = $('#iCli') ? $('#iCli').value : '';
  try { return N.nombreBase({ solucion: n.plantilla ? n.plantilla.solucion.codigo : 'Solucion', cliente: cli || 'Cliente', tecnico: tec || 'Tecnico' }) + '.json'; }
  catch (e) { return '—'; }
}
function crearPlanUI() {
  const tec = $('#iTec').value.trim(), cli = $('#iCli').value.trim();
  try {
    if (!ui.nuevo.plantilla) throw new Error('Selecciona la plantilla de la solución.');
    const plan = N.crearPlan({ tecnico: tec, cliente: cli, plantilla: ui.nuevo.plantilla, hashPlantilla: ui.nuevo.hash });
    PLAN = plan; Almacen.recordarTecnico(tec); ui.nuevo = { plantilla: null, hash: null, archivo: '' };
    ui.open = {}; ui.f = { grupo: 'all', sev: 'all', phase: 'all', dec: 'all' }; ui.q = '';
    guardar(); go('plan'); toast(`Plan creado: ${plan.meta.cliente} · ${plan.meta.solucion} · ${plan.planes.length} planes`);
  } catch (e) { $('#iErr').textContent = e.message; }
}
/* Antes de reemplazar el plan activo: ofrecer guardar en SharePoint o respaldar y guardar copia automática */
function antesDeReemplazar(motivo, fn) {
  if (!PLAN) { fn(); return; }
  abrirModal(`<h3>${esc(motivo)}</h3>
    <p class="mdesc">Hay un plan activo: <b>${esc(PLAN.meta.cliente)} · ${esc(PLAN.meta.solucion)} · ${esc(PLAN.meta.tecnico)}</b>${PLAN.publicaciones.length ? `, guardado en SharePoint por última vez el ${fmtFechaHora(PLAN.publicaciones[0].fecha)}` : ', <b>sin guardar en SharePoint</b>'}.
    Antes de continuar, guárdalo o descarga un respaldo. Además se guardará una copia automática en este navegador (últimas 3).</p>
    <div class="modal-acts"><button class="btn" data-act="cerrar-modal">Cancelar</button><button class="btn" data-act="respaldo">Descargar respaldo</button><button class="btn" data-view="publicar" data-cerrar="1">Ir a guardar plan</button><button class="btn warn" id="mSi">Continuar</button></div>`);
  $('#mSi').onclick = () => { Almacen.respaldar(PLAN, motivo); cerrarModal(); fn(); };
}

/* =========================================================================
   ASISTENTE · Nuevo assessment en 4 pasos (ADR-0037)
   Capturas → datos del assessment → prompt para la IA → abrir el JSON
   ========================================================================= */
const PASOS = [['Capturas', 'De la consola del cliente'], ['Datos', 'Solución, cliente y manuales'], ['Prompt para la IA', 'Generar el JSON'], ['Abrir el JSON', 'Crear el plan']];
function datosAsis() {
  if (!ui.asis.datos) {
    const g = Almacen.leer(CLAVE_ASISTENTE, null);
    ui.asis.datos = g && Array.isArray(g.manuales) ? g : GUIA.datosVacios(N.fechaISO());
    if (!ui.asis.datos.manuales.length) ui.asis.datos.manuales = GUIA.datosVacios().manuales;
  }
  return ui.asis.datos;
}
function guardarAsis() { Almacen.escribir(CLAVE_ASISTENTE, ui.asis.datos); }
function irPaso(n) {
  const err = n === 3 ? GUIA.validarDatos(datosAsis()) : [];
  ui.asis.paso = err.length ? 2 : n; render(); window.scrollTo({ top: 0 });
  if (err.length) { $('#aErr').innerHTML = err.map(esc).join('<br>'); toast('Completa los datos del assessment'); }
}
function viewAsistente() {
  const d = datosAsis(), p = ui.asis.paso;
  const pasos = `<ol class="asis-pasos">${PASOS.map(([t, s], i) => `<li><button class="${p === i + 1 ? 'on' : p > i + 1 ? 'hecho' : ''}" data-act="asis-paso" data-paso="${i + 1}"${p === i + 1 ? ' aria-current="step"' : ''}><span class="n">${p > i + 1 ? ICON.ok : i + 1}</span><span><b>${t}</b><small>${s}</small></span></button></li>`).join('')}</ol>`;
  const nav = (ant, sig, sigTxt) => `<div class="toolbar asis-nav">${ant ? `<button class="btn" data-act="asis-paso" data-paso="${ant}">Anterior</button>` : '<span></span>'}${sig ? `<button class="btn primary" data-act="asis-paso" data-paso="${sig}">${sigTxt}</button>` : ''}</div>`;
  let cuerpo;
  if (p === 1) {
    cuerpo = `<div class="card"><div class="card-h"><h2 class="bar-title">1 · Toma las capturas de la consola</h2></div><div class="card-b">
      <p class="sub" style="margin:0 0 10px">Las capturas son la única fuente del estado actual: la IA no supone nada que no se vea en ellas. Captura, como mínimo:</p>
      <ul class="asis-check">${GUIA.CAPTURAS.map((c, i) => `<li><label><input type="checkbox" data-asis-ck="${i}"> ${esc(c)}</label></li>`).join('')}</ul>
      <div class="pub-st warn" style="margin-top:14px">${ICON.warn}<div><b>Para que la IA lea bien las capturas</b><br>Que el texto se lea completo, sin valores cortados ni ventanas encima. Si una lista o una política no cabe en pantalla, toma varias capturas. Guárdalas en la carpeta del cliente: tienen información confidencial y nunca van al repositorio ni a herramientas personales.</div></div>
      ${nav(0, 2, 'Siguiente: datos del assessment')}</div></div>`;
  } else if (p === 2) {
    const fila = (m, i) => `<div class="asis-man" data-i="${i}">
        <div class="row"><label for="aMn${i}">Manual ${i + 1} *</label><input class="input" id="aMn${i}" data-asis-m="nombre" data-i="${i}" maxlength="200" placeholder="Nombre del manual" value="${esc(m.nombre)}"></div>
        <div class="row"><label for="aMv${i}">Versión</label><input class="input" id="aMv${i}" data-asis-m="version" data-i="${i}" maxlength="40" placeholder="Ej. 14.3" value="${esc(m.version)}"></div>
        <div class="row"><label for="aMf${i}">Dónde está</label><select class="input" id="aMf${i}" data-asis-m="forma" data-i="${i}">${Object.entries(GUIA.FORMAS_MANUAL).map(([k, l]) => `<option value="${k}"${m.forma === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="row"><label for="aMu${i}">${m.forma === 'url' ? 'URL' : m.forma === 'carpeta' ? 'Ruta de la carpeta o del PDF' : 'Nombre del PDF que adjuntarás'} *</label><input class="input" id="aMu${i}" data-asis-m="ubicacion" data-i="${i}" maxlength="500" placeholder="${m.forma === 'url' ? 'https://…' : m.forma === 'carpeta' ? 'C:\\Users\\…\\Manuales\\SES\\' : 'Best-Practices-SES.pdf'}" value="${esc(m.ubicacion)}"></div>
        ${d.manuales.length > 1 ? `<button class="btn sm ghost" data-act="asis-quitar-manual" data-i="${i}" title="Quitar este manual" aria-label="Quitar el manual ${i + 1}">✕</button>` : '<span></span>'}</div>`;
    cuerpo = `<div class="card"><div class="card-h"><h2 class="bar-title">2 · Datos del assessment</h2><span class="hint">Se guardan en este navegador mientras trabajas</span></div><div class="card-b fm">
      <div class="asis-g">
        <div class="row"><label for="aCod">Código de la solución *</label><input class="input" id="aCod" data-asis="codigo" maxlength="12" placeholder="SES" value="${esc(d.codigo)}"><span class="help">De 2 a 12 letras o números.</span></div>
        <div class="row"><label for="aSol">Nombre de la solución *</label><input class="input" id="aSol" data-asis="solucion" maxlength="120" placeholder="Symantec Endpoint Security" value="${esc(d.solucion)}"></div>
        <div class="row"><label for="aCli">Cliente *</label><input class="input" id="aCli" data-asis="cliente" maxlength="80" value="${esc(d.cliente)}"></div>
        <div class="row"><label for="aFec">Fecha de las capturas *</label><input class="input" id="aFec" type="date" data-asis="fecha" value="${esc(d.fecha)}"></div>
      </div>
      <h4 class="asis-h">Manuales de mejores prácticas</h4>
      <p class="help" style="margin:0 0 10px">La IA compara las capturas con estos manuales. <b>URL</b>: el enlace público al manual. <b>Carpeta</b>: la ruta de los PDF en tu equipo; solo sirve si la IA puede leer tus archivos (un agente de escritorio o de VS Code, no un chat en el navegador). <b>Adjunto</b>: el PDF que adjuntarás en el chat.</p>
      ${d.manuales.map(fila).join('')}
      <button class="btn sm" data-act="asis-agregar-manual"${d.manuales.length >= GUIA.MAX_MANUALES ? ' disabled' : ''}>${ICON.mas}Agregar manual</button>
      <div class="row" style="margin-top:14px"><label for="aNot">Notas para la IA (opcional)</label><textarea class="input" id="aNot" data-asis="notas" maxlength="2000" placeholder="Alcance, grupos o políticas que no aplican, contexto del cliente…">${esc(d.notas)}</textarea></div>
      <p class="err" id="aErr" role="alert"></p>
      ${nav(1, 3, 'Siguiente: prompt para la IA')}</div></div>`;
  } else if (p === 3) {
    const adj = d.manuales.filter(m => m.forma === 'adjunto' && String(m.ubicacion).trim()).map(m => m.ubicacion.trim());
    cuerpo = `<div class="card"><div class="card-h"><h2 class="bar-title">3 · Pídele el JSON a la IA</h2></div><div class="card-b">
      <div class="toolbar" style="margin:0 0 14px"><button class="btn primary" data-act="asis-descargar" data-ext="md" title="${esc(GUIA.nombrePrompt(d, 'md'))}">${ICON.bajar}Descargar prompt .md</button><button class="btn" data-act="asis-descargar" data-ext="txt" title="${esc(GUIA.nombrePrompt(d, 'txt'))}">${ICON.bajar}Descargar prompt .txt</button><button class="btn" data-act="asis-copiar">${ICON.copiar}Copiar prompt</button></div>
      ${GUIA.usaCarpeta(d) ? `<div class="pub-st warn" style="margin-bottom:12px">${ICON.warn}<div><b>Indicaste manuales por carpeta.</b><br>Usa un agente de IA que pueda leer los archivos de tu equipo. Un chat en el navegador no puede abrir carpetas: en ese caso cambia esos manuales a "Adjunto".</div></div>` : ''}
      <ol class="steps-i asis-ol">
        <li>Abre un chat con una <b>IA aprobada por Interlan para datos de clientes</b>. No uses herramientas de IA personales ni gratuitas: las capturas son confidenciales.</li>
        <li>Adjunta el <b>prompt descargado</b> (.md o .txt, el contenido es el mismo) y <b>todas las capturas</b>${adj.length ? `, además de los manuales: ${adj.map(a => `<span class="fname" style="padding:1px 6px">${esc(a)}</span>`).join(' ')}` : ''}. Si copiaste el prompt, pégalo como primer mensaje junto con las capturas.</li>
        <li>Escribe: <i>"Sigue las instrucciones del archivo adjunto."</i></li>
        <li>Si la IA te avisa que no pudo abrir algún manual, adjúntalo en el chat o dile que continúe sin él.</li>
        <li>Si la IA te entrega un archivo, guárdalo como <span class="fname" style="padding:1px 6px">${esc(GUIA.nombreJson(d))}</span> en la carpeta del cliente. Si te muestra el código en el chat (Copilot suele hacerlo), cópialo con el botón de copiar del bloque y pégalo en el paso 4: no necesitas crear el archivo.</li>
        <li>Lee el informe de la IA: planes sin dato, dudas para verificar en la consola y manuales que no consultó.</li>
      </ol>
      <details class="asis-prev"><summary>Ver el prompt</summary><textarea class="input mono" id="aPrompt" readonly rows="14">${esc(GUIA.armarPrompt(d))}</textarea></details>
      ${nav(2, 4, 'Ya tengo el JSON')}</div></div>`;
  } else {
    cuerpo = `<div class="card"><div class="card-h"><h2 class="bar-title">4 · Abre el JSON en la app</h2></div><div class="card-b">
      <p class="sub" style="margin:0 0 12px">La app revisa que el JSON cumpla el formato. Si está bien, pasas a <b>Crear plan de mejora</b> con la plantilla ya cargada${d.cliente ? ' y el cliente escrito' : ''}: solo falta tu nombre.</p>
      <div class="asis-json">
        <div><h4 class="asis-h">Pegar el código de la IA</h4>
          <p class="help">Si la IA te mostró el JSON en el chat (por ejemplo, Copilot), pulsa el botón de copiar del bloque de código y pégalo aquí. También puedes pegar la respuesta completa, o todas las partes si lo entregó en varias: la app extrae el JSON.</p>
          <textarea class="input mono" id="aPegado" rows="9" spellcheck="false" placeholder="Pega aquí (Ctrl+V) el código que te entregó la IA"></textarea>
          <div class="toolbar" style="margin-top:10px"><button class="btn primary" data-act="asis-usar-pegado">${ICON.ok}Usar este JSON</button></div></div>
        <div><h4 class="asis-h">O seleccionar el archivo</h4>
          <p class="help">Si la IA te entregó un archivo descargable${d.codigo && d.cliente ? ` (por ejemplo <span class="fname" style="padding:1px 6px">${esc(GUIA.nombreJson(d))}</span>)` : ''}.</p>
          <button class="btn" data-act="asis-abrir-json">${ICON.doc}Seleccionar JSON</button></div>
      </div>
      <div class="pub-st" style="margin-top:14px">${ICON.warn}<div><b>Si la app rechaza el JSON</b><br>Te muestra los errores con el botón <b>Copiar errores para la IA</b>. Pégalos en el mismo chat, pídele el JSON corregido y vuelve a pegarlo o seleccionarlo.</div></div>
      ${PLAN ? `<p class="help" style="font-size:12px;color:var(--muted);margin-top:12px">Tienes un plan activo (${esc(PLAN.meta.cliente)} · ${esc(PLAN.meta.solucion)}). Antes de reemplazarlo, la app te ofrecerá guardarlo o descargar un respaldo.</p>` : ''}
      ${nav(3, 0)}</div></div>`;
  }
  return `<div class="page-h"><div><div class="crumbs">Assessment</div><h2>Nuevo assessment</h2><div class="sub">Sigue los 4 pasos para obtener el plan de mejora del cliente en JSON y abrirlo en la app.</div></div>
    <div class="toolbar"><button class="btn ghost" data-act="asis-reiniciar" title="Borrar los datos del asistente y empezar de nuevo">Empezar otro assessment</button></div></div>
    ${pasos}${cuerpo}`;
}
function copiarTexto(t, ok) {
  const alt = () => { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); let r = false; try { r = document.execCommand('copy'); } catch (e) { r = false; } a.remove(); toast(r ? ok : 'No se pudo copiar: usa el botón de descarga.'); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(() => toast(ok), alt); else alt();
}
function accionAsistente(act, a) {
  const d = datosAsis();
  switch (act) {
    case 'asis-paso': irPaso(+a.dataset.paso); return true;
    case 'asis-agregar-manual': if (d.manuales.length < GUIA.MAX_MANUALES) { d.manuales.push({ nombre: '', version: '', forma: 'url', ubicacion: '' }); guardarAsis(); render(); const u = $(`#aMn${d.manuales.length - 1}`); if (u) u.focus(); } return true;
    case 'asis-quitar-manual': d.manuales.splice(+a.dataset.i, 1); guardarAsis(); render(); return true;
    case 'asis-copiar': try { copiarTexto(GUIA.armarPrompt(d), 'Prompt copiado'); } catch (e) { toast(e.message); } return true;
    case 'asis-descargar': {
      const ext = a.dataset.ext === 'txt' ? 'txt' : 'md';
      try { Publicador.descargar(GUIA.nombrePrompt(d, ext), GUIA.armarPrompt(d), ext === 'txt' ? 'text/plain' : 'text/markdown'); toast(`Prompt .${ext} descargado: adjúntalo en el chat de la IA`); } catch (e) { toast(e.message); }
      return true;
    }
    case 'asis-abrir-json': elegirArchivo('asistente'); return true;
    case 'asis-usar-pegado': usarPegadoUI(); return true;
    case 'asis-reiniciar':
      confirmar({ titulo: 'Empezar otro assessment', texto: 'Se borran los datos del asistente (solución, cliente y manuales). El plan activo no cambia.', si: 'Empezar de nuevo' },
        () => { ui.asis = { paso: 1, datos: GUIA.datosVacios(N.fechaISO()) }; guardarAsis(); render(); });
      return true;
    case 'copiar-errores': copiarTexto(ui.erroresIA || '', 'Errores copiados: pégaselos a la IA'); return true;
    default: return false;
  }
}

/* ---------- archivos: plantilla o plan publicado ---------- */
function elegirArchivo(modo) { ui.modoArchivo = modo; const f = $('#fileIn'); f.value = ''; f.click(); }
async function leerArchivo(file) {
  const texto = await file.text();
  let d; try { d = JSON.parse(texto.replace(/^﻿/, '')); } catch (e) { throw new Error(`El archivo no es un JSON válido (${e.message}).`); }
  return d;
}
/* JSON rechazado: muestra los errores y deja copiarlos para pegárselos a la IA (ADR-0037) */
function modalErroresJson(nombre, errores) {
  ui.erroresIA = GUIA.mensajeErrores(errores);
  abrirModal(`<h3>El JSON no es válido</h3><p class="mdesc">${esc(nombre)}: la app no lo cargó. Copia los errores y pégaselos a la IA en el mismo chat para que entregue el JSON corregido.</p><ul class="steps-i">${errores.map(e => `<li>${esc(e)}</li>`).join('')}</ul><div class="modal-acts"><button class="btn" data-act="cerrar-modal">Cerrar</button><button class="btn primary" data-act="copiar-errores">${ICON.copiar}Copiar errores para la IA</button></div>`);
}
/* Plantilla válida desde el asistente (archivo o código pegado): pasa a "Crear plan" con el cliente escrito */
async function usarPlantillaAsistente(d, origen, extra) {
  const nuevo = { plantilla: d, hash: await N.sha256Hex(N.canonico(d)), archivo: origen, cliente: (ui.asis.datos && ui.asis.datos.cliente) || '' };
  const aplicar = () => {
    PLAN = null; Almacen.escribir(CLAVE, null); ui.nuevo = nuevo;
    go('inicio'); toast(`Plantilla ${d.solucion.codigo} v${d.versionPlantilla} cargada${extra && extra.nota ? ' ' + extra.nota : ''}: revisa tu nombre y el cliente, y crea el plan`);
  };
  if (PLAN) antesDeReemplazar('Iniciar un plan nuevo', aplicar); else aplicar();
}
async function usarPegadoUI() {
  const caja = $('#aPegado'); if (!caja) return;
  let r; try { r = GUIA.extraerJson(caja.value); } catch (e) { modalErroresJson('Código pegado', [e.message]); return; }
  const d = r.datos;
  if (N.tipoArchivo(d) === 'publicado') { toast('Ese código es un plan guardado: usa "Retomar un plan guardado".'); return; }
  const err = N.validarPlantilla(d);
  if (err.length) { modalErroresJson('Código pegado', err); return; }
  const notas = [r.partes > 1 ? `(unidas ${r.partes} partes)` : '', r.reparado ? '(se corrigieron comas o comentarios sobrantes)' : ''].filter(Boolean).join(' ');
  await usarPlantillaAsistente(d, 'código pegado del chat', { nota: notas });
}
async function alElegirArchivo(file) {
  const modo = ui.modoArchivo; ui.modoArchivo = null;
  const esPlantilla = modo === 'plantilla' || modo === 'asistente';
  let d; try { d = await leerArchivo(file); } catch (e) { if (esPlantilla) modalErroresJson(file.name, [e.message + ' Revisa que esté completo, sin texto antes ni después del JSON.']); else toast(e.message); return; }
  const tipo = N.tipoArchivo(d);
  if (esPlantilla) {
    if (tipo === 'publicado') { toast('Ese archivo es un plan guardado: usa "Retomar un plan guardado".'); return; }
    const err = N.validarPlantilla(d);
    if (err.length) { modalErroresJson(file.name, err); return; }
    if (modo === 'plantilla') { ui.nuevo = { plantilla: d, hash: await N.sha256Hex(N.canonico(d)), archivo: file.name }; render(); toast(`Plantilla ${d.solucion.codigo} v${d.versionPlantilla} cargada`); return; }
    await usarPlantillaAsistente(d, file.name);
    return;
  }
  if (modo === 'publicado') {
    if (tipo === 'plantilla') { toast('Ese archivo es una plantilla: úsala en "Crear plan de mejora".'); return; }
    let plan; try { plan = N.planDesdePublicado(d); } catch (e) { abrirModal(`<h3>No se pudo retomar el plan</h3><p class="mdesc">${esc(e.message)}</p><div class="modal-acts"><button class="btn primary" data-act="cerrar-modal">Entendido</button></div>`); return; }
    const integro = await N.verificarIntegridad(d);
    const aplicar = () => { PLAN = plan; ui.open = {}; ui.q = ''; ui.f = { grupo: 'all', sev: 'all', phase: 'all', dec: 'all' }; guardar(); go('plan'); toast(`Plan retomado: ${plan.meta.cliente} · ${plan.meta.solucion}`); };
    if (!integro) confirmar({ titulo: 'El archivo fue modificado fuera de la app', texto: `La comprobación de integridad de <b>${esc(file.name)}</b> no coincide: el archivo se editó o se dañó después de guardarse. ¿Quieres retomarlo de todas formas?`, si: 'Retomar de todas formas', peligro: true }, aplicar);
    else aplicar();
  }
}

/* =========================================================================
   PUBLICAR · carpeta de SharePoint sincronizada (ADR-0015, ADR-0017)
   ========================================================================= */
function viewPublicar() {
  const R = N.resumen(PLAN), base = N.nombreBase(PLAN.meta);
  const sinActual = PLAN.planes.filter(p => !p.noAplica && !String(p.cur || '').trim()).length;
  const avisos = [];
  if (sinActual) avisos.push(`${sinActual} planes sin valor "Actual" (la plantilla no lo trae).`);
  if (R.porDecision.pendiente) avisos.push(`${R.porDecision.pendiente} planes con decisión pendiente.`);
  const bloqueos = N.erroresPublicacion(PLAN);
  return `<div class="page-h"><div><div class="crumbs">SharePoint</div><h2>Guardar plan en SharePoint</h2><div class="sub">Cada vez que guardas se crea un archivo nuevo en la carpeta de planes de SharePoint (sincronizada con OneDrive). Nunca se sobrescribe un archivo anterior.</div></div></div>
  <div class="ini">
    <div class="card"><div class="card-h"><h2 class="bar-title">Guardar avance</h2></div><div class="card-b fm">
      <div class="row"><label>Archivo que se creará</label><div class="fname">${esc(base)}.json</div><span class="help">Si ya existe un archivo con ese nombre hoy, se agrega un consecutivo: _2, _3…</span></div>
      <div class="act-plan"><div><small>Planes</small><b>${R.total}</b></div><div><small>No aplican</small><b>${R.noAplica}</b></div><div><small>Aplicados</small><b>${R.aplicados}</b></div></div>
      ${bloqueos.length ? `<div class="pub-st bad" style="margin-bottom:12px">${ICON.bad}<div><b>Corrige antes de guardar:</b><br>${bloqueos.map(esc).join('<br>')}</div></div>` : ''}
      ${avisos.length ? `<div class="pub-st warn" style="margin-bottom:12px">${ICON.warn}<div><b>Puedes guardar, pero revisa:</b><br>${avisos.map(esc).join('<br>')}</div></div>` : ''}
      <div class="toolbar"><button class="btn primary" data-act="publicar"${bloqueos.length ? ' disabled' : ''}>${ICON.pub}Guardar plan</button><button class="btn ghost" data-act="descargar"${bloqueos.length ? ' disabled' : ''}>Solo descargar el archivo</button></div>
      <p class="help" style="font-size:12px;color:var(--muted);margin-top:12px">Después de guardar, OneDrive sube el archivo en unos minutos. Espera a que en el Explorador de archivos el archivo pase de 🔄 a ✅.</p>
    </div></div>
    <div class="card"><div class="card-h"><h2 class="bar-title" style="--bt:var(--il-violet)">Carpeta de SharePoint</h2></div><div class="card-b" id="pubCarpeta"><p class="empty">Revisando la carpeta…</p></div></div>
  </div>
  <div class="card" style="margin-top:16px"><div class="card-h"><h2 class="bar-title" style="--bt:var(--il-green)">Archivos guardados de este plan</h2><span class="hint">Registradas en este navegador</span></div><div class="card-b">
    ${PLAN.publicaciones.length ? `<table class="pub-h"><thead><tr><th>Fecha</th><th>Archivo</th><th>Destino</th><th>Planes</th><th>Integridad (SHA-256)</th></tr></thead><tbody>
      ${PLAN.publicaciones.map(p => `<tr><td>${fmtFechaHora(p.fecha)}</td><td class="mono">${esc(p.archivo)}</td><td>${p.destino === 'carpeta' ? 'SharePoint' + (p.carpeta ? ' · ' + esc(p.carpeta) : '') : 'Descarga'}</td><td>${p.planes}</td><td class="mono">${esc(String(p.hash).slice(0, 16))}…</td></tr>`).join('')}
    </tbody></table>` : '<p class="empty">Aún no se ha guardado este plan en SharePoint.</p>'}</div></div>`;
}
async function refrescarCarpeta() {
  const box = $('#pubCarpeta'); if (!box) return;
  if (!Publicador.soportado()) {
    box.innerHTML = `<div class="pub-st bad">${ICON.bad}<div><b>Este navegador no permite guardar en carpetas.</b><br>Usa Microsoft Edge o Google Chrome. Mientras tanto puedes descargar el archivo y copiarlo a la carpeta de SharePoint.</div></div>`;
    return;
  }
  const st = await Publicador.estado(false); ui.carpeta = st;
  const nom = st.dir ? `<b>${esc(st.dir.name)}</b>` : '';
  const M = {
    'sin-carpeta': ['warn', 'Aún no has elegido la carpeta.', 'Elige la carpeta de planes de SharePoint que sincronizaste con OneDrive (en SharePoint: "⋯ → Sincronizar"). Se elige una sola vez en este equipo.'],
    'sin-permiso': ['warn', `Carpeta ${nom}: falta permiso.`, 'El navegador pedirá permiso para guardar en la carpeta al guardar el plan.'],
    'sin-marcador': ['warn', `Carpeta ${nom}: no tiene el marcador de la carpeta de planes.`, 'Verifica que sea la carpeta de SharePoint correcta. Puedes guardar, pero la app te pedirá confirmarlo.'],
    'lista': ['ok', `Carpeta ${nom} lista.`, 'Los planes se guardarán en esta carpeta.'],
    'error': ['bad', 'No se pudo revisar la carpeta.', esc(st.error || '')]
  }[st.estado];
  box.innerHTML = `<div class="pub-st ${M[0]}">${M[0] === 'ok' ? ICON.ok : M[0] === 'bad' ? ICON.bad : ICON.warn}<div><b>${M[1]}</b><br>${M[2]}</div></div>
    <div class="toolbar" style="margin-top:12px"><button class="btn" data-act="elegir-carpeta">${st.dir ? 'Cambiar carpeta' : 'Elegir carpeta'}</button>${st.dir ? '<button class="btn ghost" data-act="olvidar-carpeta">Olvidar carpeta</button>' : ''}</div>`;
}
async function paqueteFirmado(validar = true) {
  const paquete = await N.firmar(N.armarPaquete(PLAN, new Date(), { validar }));
  return { paquete, contenido: JSON.stringify(paquete, null, 2) + '\n' };
}
function registrarPublicacion(nombre, destino, paquete, carpeta) {
  PLAN.publicaciones.unshift({ fecha: new Date().toISOString(), archivo: nombre, destino, carpeta: carpeta || null, planes: paquete.resumen.total, hash: paquete.integridad.hash });
  PLAN.publicaciones = PLAN.publicaciones.slice(0, 50);
  guardar();
}
async function publicarUI() {
  if (!Publicador.soportado()) { toast('Este navegador no permite guardar en carpetas: se descargará el archivo.'); return descargarUI(); }
  let dir;
  try {
    let st = await Publicador.estado(true);                 // pide permiso dentro del clic del usuario
    if (st.estado === 'sin-carpeta') { dir = await Publicador.elegirCarpeta(); st = await Publicador.estado(true); }
    if (st.estado === 'sin-permiso') { toast('Sin permiso para guardar en la carpeta.'); return; }
    if (st.estado === 'error') throw new Error(st.error);
    dir = st.dir;
    if (st.estado === 'sin-marcador') {
      return confirmar({ titulo: 'Carpeta sin marcador', texto: `La carpeta <b>${esc(dir.name)}</b> no tiene el marcador de la carpeta de planes de SharePoint. ¿Seguro que es la carpeta correcta?`, si: 'Guardar aquí' }, () => escribirEn(dir));
    }
    await escribirEn(dir);
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    abrirModal(`<h3>No se pudo guardar el plan</h3><p class="mdesc">${esc(e.message || e)}</p><p class="mdesc">Puedes descargar el archivo y copiarlo manualmente a la carpeta de SharePoint.</p><div class="modal-acts"><button class="btn" data-act="cerrar-modal">Cerrar</button><button class="btn primary" data-act="descargar" data-cerrar="1">Descargar archivo</button></div>`);
  }
}
async function escribirEn(dir) {
  try {
    const { paquete, contenido } = await paqueteFirmado();
    const nombre = await Publicador.publicar(dir, N.nombreBase(PLAN.meta), contenido);
    registrarPublicacion(nombre, 'carpeta', paquete, dir.name);
    render();
    abrirModal(`<h3>Plan guardado</h3><p class="mdesc">Se creó <span class="fname" style="padding:1px 6px">${esc(nombre)}</span> en la carpeta <b>${esc(dir.name)}</b>.</p>
      <p class="mdesc">OneDrive lo subirá a SharePoint en unos minutos: espera a que en el Explorador pase de 🔄 a ✅.</p><div class="modal-acts"><button class="btn primary" data-act="cerrar-modal">Entendido</button></div>`);
  } catch (e) {
    abrirModal(`<h3>No se pudo guardar el plan</h3><p class="mdesc">${esc(e.message || e)}</p><div class="modal-acts"><button class="btn" data-act="cerrar-modal">Cerrar</button><button class="btn primary" data-act="descargar" data-cerrar="1">Descargar archivo</button></div>`);
  }
}
async function descargarUI() {
  let r; try { r = await paqueteFirmado(); } catch (e) { toast(e.message); return; }
  const { paquete, contenido } = r;
  const nombre = N.nombreBase(PLAN.meta) + '.json';
  Publicador.descargar(nombre, contenido);
  registrarPublicacion(nombre, 'descarga', paquete);
  render(); toast('Archivo descargado: cópialo a la carpeta de SharePoint');
}
/* Vista para el cliente (ADR-0030): la misma app en solo lectura con el plan incrustado.
   No lleva los planes eliminados ni el historial de archivos guardados. */
function vistaClienteUI() {
  if (!PLAN || MODO_CLIENTE) return;
  const datos = {
    app: 'interlan-plan-mejora-vista-cliente', version: N.APP_VERSION, generadoEn: new Date().toISOString(),
    plan: { meta: PLAN.meta, plantilla: PLAN.plantilla, fases: PLAN.fases, grupos: PLAN.grupos, planes: PLAN.planes, planesEliminados: [], publicaciones: [] }
  };
  const json = JSON.stringify(datos).replace(/</g, '\\u003c');
  const tag = 'scr' + 'ipt';  // sin la etiqueta literal: el HTML de la app debe tener un solo bloque de script
  const html = HTML_APP.replace('<body>', () => `<body>\n<${tag} type="application/json" id="datosCliente">${json}</${tag}>`);
  let nombre;
  try { nombre = N.nombreBase(PLAN.meta).replace(/^PlanM-/, 'VistaCliente-') + '.html'; } catch (e) { toast(e.message); return; }
  Publicador.descargar(nombre, html, 'text/html');
  toast(`Vista para el cliente descargada: ${nombre}`);
}
async function respaldoUI() {
  if (!PLAN) return;
  try {
    const { contenido } = await paqueteFirmado(false);
    Publicador.descargar('Respaldo_' + N.nombreBase(PLAN.meta) + '.json', contenido);
    toast('Respaldo descargado');
  } catch (e) { abrirModal(`<h3>No se pudo generar el respaldo</h3><p class="mdesc">${esc(e.message)}</p><div class="modal-acts"><button class="btn primary" data-act="cerrar-modal">Entendido</button></div>`); }
}

/* =========================================================================
   EVENTOS
   ========================================================================= */
$('#nav').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) go(b.dataset.view); });
document.addEventListener('click', e => {
  const v = e.target.closest('#main [data-view], #modal [data-view]');
  if (v) { e.preventDefault(); if (v.dataset.cerrar) cerrarModal(); go(v.dataset.view); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, id = a.dataset.id;
  if (a.tagName === 'A') e.preventDefault();
  if (a.dataset.cerrar) cerrarModal();
  const x = id && PLAN ? PLAN.planes.find(p => p.id === id) : null;
  if (accionAsistente(act, a)) return;
  switch (act) {
    case 'toggle': ui.open[id] = !ui.open[id]; conScroll(render); break;
    case 'expandir': case 'contraer': PLAN.planes.filter(coincide).forEach(p => { ui.open[p.id] = act === 'expandir'; }); conScroll(render); break;
    case 'limpiar-q': ui.q = ''; $('#gSearch').value = ''; conScroll(render); break;
    case 'agregar': modalPlan(null); break;
    case 'editar': if (x) modalPlan(x); break;
    case 'noaplica':
      if (!x) break;
      if (x.noAplica) { N.setNoAplica(PLAN, id, false); guardar(); conScroll(render); toast(`${x.code} vuelve a aplicar`); }
      else modalNoAplica(x);
      break;
    case 'eliminar':
      if (x) confirmar({ titulo: `Eliminar ${x.code}`, texto: `<b>${esc(x.title)}</b><br>El plan no se guardará en el archivo; su código queda registrado como eliminado. Puedes restaurarlo mientras no cierres este plan.`, si: 'Eliminar plan', peligro: true },
        () => { N.eliminarPlan(PLAN, id); delete ui.open[id]; guardar(); conScroll(render); toast(`${x.code} eliminado`); });
      break;
    case 'restaurar-cur': if (x) { N.restaurarCur(PLAN, id); guardar(); conScroll(render); toast(`${x.code}: Actual con el valor de la plantilla`); } break;
    case 'restaurar': try { const p = N.restaurarPlan(PLAN, id); guardar(); conScroll(render); toast(`${p.code} restaurado`); } catch (err) { toast(err.message); } break;
    case 'cerrar-modal': cerrarModal(); break;
    case 'cargar-plantilla': elegirArchivo('plantilla'); break;
    case 'crear': crearPlanUI(); break;
    case 'retomar': antesDeReemplazar('Retomar otro plan', () => elegirArchivo('publicado')); break;
    case 'nuevo': antesDeReemplazar('Iniciar un plan nuevo', () => { PLAN = null; Almacen.escribir(CLAVE, null); ui.nuevo = { plantilla: null, hash: null, archivo: '' }; go('inicio'); }); break;
    case 'usar-respaldo': {
      const r = Almacen.respaldos()[+a.dataset.i]; if (!r) break;
      antesDeReemplazar('Recuperar una copia automática', () => { PLAN = r.plan; N.migrarDecisiones(PLAN); guardar(); go('plan'); toast('Copia recuperada'); });
      break;
    }
    case 'cambiar-tecnico':
      abrirModal(`<h3>Cambiar técnico</h3><p class="mdesc">El nombre del técnico va en el archivo del plan y en su nombre.</p><form id="fTec"><div class="row"><label for="tNom">Nombre del técnico *</label><input class="input" id="tNom" maxlength="80" value="${esc(PLAN.meta.tecnico)}"></div><p class="err" id="tErr"></p><div class="modal-acts"><button type="button" class="btn" data-act="cerrar-modal">Cancelar</button><button type="submit" class="btn primary">Guardar</button></div></form>`);
      $('#fTec').onsubmit = ev => { ev.preventDefault(); const nv = $('#tNom').value.trim(); if (!N.normalizar(nv)) { $('#tErr').textContent = 'Escribe el nombre del técnico.'; return; } PLAN.meta.tecnico = nv; Almacen.recordarTecnico(nv); guardar(); cerrarModal(); render(); };
      break;
    case 'publicar': publicarUI(); break;
    case 'descargar': descargarUI(); break;
    case 'respaldo': respaldoUI(); break;
    case 'vista-cliente': vistaClienteUI(); break;
    case 'elegir-carpeta': Publicador.elegirCarpeta().then(() => refrescarCarpeta()).catch(err => { if (err.name !== 'AbortError') toast(err.message); }); break;
    case 'olvidar-carpeta': Carpeta.olvidar().then(() => { refrescarCarpeta(); toast('Carpeta olvidada en este equipo'); }); break;
    default: break;
  }
});
$('#main').addEventListener('change', e => {
  const s = e.target;
  if (s.dataset.dec) {
    const p = PLAN.planes.find(x => x.id === s.dataset.dec);
    try { N.setDecision(PLAN, s.dataset.dec, s.value); guardar(); conScroll(render); toast(`${p.code}: ${N.DEC[s.value].l}`); } catch (err) { toast(err.message); conScroll(render); }
  } else if (s.dataset.app) {
    const p = PLAN.planes.find(x => x.id === s.dataset.app);
    try { N.setAplicado(PLAN, s.dataset.app, s.checked); guardar(); conScroll(render); toast(`${p.code}: ${s.checked ? 'aplicado y ejecutado en la consola' : 'aplicación en consola desmarcada'}`); } catch (err) { toast(err.message); conScroll(render); }
  } else if (s.dataset.filtro) { ui.f[s.dataset.filtro] = s.value; conScroll(render); }
  else if (s.dataset.asisM === 'forma') conScroll(render);
});
$('#main').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.campo && t.dataset.id) { if (t.classList.contains('ta')) ajustarAltura(t); try { N.setCampo(PLAN, t.dataset.id, t.dataset.campo, t.value); guardarLuego(); if (t.dataset.campo === 'cur') marcarMod(t.dataset.id); } catch (err) { toast(err.message); } }
  else if (t.id === 'iTec' || t.id === 'iCli') { const n = $('#iNombre'); if (n) n.textContent = nombrePrevio(); }
  else if (t.dataset.asis) { datosAsis()[t.dataset.asis] = t.dataset.asis === 'codigo' ? t.value.toUpperCase() : t.value; if (t.dataset.asis === 'codigo' && t.value !== t.value.toUpperCase()) { const c = t.selectionStart; t.value = t.value.toUpperCase(); t.setSelectionRange(c, c); } guardarAsis(); }
  else if (t.dataset.asisM) { datosAsis().manuales[+t.dataset.i][t.dataset.asisM] = t.value; guardarAsis(); }
});
$('#gSearch').addEventListener('input', e => { ui.q = e.target.value; if (!PLAN) return; if (ui.view !== 'plan') ui.view = 'plan'; render(); const g = $('#gSearch'); g.focus(); });
$('#fileIn').addEventListener('change', e => { const f = e.target.files[0]; if (f) alElegirArchivo(f); });
$('#bEdit').addEventListener('click', () => { ui.edit = !ui.edit; Almacen.escribir(CLAVE_EDICION, ui.edit); document.body.classList.toggle('is-edit', ui.edit); conScroll(render); toast(ui.edit ? 'Modo edición activo: puedes registrar decisiones, aplicado en consola, observaciones y actualizar el valor actual' : 'Modo lectura: así verá el plan el cliente'); });
$('#bPublicar').addEventListener('click', () => { if (PLAN) go('publicar'); });
$('#bRespaldo').addEventListener('click', respaldoUI);
$('#bRetomar').addEventListener('click', () => antesDeReemplazar('Retomar otro plan', () => elegirArchivo('publicado')));
$('#bNuevo').addEventListener('click', () => { if (!PLAN) { go('inicio'); return; } antesDeReemplazar('Iniciar un plan nuevo', () => { PLAN = null; Almacen.escribir(CLAVE, null); go('inicio'); }); });
$('#bTheme').addEventListener('click', () => { const r = document.documentElement; const cur = r.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); r.dataset.theme = cur === 'light' ? 'dark' : 'light'; if (!MODO_CLIENTE) Almacen.escribir(CLAVE_TEMA, r.dataset.theme); });
let tAltura = null;
window.addEventListener('resize', () => { clearTimeout(tAltura); tAltura = setTimeout(() => document.querySelectorAll('#main textarea.ta').forEach(ajustarAltura), 150); });
$('#modalBg').addEventListener('click', e => { if (e.target.id === 'modalBg') cerrarModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarModal(); });
window.addEventListener('storage', e => { if (!MODO_CLIENTE && e.key === CLAVE) { PLAN = cargarActivo(); render(); toast('El plan se actualizó en otra pestaña'); } });

/* ---------- inicio ---------- */
(function iniciar() {
  if (MODO_CLIENTE) {
    document.documentElement.dataset.theme = 'light';
    document.body.classList.add('modo-cliente');
    $('#fPie').textContent = `Plan de mejora elaborado por Interlan · ${PLAN.meta.cliente} · ${PLAN.meta.solucion}`;
    $('#fNota').textContent = `Documento de solo lectura · generado el ${fmtFechaHora(DATOS_CLIENTE.generadoEn)}`;
    render();
    return;
  }
  document.documentElement.dataset.theme = Almacen.leer(CLAVE_TEMA, 'light') || 'light';
  ui.edit = Almacen.leer(CLAVE_EDICION, true) !== false;
  document.body.classList.toggle('is-edit', ui.edit);
  const u = Almacen.leer(CLAVE_UI, null);
  if (PLAN && u && VIEWS[u.view]) ui.view = u.view;
  setSaved(true);
  render();
})();
