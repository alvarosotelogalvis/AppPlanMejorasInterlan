/* Núcleo de cálculo de la vista Control (funciones puras). Origen: vista de referencia, ADR-0031. */
/* =========================================================================
   NÚCLEO DE CÁLCULO · Seguimiento de planes de mejora por plataforma
   Funciones puras: sin DOM ni almacenamiento. Se prueban con node (tests/).
   ========================================================================= */
'use strict';
const CORE = (() => {

/* ---------- Constantes de negocio ---------- */
const SEV = { crit:{l:'Crítica',w:10,o:0}, high:{l:'Alta',w:6,o:1}, med:{l:'Media',w:3,o:2}, low:{l:'Baja',w:1,o:3} };
const PHASES = { 1:{l:'Fase 1 · Inmediata',w:'0 – 30 días'}, 2:{l:'Fase 2 · Corto plazo',w:'30 – 60 días'}, 3:{l:'Fase 3 · Consolidación',w:'60 – 90 días'} };
/* Decisión del cliente (la misma del dashboard del assessment) */
const DEC = { pendiente:{l:'Pendiente'}, aprobado:{l:'Aprobado'}, diferido:{l:'Diferido'}, rechazado:{l:'Rechazado'} };
/* Estados de ejecución (los mismos del módulo Ejecución del assessment) */
const ST = {
  porprog:{l:'Por programar', o:0, open:true },
  prog:   {l:'Programado',    o:1, open:true },
  ejec:   {l:'En ejecución',  o:2, open:true },
  aplic:  {l:'Aplicado',      o:3, open:false},
  verif:  {l:'Verificado',    o:4, open:false},
  rev:    {l:'Revertido',     o:5, open:true },
};
const ST_ORDER = ['porprog','prog','ejec','aplic','verif','rev'];
const EFFORT_H = { Bajo:12, Medio:32, Alto:60 };
const ACT_TYPES = {
  reunion:{l:'Reunión con el cliente'},
  cab:    {l:'Comité de cambios'},
  config: {l:'Configuración en consola'},
  pruebas:{l:'Pruebas y validación'},
  doc:    {l:'Documentación y evidencias'},
  coord:  {l:'Coordinación y seguimiento'},
  capac:  {l:'Capacitación y transferencia'},
};
/* Ciclo de vida del assessment por plataforma (metodología Interlan).
   Cada etapa la marca el analista y la valida la CSM (dictamen). */
const STAGES = [
  {k:'plan',  l:'Planeación',              d:'Alcance, accesos a la consola y cronograma acordados con el cliente', who:'analista'},
  {k:'lev',   l:'Levantamiento',           d:'Extracción de políticas, configuraciones y evidencias de la consola',   who:'analista'},
  {k:'ana',   l:'Análisis y línea base',   d:'Reglas de línea base, hallazgos y severidad frente a buenas prácticas', who:'analista'},
  {k:'pm',    l:'Planes de mejora',        d:'Riesgo, impacto, plan de acción y marcos de referencia por hallazgo',   who:'analista'},
  {k:'qa',    l:'Control de calidad CSM',  d:'Revisión de la CSM con la lista de control de calidad',                 who:'csm'},
  {k:'ent',   l:'Entrega oficial',         d:'Dashboard e informe ejecutivo entregados al cliente',                   who:'csm'},
  {k:'dec',   l:'Decisión del cliente',    d:'El administrador de la plataforma se reúne con el cliente y registra la autorización por punto', who:'admin'},
  {k:'eje',   l:'Ejecución y seguimiento', d:'Planes autorizados en ejecución; el administrador da la aprobación final de cada uno',                   who:'analista'},
  {k:'cie',   l:'Cierre',                  d:'Todos los aprobados verificados en consola y acta de cierre con el cliente', who:'admin'},
];
const STAGE_ST = { pend:{l:'Por iniciar'}, curso:{l:'En curso'}, hecho:{l:'Completada'} };
const QA_ITEMS = [
  ['inv','Inventario de políticas y configuraciones completo, tal como aparece en la consola'],
  ['nd','Lo no documentado figura como N/D y está listado como pendiente'],
  ['base','Reglas de línea base con severidad y fuente del fabricante'],
  ['plan','Cada plan tiene riesgo, impacto al negocio, impacto del cambio, por qué y plan de acción'],
  ['marcos','Marcos de referencia: NIST CSF 2.0, SP 800-53, ISO 27001, CIS v8, MITRE, SFC CE 007, PCI DSS'],
  ['anon','Anonimización de hashes, rutas, IP, hostnames y cuentas de API'],
  ['pdf','Informe ejecutivo PDF con tabla de autorización del cliente'],
  ['resp','Dashboard probado en computador, tablet y celular'],
];
const DICT = { conforme:{l:'Conforme'}, observacion:{l:'Observación'}, noconforme:{l:'No conforme'} };
function stageInfo(pl){
  const st = pl.stages||{}; let done=0, cur=null;
  STAGES.forEach(x=>{ const v=st[x.k]||{}; if(v.st==='hecho' && v.val==='conforme') done++; else if(!cur) cur=x.k; });
  return { done, total:STAGES.length, pct:Math.round(done/STAGES.length*100), cur, curL: cur ? STAGES.find(x=>x.k===cur).l : 'Cerrado' };
}
function qaInfo(pl){ const q=pl.qa||{}; const ok=QA_ITEMS.filter(([k])=>(q[k]||{}).st==='conforme').length; const obs=QA_ITEMS.filter(([k])=>['observacion','noconforme'].includes((q[k]||{}).st)).length; return {ok, obs, total:QA_ITEMS.length}; }
const DAY_CAP = 8;          // horas laborables por persona y día
const DAY_MAX = 12;         // tope de registro por persona y día
const STALE_DAYS = 7;       // días sin actividad que generan alerta
const CPI_MIN = 8;          // horas mínimas para que la eficiencia sea representativa

/* ---------- Fechas (cadenas YYYY-MM-DD, aritmética en UTC) ---------- */
const D = s => { const [y,m,d] = String(s).split('-').map(Number); return Date.UTC(y, m-1, d); };
const iso = t => new Date(t).toISOString().slice(0,10);
const addDays = (s,n) => iso(D(s) + n*864e5);
const diffDays = (a,b) => Math.round((D(b) - D(a)) / 864e5); // b - a
const isWeekend = s => { const w = new Date(D(s)).getUTCDay(); return w===0 || w===6; };
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s||'') && iso(D(s)) === s;
function workDays(a,b){ /* días hábiles entre a y b, ambos incluidos */
  if(!a||!b||D(b)<D(a)) return 0; let n=0; for(let t=D(a); t<=D(b); t+=864e5){ const w=new Date(t).getUTCDay(); if(w!==0&&w!==6) n++; } return n; }
function weekStart(s){ const t=D(s), w=(new Date(t).getUTCDay()+6)%7; return iso(t - w*864e5); } // lunes

/* ---------- Plan: progreso y estado ---------- */
const round1 = x => Math.round(x*10)/10;
const inScope = p => p.decision === 'aprobado';
function estHours(p){ return Number.isFinite(p.estH) && p.estH>0 ? p.estH : (EFFORT_H[p.effort] || 20); }
/* Avance físico = pasos completados / pasos totales.
   Verificado = 100 % por definición; Revertido = 0 % (el cambio se deshizo). */
function progress(p){
  if(p.state==='verif') return 100;
  if(p.state==='rev') return 0;
  const s = p.steps||[]; if(!s.length) return p.state==='aplic' ? 100 : 0;
  return Math.round(s.filter(x=>x.done).length / s.length * 100);
}
function isClosed(p){ return p.state==='aplic' || p.state==='verif'; }
function isOverdue(p, today){ return inScope(p) && !isClosed(p) && !!p.planEnd && D(p.planEnd) < D(today); }
function daysLate(p, today){ return isOverdue(p,today) ? workDays(addDays(p.planEnd,1), today) : 0; }
/* Valor planificado de un plan a la fecha: fracción hábil transcurrida de su ventana */
function plannedFrac(p, day){
  if(!p.planStart || !p.planEnd) return 0;
  if(D(day) < D(p.planStart)) return 0;
  if(D(day) >= D(p.planEnd)) return 1;
  const tot = workDays(p.planStart, p.planEnd); if(!tot) return 1;
  return Math.min(1, workDays(p.planStart, day) / tot);
}

/* Reglas de coherencia de estado: devuelve lista de problemas (vacía = coherente) */
function validatePlan(p){
  const e=[]; const pr=progress(p); const s=p.steps||[];
  if(!ST[p.state]) e.push('Estado desconocido');
  if(p.state!=='porprog' && inScope(p) && (!p.planStart||!p.planEnd)) e.push('Faltan las fechas programadas');
  if(p.planStart && p.planEnd && D(p.planEnd) < D(p.planStart)) e.push('La fecha de fin es anterior a la de inicio');
  if(p.state==='verif' && s.length && s.some(x=>!x.done)) e.push('Verificado con pasos pendientes');
  if(p.state==='verif' && !p.evidence) e.push('Verificado sin evidencia de verificación');
  if(p.state==='aplic' && s.length && pr<100) e.push('Aplicado con pasos pendientes');
  if((p.state==='aplic'||p.state==='verif') && !p.doneDate) e.push('Sin fecha de aplicación');
  if((p.state==='aplic'||p.state==='verif'||p.state==='ejec') && !p.chg) e.push('Sin número de control de cambios');
  if(!inScope(p) && ['prog','ejec','aplic','verif','rev'].includes(p.state)) e.push(`Con estado «${(ST[p.state]||{}).l}» sin aprobación del cliente`);
  if(!p.owner && inScope(p) && p.state!=='porprog') e.push('Sin responsable');
  if(p.doneDate && !['aplic','verif'].includes(p.state)) e.push('Fecha de aplicación en un plan no aplicado');
  if(p.doneDate && p.planStart && D(p.doneDate)<D(p.planStart)) e.push('Aplicado antes del inicio programado');
  if(p.verifDate && p.doneDate && D(p.verifDate)<D(p.doneDate)) e.push('Verificado antes de aplicarse');
  if(p.state==='rev' && s.some(x=>x.done)) e.push('Revertido con pasos marcados');
  return e;
}
/* Transiciones permitidas (impiden saltos sin control) */
const NEXT = { porprog:['prog'], prog:['ejec','porprog'], ejec:['aplic','rev','prog'], aplic:['verif','rev','ejec'], verif:['rev'], rev:['prog','ejec'] };
/* Salida para planes que el cliente sacó del alcance con trabajo hecho: revertir y devolver a «Por programar» */
const NEXT_OUT = { porprog:[], prog:['porprog'], ejec:['rev'], aplic:['rev'], verif:['rev'], rev:['porprog'] };
const nextOf = p => inScope(p) ? NEXT[p.state]||[] : NEXT_OUT[p.state]||[];
function canMove(p, to, why){
  if(p.state===to) return {ok:true};
  if(!inScope(p)){
    if(!NEXT_OUT[p.state] || !NEXT_OUT[p.state].includes(to)) return {ok:false, msg:`El cliente no ha aprobado este punto. Desde «${ST[p.state].l}» solo puede pasar a ${(NEXT_OUT[p.state]||[]).map(k=>'«'+ST[k].l+'»').join(' o ')||'ningún otro estado'}.`};
    if(to==='rev' && !(why&&why.reason)) return {ok:false, msg:'Indique el motivo de la reversión.'};
    return {ok:true};
  }
  if(!NEXT[p.state] || !NEXT[p.state].includes(to)) return {ok:false, msg:`No se puede pasar de «${ST[p.state].l}» a «${ST[to].l}». Siguiente paso permitido: ${(NEXT[p.state]||[]).map(k=>ST[k].l).join(' o ')}.`};
  if(!inScope(p) && to!=='porprog') return {ok:false, msg:'El cliente no ha aprobado este punto: no se puede programar ni ejecutar.'};
  if(to==='prog' && (!p.planStart || !p.planEnd)) return {ok:false, msg:'Defina las fechas de inicio y fin antes de programar.'};
  if(to==='prog' && !p.owner) return {ok:false, msg:'Asigne un responsable antes de programar.'};
  if((to==='ejec') && !p.chg) return {ok:false, msg:'Registre el número de control de cambios aprobado antes de ejecutar.'};
  if(to==='aplic' && (p.steps||[]).some(x=>!x.done)) return {ok:false, msg:'Complete todos los pasos del plan de acción antes de marcarlo como aplicado.'};
  if(to==='verif' && why && why.role && !['admin','jefe'].includes(why.role)) return {ok:false, msg:'La aprobación final (verificado en consola) la registra el administrador de la plataforma.'};
  if(to==='verif' && !(why&&why.evidence || p.evidence)) return {ok:false, msg:'Registre la evidencia de verificación en consola antes de marcarlo como verificado.'};
  if(to==='rev' && !(why&&why.reason)) return {ok:false, msg:'Indique el motivo de la reversión.'};
  return {ok:true};
}

/* ---------- Actividades ---------- */
function validateActivity(a, all, plans){
  const e=[];
  if(!validDate(a.date)) e.push('Fecha inválida');
  const h=Number(a.hours);
  if(!Number.isFinite(h) || h<=0) e.push('Las horas deben ser mayores que cero');
  else if(Math.round(h*4)!==h*4) e.push('Registre las horas en fracciones de 15 minutos (0,25)');
  if(!ACT_TYPES[a.type]) e.push('Tipo de actividad inválido');
  if(!a.desc || String(a.desc).trim().length<5) e.push('Describa la actividad (mínimo 5 caracteres)');
  if(!a.by) e.push('Falta la persona que registra');
  if(a.plan && plans && !plans.some(p=>p.key===a.plan)) e.push('El plan asociado no existe');
  if(Number.isFinite(h) && all){
    const same = all.filter(x=>x.id!==a.id && x.by===a.by && x.date===a.date).reduce((s,x)=>s+Number(x.hours||0),0);
    if(same + h > DAY_MAX) e.push(`Supera ${DAY_MAX} h registradas por ${a.by} el ${a.date} (ya tiene ${round1(same)} h)`);
  }
  return e;
}
const sumH = L => round1(L.reduce((s,a)=>s+Number(a.hours||0),0));
function rawHoursByPlan(acts){ const m={}; acts.forEach(a=>{ if(a.plan) m[a.plan]=(m[a.plan]||0)+Number(a.hours||0); }); return m; }
/* Horas superadas: plan abierto con más horas que las estimadas, o cerrado con 25 % más */
function overBudgetP(p, h){ const e=estHours(p); return isClosed(p) ? h > e*1.25 : h > e; }
function hoursByPlan(acts){ const m={}; acts.forEach(a=>{ const k=a.plan||'_gen'; m[k]=(m[k]||0)+Number(a.hours||0); }); Object.keys(m).forEach(k=>m[k]=round1(m[k])); return m; }
function groupSum(acts, keyFn){ const m={}; acts.forEach(a=>{ const k=keyFn(a); m[k]=(m[k]||0)+Number(a.hours||0); }); Object.keys(m).forEach(k=>m[k]=round1(m[k])); return m; }
function lastActivity(acts, key){ let d=null; acts.forEach(a=>{ if(a.plan===key && (!d||D(a.date)>D(d))) d=a.date; }); return d; }

/* ---------- Indicadores del portafolio ----------
   Todos los indicadores se calculan sobre los planes APROBADOS (alcance de ejecución).
   EV (avance ganado) = Σ peso·avance / Σ peso   (peso = severidad: 10/6/3/1)
   PV (avance planificado) = Σ peso·fracción programada a la fecha / Σ peso
   SPI = EV / PV (≥ 1 adelantado)   ·   CPI = horas estimadas ganadas / horas reales  */
function portfolio(plans, acts, today){
  const all=plans, sc=plans.filter(inScope);
  const W = p=>SEV[p.sev].w;
  const wt = sc.reduce((s,p)=>s+W(p),0) || 1;
  const ev = sc.reduce((s,p)=>s+W(p)*progress(p)/100,0)/wt*100;
  const pv = sc.reduce((s,p)=>s+W(p)*plannedFrac(p,today),0)/wt*100;
  const actsIn = acts.filter(a=>D(a.date)<=D(today));
  const hp = rawHoursByPlan(actsIn);
  const scKeys = new Set(sc.map(p=>p.key));
  const hPlansRaw = actsIn.filter(a=>a.plan && scKeys.has(a.plan)).reduce((s,a)=>s+Number(a.hours||0),0);
  const hOutRaw = actsIn.filter(a=>a.plan && !scKeys.has(a.plan)).reduce((s,a)=>s+Number(a.hours||0),0);
  const hGenRaw = actsIn.filter(a=>!a.plan).reduce((s,a)=>s+Number(a.hours||0),0);
  const hRevRaw = sc.filter(p=>p.state==='rev').reduce((s,p)=>s+(hp[p.key]||0),0);
  const hTotal = round1(hPlansRaw+hOutRaw+hGenRaw), hPlans=round1(hPlansRaw);
  const estTot = sc.reduce((s,p)=>s+estHours(p),0);
  const earnedH = sc.reduce((s,p)=>s+estHours(p)*progress(p)/100,0);
  const cpiBase = hPlansRaw - hRevRaw;
  const hiRisk = sc.filter(p=>p.sev==='crit'||p.sev==='high');
  const byState = Object.fromEntries(ST_ORDER.map(k=>[k, sc.filter(p=>p.state===k).length]));
  const byDec = Object.fromEntries(Object.keys(DEC).map(k=>[k, all.filter(p=>p.decision===k).length]));
  const overdue = sc.filter(p=>isOverdue(p,today));
  const stale = sc.filter(p=>['prog','ejec'].includes(p.state) && D(p.planStart||today)<=D(today) && (()=>{ const l=lastActivity(actsIn,p.key); return !l || diffDays(l,today) > STALE_DAYS; })());
  const overBudget = sc.filter(p=>overBudgetP(p, hp[p.key]||0));
  const inconsistent = all.filter(p=>inScope(p) || p.state!=='porprog').map(p=>({p, e:validatePlan(p)})).filter(x=>x.e.length);
  return {
    total: all.length, scope: sc.length, byDec, byState,
    closed: sc.filter(isClosed).length, verified: byState.verif,
    ev: round1(ev), pv: round1(pv), spi: pv>0 ? Math.round(ev/pv*100)/100 : null,
    hTotal, hPlans, hGeneral: round1(hGenRaw), hOut: round1(hOutRaw), hRev: round1(hRevRaw), estTot, earnedH: round1(earnedH),
    /* CPI: horas ganadas ÷ horas reales, sin las horas de planes revertidos (reproceso, se informa aparte).
       Con menos de CPI_MIN h registradas no es representativo. */
    cpi: cpiBase>=CPI_MIN ? Math.round(earnedH/cpiBase*100)/100 : null,
    cpiAll: hPlansRaw>=CPI_MIN ? Math.round(earnedH/hPlansRaw*100)/100 : null,
    unscheduled: sc.filter(p=>!p.planStart||!p.planEnd),
    riskClosed: hiRisk.length ? Math.round(hiRisk.filter(isClosed).length/hiRisk.length*100) : null,
    hiRiskTotal: hiRisk.length, hiRiskClosed: hiRisk.filter(isClosed).length,
    overdue, stale, overBudget, inconsistent,
  };
}
/* Serie semanal de avance ganado (real) y planificado: base del gráfico de evolución.
   El avance real de una semana se reconstruye con el historial de pasos (fecha de cada paso). */
/* Avance a una fecha pasada. Las reversiones guardan el ciclo anterior en p.cycles
   [{revDate, steps, verifDate}], de modo que revertir hoy no reescribe semanas ya reportadas. */
function progressAt(p, day){
  const cyc=(p.cycles||[]).filter(c=>c && c.revDate && D(day)<D(c.revDate)).sort((a,b)=>D(a.revDate)-D(b.revDate))[0];
  const src = cyc || p;
  if(!cyc && p.state==='rev') return 0;
  if(src.verifDate && D(src.verifDate)<=D(day)) return 100;
  const s=src.steps||[]; if(!s.length) return 0;
  return Math.round(s.filter(x=>x.done && x.doneDate && D(x.doneDate)<=D(day)).length/s.length*100);
}
/* Alcance vigente en una fecha: usa el historial de decisiones (decHist) para que sacar un plan
   del alcance hoy no reescriba semanas ya reportadas. Sin historial, usa la decisión actual. */
function inScopeAt(p, day){
  const h=(p.decHist||[]).filter(x=>x&&x.date&&D(x.date)<=D(day)).sort((a,b)=>D(a.date)-D(b.date)).pop();
  if(h) return h.st==='aprobado';
  if((p.decHist||[]).length) return false; // aún no había decisión en esa fecha
  return inScope(p);
}
function series(plans, from, to){
  const out=[]; const pt=d=>{ const sc=plans.filter(p=>inScopeAt(p,d)); const wt=sc.reduce((s,p)=>s+SEV[p.sev].w,0)||1;
    return { date:d, ev: round1(sc.reduce((s,p)=>s+SEV[p.sev].w*progressAt(p,d)/100,0)/wt*100), pv: round1(sc.reduce((s,p)=>s+SEV[p.sev].w*plannedFrac(p,d),0)/wt*100) }; };
  for(let d=from; D(d)<=D(to); d=addDays(d,7)) out.push(pt(d));
  if(out.length && out[out.length-1].date!==to) out.push(pt(to));
  return out;
}
/* Pronóstico de cierre: velocidad media de avance ganado en los últimos 14 días naturales */
/* Nunca antes del último fin programado de un plan abierto; advierte los aprobados sin programar. */
function forecast(plans, today){
  const a = series(plans, addDays(today,-14), today); if(a.length<2) return null;
  const v = (a[a.length-1].ev - a[0].ev) / diffDays(a[0].date, a[a.length-1].date); // puntos por día
  const rem = 100 - a[a.length-1].ev;
  const open = plans.filter(p=>inScope(p) && !isClosed(p));
  const lastEnd = open.map(p=>p.planEnd).filter(Boolean).sort().pop() || null;
  const unscheduled = open.filter(p=>!p.planStart||!p.planEnd).length;
  if(rem<=0) return {date:today, perWeek:round1(v*7), floor:false, unscheduled};
  if(v<=0) return {date:null, perWeek:0, unscheduled, lastEnd};
  let d = addDays(today, Math.ceil(rem/v)), floor=false;
  if(lastEnd && D(lastEnd)>D(d)){ d=lastEnd; floor=true; }
  return {date:d, perWeek:round1(v*7), floor, unscheduled, lastEnd};
}
/* Semáforo por plan, coherente con el SPI (desviación relativa) */
function light(p, today){
  if(!inScope(p)) return {c:'n', l:'Fuera de alcance'};
  if(p.state==='verif') return {c:'g', l:'Verificado'};
  if(p.state==='rev') return {c:'r', l:'Revertido'};
  if(isOverdue(p,today)) return {c:'r', l:'Vencido'};
  if(p.state==='aplic') return {c:'y', l:'Aplicado, por verificar'};
  if(!p.planStart||!p.planEnd){ const old = p.decDate && workDays(p.decDate,today)>10;
    return (old && (p.sev==='crit'||p.sev==='high')) ? {c:'r', l:'Aprobado sin programar hace más de 10 días'} : {c:'y', l:'Aprobado sin programar'}; }
  const pv = plannedFrac(p,today)*100, pr = progress(p);
  if(pv<=0) return {c:'g', l:'Aún no inicia'};
  if(pv<=15) return {c:'g', l:'En sus primeros días'};
  const r = pr/pv;
  return r>=0.9 ? {c:'g', l:'En plazo'} : r>=0.7 ? {c:'y', l:'Riesgo de retraso'} : {c:'r', l:'Retraso'};
}
/* Validación completa de una copia importada: se rechaza entera si un registro falla */
const RX_KEY=/^[a-z0-9]{2,12}:[A-Z]{2,5}-\d{2,3}$/, RX_CODE=/^[A-Z]{2,5}-\d{2,3}$/, RX_ID=/^[A-Za-z0-9_-]{2,40}$/;
function validateBackup(j, catalog){
  const e=[];
  if(!j || j.app!=='interlan-seguimiento-planes') return ['El archivo no es una copia de esta aplicación.'];
  if(!Array.isArray(j.plans) || !Array.isArray(j.acts)) return ['Faltan los planes o las actividades.'];
  if(j.plans.length>500 || j.acts.length>20000) return ['La copia supera los límites de tamaño.'];
  const keys=new Set();
  j.plans.forEach((p,i)=>{ const w=`Plan ${i+1}`;
    if(!p || typeof p!=='object'){ e.push(w+': no es un objeto'); return; }
    if(!RX_KEY.test(p.key||'')) e.push(w+': clave no válida'); else if(keys.has(p.key)) e.push(w+': clave repetida'); else keys.add(p.key);
    if(catalog && !p.custom && !catalog.some(c=>c.key===p.key)) e.push(`${w}: la clave ${String(p.key).slice(0,30)} no existe en el catálogo del assessment`);
    if(!RX_CODE.test(p.code||'')) e.push(w+': código no válido');
    if(!SEV[p.sev]) e.push(w+': prioridad no válida'); if(!ST[p.state]) e.push(w+': estado no válido'); if(!DEC[p.decision]) e.push(w+': decisión no válida');
    if(!PHASES[p.phase]) e.push(w+': fase no válida');
    if(typeof p.title!=='string' || !p.title.trim() || p.title.length>200) e.push(w+': título no válido');
    if(!Array.isArray(p.steps) || p.steps.some(s=>!s || typeof s.t!=='string' || typeof s.done!=='boolean' || (s.doneDate && !validDate(s.doneDate)))) e.push(w+': pasos no válidos');
    ['planStart','planEnd','doneDate','verifDate','revDate','decDate'].forEach(k=>{ if(p[k]!=null && !validDate(p[k])) e.push(`${w}: fecha ${k} no válida`); });
    if(p.estH!=null && !(Number.isFinite(p.estH) && p.estH>0 && p.estH<1000)) e.push(w+': horas estimadas no válidas');
    ['owner','chg','evidence','notes','rec'].forEach(k=>{ if(p[k]!=null && typeof p[k]!=='string') e.push(`${w}: campo ${k} no válido`); });
    if(p.cycles!=null && (!Array.isArray(p.cycles) || p.cycles.some(c=>!c || typeof c!=='object' || !validDate(c.revDate) || !Array.isArray(c.steps) || c.steps.some(s=>!s||typeof s.t!=='string')))) e.push(w+': historial de reversiones no válido');
  });
  if(j.meta!=null && (typeof j.meta!=='object' || Array.isArray(j.meta))) e.push('Configuración (meta) no válida');
  if(j.plans.some(p=>p&&p.decHist!=null&&(!Array.isArray(p.decHist)||p.decHist.some(x=>!x||!DEC[x.st]||!validDate(x.date))))) e.push('Historial de decisiones no válido');
  if(j.audit!=null && (!Array.isArray(j.audit) || j.audit.some(a=>!a||typeof a!=='object'))) e.push('Historial de cambios no válido');
  const ids=new Set();
  j.acts.forEach((a,i)=>{ const w=`Actividad ${i+1}`;
    if(!a || typeof a!=='object'){ e.push(w+': no es un objeto'); return; }
    if(!RX_ID.test(a.id||'')) e.push(w+': identificador no válido'); else if(ids.has(a.id)) e.push(w+': identificador repetido'); else ids.add(a.id);
    if(!validDate(a.date)) e.push(w+': fecha no válida');
    if(!(Number.isFinite(a.hours) && a.hours>0 && a.hours<=DAY_MAX && Math.round(a.hours*4)===a.hours*4)) e.push(w+': horas no válidas');
    if(!ACT_TYPES[a.type]) e.push(w+': tipo no válido');
    if(typeof a.desc!=='string' || a.desc.length>400 || typeof a.by!=='string' || !a.by) e.push(w+': texto no válido');
    if(a.plan!=null && a.plan!=='' && !keys.has(a.plan)) e.push(w+': plan inexistente');
  });
  return e.slice(0,12);
}
/* Avisos (no bloquean) sobre la coherencia de una actividad con su plan */
function activityWarnings(a, plan){
  const w=[];
  if(validDate(a.date) && isWeekend(a.date)) w.push('La fecha cae en fin de semana');
  if(plan && validDate(a.date)){
    if(plan.planStart && D(a.date)<D(plan.planStart)) w.push(`Es anterior al inicio del plan (${plan.planStart})`);
    const end = plan.state==='verif' ? (plan.verifDate||plan.doneDate) : null;
    if(end && D(a.date)>D(end)) w.push(`El plan ya estaba verificado el ${end}`);
    if(plan.state==='aplic' && plan.doneDate && D(a.date)>D(plan.doneDate) && a.type==='config') w.push('Configuración en un plan ya aplicado: si hay un cambio nuevo, regrese el plan a «En ejecución»');
    if(plan.state==='rev' && plan.revDate && D(a.date)>D(plan.revDate) && ['config'].includes(a.type)) w.push('Configuración en un plan revertido: confirme que hay un nuevo cambio aprobado');
  }
  return w;
}
/* Dedicación por persona y semana frente a la capacidad (8 h × días hábiles) */
function utilization(acts, person, from, to){
  const L = acts.filter(a=>a.by===person && D(a.date)>=D(from) && D(a.date)<=D(to));
  const cap = workDays(from,to)*DAY_CAP;
  return { hours: sumH(L), cap, pct: cap? Math.round(sumH(L)/cap*100):0 };
}

/* ---------- Sincronización con el assessment ----------
   El JSON exportado por el dashboard del assessment trae S.decisions = {"<perfil>:<regla>":{st,date}}.
   Se enlaza por la misma clave; para módulos se acepta coincidencia por el id de la regla. */
function syncDecisions(plans, assessmentJson, platform){
  const dec = assessmentJson && assessmentJson.decisions; const res={matched:0, changed:[], unknown:[]};
  if(!dec || typeof dec!=='object') throw new Error('El archivo no contiene decisiones del assessment (campo "decisions").');
  const L = plans.filter(p=>p.platform===platform);
  Object.entries(dec).forEach(([k,v])=>{
    const st=v && v.st; if(!DEC[st]) return;
    const p = L.find(x=>x.srcKey===k);
    if(!p){ res.unknown.push(k); return; }
    res.matched++;
    if(p.decision!==st) res.changed.push({key:p.key, code:p.code, from:p.decision, to:st, date:(v.date&&validDate(v.date))?v.date:null});
  });
  return res;
}
return { STAGES, STAGE_ST, QA_ITEMS, DICT, stageInfo, qaInfo, SEV, PHASES, DEC, ST, ST_ORDER, NEXT, EFFORT_H, ACT_TYPES, DAY_CAP, DAY_MAX, STALE_DAYS,
  D, iso, addDays, diffDays, isWeekend, validDate, workDays, weekStart, round1,
  inScope, inScopeAt, nextOf, estHours, progress, isClosed, isOverdue, daysLate, plannedFrac, validatePlan, canMove,
  validateActivity, activityWarnings, sumH, hoursByPlan, rawHoursByPlan, overBudgetP, groupSum, lastActivity, portfolio, progressAt, series, forecast, light, validateBackup, utilization, syncDecisions, CPI_MIN };
})();
if (typeof module !== 'undefined') module.exports = CORE;

