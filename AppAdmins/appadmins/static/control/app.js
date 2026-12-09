/* Vista Control de planes de mejora · versión genérica de AppAdmins (ADR-0031).
   Generada desde la vista de referencia: sin datos de clientes, login ni escenario de demostración. */
/* =========================================================================
   APLICACIÓN · Control de planes de mejora por plataforma · Interlan
   Seguimiento del assessment (ciclo de vida + control de calidad) y de cada
   plan de mejora, con revisión de la CSM y supervisión de la jefatura.
   ========================================================================= */
'use strict';
const C = CORE;
/* AppAdmins: los datos de arranque y el adaptador `db` los entrega adaptador.js (ADR-0031). */
const BOOT = window.APPADMINS;
const DEMO_BUILD = false;
const APP_KEY = 'appadmins-control-' + BOOT.cliente.id;
const CLIENT = DATA.CLIENT, CLIENT_S = DATA.CLIENT_S;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = (v,d=0) => v==null||!Number.isFinite(+v) ? '—' : Number(v).toLocaleString('es-CO',{minimumFractionDigits:d,maximumFractionDigits:d});
const hf = v => nf(v, Number.isInteger(+v)?0:1);
const MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const DIA = ['dom','lun','mar','mié','jue','vie','sáb'];
const fd = s => { if(!s) return '—'; const t=new Date(C.D(s)); return `${t.getUTCDate()} ${MES[t.getUTCMonth()]}`; };
const fdy = s => { if(!s) return '—'; const t=new Date(C.D(s)); return `${t.getUTCDate()} ${MES[t.getUTCMonth()]} ${t.getUTCFullYear()}`; };
const fdw = s => { const t=new Date(C.D(s)); return `${DIA[t.getUTCDay()]} ${t.getUTCDate()} ${MES[t.getUTCMonth()]}`; };
const localToday = () => { const t=new Date(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`; };
const nowIso = () => new Date().toISOString();
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const TCOL = {reunion:'var(--t1)',cab:'var(--t2)',config:'var(--t3)',pruebas:'var(--t4)',doc:'var(--t6)',coord:'var(--t7)',capac:'var(--t5)'};
const SEVC = {crit:'var(--il-red)',high:'var(--il-orange)',med:'#E0B800',low:'#9A9DB2'};
const STC = {porprog:'var(--line-2)',prog:'var(--il-blue)',ejec:'#E0B800',aplic:'#A6DB80',verif:'var(--il-green)',rev:'#C4161A'};
const STT = {porprog:'#0A0A14',prog:'#FFFFFF',ejec:'#0A0A14',aplic:'#0A0A14',verif:'#0A0A14',rev:'#FFFFFF'};
const ABBR = {ses:'SES',esc:'ESC',crowd:'CS',trend:'TM',dark:'DT',vali:'VM'};
const ICO = {
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  board:'<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/>',
  gantt:'<path d="M3 5h8M7 10h10M5 15h7M10 20h11"/>',
  log:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  exec:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  data:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><circle cx="12" cy="17.5" r=".6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', out:'<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  dl:'<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3"/>', up:'<path d="M12 21V9m0 0l-4 4m4-4l4 4M4 7V4h16v3"/>',
  sync:'<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/>',
  chev:'<path d="M9 6l6 6-6 6"/>', left:'<path d="M15 6l-6 6 6 6"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5"/>',
  gavel:'<path d="M14 4l6 6M11 7l6 6M8.5 9.5l6 6M3 21l7-7"/>',
};
const ic = (n,cls='') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]||''}</svg>`;
const STI = {porprog:'<circle cx="12" cy="12" r="7"/>',prog:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',ejec:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',aplic:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',verif:'<path d="M5 12.5l4.5 4.5L19 7.5"/><path d="M3 21h18"/>',rev:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'};
const stPill = s => `<span class="sp st-${s}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STI[s]}</svg>${C.ST[s].l}</span>`;
const decPill = d => `<span class="dc dc-${d}"><i></i>${C.DEC[d].l}</span>`;
const priPill = s => `<span class="pri pri-${s}"><i></i>${C.SEV[s].l}</span>`;
const dictPill = d => d ? `<span class="dict dict-${d}">${d==='conforme'?ic('check'):ic('alert')}${C.DICT[d].l}</span>` : '<span class="dict dict-none">Sin dictamen</span>';
const pbar = (v,col) => `<div class="pbar"><div class="bar"><div style="width:${Math.max(0,Math.min(100,v))}%;background:${col||'var(--il-blue)'}"></div></div><b>${Math.round(v)}%</b></div>`;
const initials = n => String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const lum = hex => { const h=hex.replace('#',''); const [r,g,b]=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255).map(c=>c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)); return .2126*r+.7152*g+.0722*b; };
const onCol = hex => lum(hex)>0.28 ? '#0A0A14' : '#FFFFFF';
const opt = (v,cur,l) => `<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
const pctOf = (a,b) => b ? Math.round(a/b*100) : 0;
const plural = (n,s,p) => `${n} ${n===1?s:(p||s+'s')}`;

/* ============================ ESTADO Y ALMACENAMIENTO ============================ */
let S = { platforms:{}, plans:{}, reviews:{}, acts:{}, audit:{}, meta:{} };
const F0 = () => ({q:'',plat:'all',csm:'all',owner:'all',state:'all',sev:'all',dec:'all',flag:'all'});
const ui = { view:'portafolio', pid:null, ptab:'assessment', user:null, mode:'local', f:F0(), day:null, person:'all', period:'4w', kplat:'all', gplat:'all', rq:'mine', sel:null, tab:'resumen', ready:false };
let db = null, dlcap = null;
const ORDER_P = ['ses','esc','crowd','trend','dark','vali'];
const platsArr = () => Object.values(S.platforms).sort((a,b)=>{ const x=ORDER_P.indexOf(a.id), y=ORDER_P.indexOf(b.id); return (x<0?99:x)-(y<0?99:y) || (a.name<b.name?-1:1); });
const catIdx = k => { const i=DATA.CATALOG.findIndex(c=>c.key===k); return i<0?9999:i; };
const plansArr = () => Object.values(S.plans).sort((a,b)=>{ const x=ORDER_P.indexOf(a.platform), y=ORDER_P.indexOf(b.platform); return x-y || catIdx(a.key)-catIdx(b.key) || (a.code<b.code?-1:1); });
const plansOf = pid => plansArr().filter(p=>p.platform===pid);
const actsArr = () => Object.values(S.acts).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:((a.createdAt||'')<(b.createdAt||'')?1:-1));
const actsOf = pid => actsArr().filter(a=>a.platform===pid);
const revArr = () => Object.values(S.reviews).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(a.id<b.id?1:-1));
const auditArr = () => Object.values(S.audit).sort((a,b)=>a.ts<b.ts?1:-1);
const today = () => (S.meta.cutoff && C.validDate(S.meta.cutoff)) ? S.meta.cutoff : localToday();
const plat = id => S.platforms[id];
const pname = id => (plat(id)||{}).short || id;
const USERS = DATA.USERS;
const userByName = n => USERS.find(u=>u.name===n);
const analysts = () => USERS.filter(u=>u.role==='analista').map(u=>u.name);
const csms = () => USERS.filter(u=>u.role==='csm').map(u=>u.name);
const admins = () => USERS.filter(u=>u.role==='admin').map(u=>u.name);
const team = () => USERS.filter(u=>u.role!=='jefe').map(u=>u.name);
const alloc = () => { const a=S.meta&&S.meta.alloc; const o={}; team().forEach(n=>{ const v=a&&a[n]; o[n]=Number.isFinite(v)&&v>=5&&v<=100?v:50; }); return o; };
const pathKey = k => k.replace(/:/g,'~');
const isObj = o => o && typeof o==='object' && !Array.isArray(o);

/* ---------- Roles y permisos (se comprueban en cada escritura) ---------- */
const role = () => ui.user ? ui.user.role : null;
const isJefe = () => role()==='jefe';
const me = () => ui.user ? ui.user.name : '';
const isCSMof = pid => { const p=plat(pid); return isJefe() || (role()==='csm' && p && p.csm===me()); };
const isAnalystOf = pid => { const p=plat(pid); return role()==='analista' && p && p.analyst===me(); };
const isAdminOf = pid => { const p=plat(pid); return isJefe() || (role()==='admin' && p && p.admin===me()); };
/* Ejecutan los planes el analista y el administrador; la CSM hace seguimiento al assessment */
const canExec = pid => isAnalystOf(pid) || isAdminOf(pid);
const canWorkOn = pid => isCSMof(pid) || isAnalystOf(pid) || isAdminOf(pid);
const myPlats = () => platsArr().filter(p=> isJefe() || p.csm===me() || p.analyst===me() || p.admin===me()).map(p=>p.id);
class SaveError extends Error{}
function deny(msg){ toast(msg); throw new SaveError(msg); }
function needWork(pid){ if(!canWorkOn(pid)) deny(`Solo ${plat(pid)?`${plat(pid).analyst} (analista) o ${plat(pid).csm} (CSM)`:'el equipo asignado'} pueden modificar ${pname(pid)}.`); }
function needExec(pid){ if(!canExec(pid)) deny(`Los planes de ${pname(pid)} los ejecutan ${plat(pid)?`${plat(pid).analyst} (analista) y ${plat(pid).admin} (administrador)`:'el analista y el administrador'}; la CSM hace seguimiento al assessment.`); }
function needCSM(pid){ if(!isCSMof(pid)) deny(`Solo la CSM de ${pname(pid)} (${plat(pid)?plat(pid).csm:''}) o la jefatura pueden hacer este cambio.`); }
function needJefe(){ if(!isJefe()) deny('Solo la jefatura de Customer Success puede hacer este cambio.'); }

function loadLocal(){
  try{ const raw=localStorage.getItem(APP_KEY); if(raw){ const d=JSON.parse(raw); if(isObj(d)&&isObj(d.plans)&&isObj(d.platforms)){
    S={ platforms:d.platforms, plans:d.plans, reviews:isObj(d.reviews)?d.reviews:{}, acts:isObj(d.acts)?d.acts:{}, audit:isObj(d.audit)?d.audit:{}, meta:isObj(d.meta)?d.meta:{} };
    return true; } } }catch(e){}
  return false;
}
function saveLocal(){ if(ui.mode!=='local') return true; try{ localStorage.setItem(APP_KEY, JSON.stringify(S)); hideSaveErr(); return true; }catch(e){ saveFail('El navegador no permitió guardar el último cambio (almacenamiento lleno o bloqueado). Exporte una copia para no perder los datos.'); return false; } }
function saveFail(msg){ let b=$('#saveErr'); if(!b){ b=document.createElement('div'); b.id='saveErr'; b.className='save-err'; b.setAttribute('role','alert'); document.body.appendChild(b); }
  b.innerHTML=`<b>No se guardó el cambio.</b> <span>${esc(msg)}</span> <button class="btn sm" id="seExp">Exportar copia</button> <button class="btn sm ghost" id="seX" aria-label="Cerrar aviso">${ic('x')}</button>`; b.hidden=false;
  $('#seExp').onclick=exportData; $('#seX').onclick=()=>{ b.hidden=true; document.body.classList.remove('has-err'); }; document.body.classList.add('has-err'); }
function hideSaveErr(){ const b=$('#saveErr'); if(b) b.hidden=true; document.body.classList.remove('has-err'); }
function dbErr(e){ const c=e&&e.code; if(e&&e.serverMsg){ saveFail(e.serverMsg); return; } saveFail(c==='quota_exceeded'?'El almacén compartido está lleno: elimine registros antiguos.':c==='invalid_argument'?'Su nivel de acceso no permite guardar cambios en los datos compartidos.':'No se pudo guardar el cambio. Intente de nuevo.'); }
const clone = o => JSON.parse(JSON.stringify(o));
/* Escritura genérica: aplica en memoria, guarda y, si falla, revierte y lanza SaveError */
async function put(col, id, val){ const prev=S[col][id]; if(val) val.updatedAt=nowIso(), val.updatedBy=me();
  const path = col==='meta' ? 'meta/settings' : `${col}/${col==='plans'?pathKey(id):id}`;
  if(col==='meta'){ const pm=S.meta; S.meta=val; if(db){ try{ await db.doc(path).set(clone(val)); return; }catch(e){ S.meta=pm; dbErr(e); throw new SaveError('db'); } } if(!saveLocal()){ S.meta=pm; throw new SaveError('local'); } return; }
  if(val) S[col][id]=val; else delete S[col][id];
  if(db){ try{ if(val) await db.doc(path).set(clone(val)); else await db.doc(path).delete(); return; }catch(e){ if(prev) S[col][id]=prev; else delete S[col][id]; dbErr(e); throw new SaveError('db'); } }
  if(!saveLocal()){ if(prev) S[col][id]=prev; else delete S[col][id]; throw new SaveError('local'); } }
/* Las escrituras comparan con el registro guardado: cada campo sensible solo lo cambia el rol que corresponde */
const J = v => JSON.stringify(v===undefined?null:v);
const changed = (a,b,keys) => keys.filter(k=>J(a&&a[k])!==J(b&&b[k]));
async function wPlan(p){
  const prev=S.plans[p.key];
  if(!/^[a-z0-9]{2,12}:[A-Z]{2,5}-\d{2,3}$/.test(p.key||'') || !p.key.startsWith(p.platform+':')) deny('Clave de plan no válida para la plataforma.');
  if(prev && prev.platform!==p.platform) deny('No se puede cambiar la plataforma de un plan.');
  if(!prev && !p.custom) deny('Solo se registran planes nuevos con el formulario de registro.');
  needExec(p.platform);
  if(!isAdminOf(p.platform)){
    const ch=changed(prev,p,['decision','decDate','decHist','decRef','verifDate','verifBy','evidence']);
    if(prev && ch.length) deny('La autorización del cliente y la aprobación final (verificado) las registra el administrador de la plataforma.');
    if(!prev && (p.decision!=='pendiente' || p.state!=='porprog')) deny('Un plan nuevo inicia pendiente de decisión y por programar.');
  }
  if(p.state==='verif' && (!prev || prev.state!=='verif')){
    if(!isAdminOf(p.platform)) deny('La aprobación final (verificado en consola) la registra el administrador de la plataforma.');
    if(p.appliedBy && p.appliedBy===me()) deny('Quien aplicó el cambio no puede verificarlo (separación de funciones).');
  }
  await put('plans', p.key, p); }
async function wPlat(p){
  const prev=S.platforms[p.id]; if(!prev) deny('Plataforma inexistente.');
  needWork(p.id);
  if(!isJefe() && changed(prev,p,['id','name','short','vendor','kind','color','official','analyst','csm','admin']).length) deny('Los datos y asignaciones de la plataforma los cambia la jefatura.');
  for(const x of C.STAGES){ const A=prev.stages[x.k]||{}, B=p.stages[x.k]||{};
    if(!isCSMof(p.id) && changed(A,B,['val','valBy','valDate']).length && B.val!=null && x.who==='analista') deny('La validación de las etapas del analista la hace la CSM.');
    if(x.who==='csm' && !isCSMof(p.id) && changed(A,B,['st','start','end','val']).length) deny(`La etapa «${x.l}» la gestiona la CSM.`);
    if(x.who==='admin' && !isAdminOf(p.id) && changed(A,B,['st','start','end','val']).length) deny(`La etapa «${x.l}» la gestiona el administrador de la plataforma.`); }
  if(!isCSMof(p.id) && J(prev.qa)!==J(p.qa)) deny('El control de calidad lo registra la CSM.');
  await put('platforms', p.id, p); }
async function wRev(r){
  const prev=S.reviews[r.id];
  if(prev && prev.platform!==r.platform) deny('No se puede cambiar la plataforma de una revisión.');
  needWork(r.platform);
  if(!isCSMof(r.platform)){
    if(!prev) deny('Las revisiones las registra la CSM de la plataforma.');
    if(changed(prev,r,Object.keys({...prev,...r}).filter(k=>!['response','respBy','respDate','updatedAt','updatedBy'].includes(k))).length) deny('El analista solo registra la respuesta a la observación.');
  } else if(prev && J(prev.response)!==J(r.response) && !isJefe()) deny('La respuesta la registra el analista de la plataforma.');
  if(r.status==='cerrada' && prev && prev.status!=='cerrada' && prev.dict!=='conforme'){
    if(!r.response) deny('No se puede cerrar una observación sin respuesta del analista.');
    if(r.respBy===me()) deny('Quien respondió la observación no puede cerrarla.');
  }
  await put('reviews', r.id, r); }
function ownAct(a){ if(!a) return; if(isJefe()) return; if(!canWorkOn(a.platform)) deny(`No está asignado a ${pname(a.platform)}: registre las horas en su plataforma.`); if(a.by===me()) return; if(role()==='csm' && isCSMof(a.platform)) return; deny('Solo puede modificar sus propias actividades.'); }
async function wAct(a){ const prev=S.acts[a.id]; ownAct(a); if(prev) ownAct(prev); await put('acts', a.id, a); }
async function dAct(id){ ownAct(S.acts[id]); await put('acts', id, null); }
async function wMeta(m){ needJefe(); await put('meta', null, m); }
async function log(what, ref, pid){ if(!ui.user) return; const a={id:uid('L'), ts:nowIso(), by:me(), what, ref:ref||null, platform:pid||null}; S.audit[a.id]=a;
  if(db){ try{ await db.doc('audit/'+a.id).set(a); }catch(e){} } else saveLocal(); }

async function connectShared(){
  const d = BOOT && BOOT.db; dlcap = null;
  if(!d) return false;
  db = d; ui.mode='shared';
  const sub = (col, idf) => new Promise(res=>{ let first=true;
    db.collection(col).onSnapshot(snap=>{ const m={}; snap.docs.forEach(doc=>{ const v=doc.data(); if(v) m[idf(v,doc.id)]=v; });
      S[col]=m; if(first){ first=false; res(); } else if(ui.ready) rerender(); }, ()=>{ if(first){ first=false; res(); } }); });
  await Promise.all([ sub('platforms',v=>v.id), sub('plans',v=>v.key), sub('reviews',v=>v.id), sub('acts',v=>v.id), sub('audit',v=>v.id),
    new Promise(res=>{ let first=true; db.doc('meta/settings').onSnapshot(s=>{ S.meta = s.exists ? {...s.data()} : {}; if(first){ first=false; res(); } else if(ui.ready) rerender(); }, ()=>{ if(first){ first=false; res(); } }); }) ]);
  return true;
}
function rerender(){ if(document.querySelector('.modal-bg')){ ui.pending=true; return; } ui.pending=false; const y=window.scrollY; render(); window.scrollTo(0,y); }
function stateFrom(d){ return { platforms:Object.fromEntries(d.platforms.map(p=>[p.id,p])), plans:Object.fromEntries(d.plans.map(p=>[p.key,p])), reviews:Object.fromEntries((d.reviews||[]).map(r=>[r.id,r])), acts:Object.fromEntries((d.acts||[]).map(a=>[a.id,a])), audit:Object.fromEntries((d.audit||[]).map(a=>[a.id,a])), meta:d.meta||{} }; }
async function replaceAll(d){
  needJefe();
  const N=stateFrom(d);
  if(db){ toast('Actualizando los datos compartidos…');
    for(const col of ['platforms','plans','reviews','acts','audit']) for(const id of Object.keys(S[col])) if(!N[col][id]){ try{ await db.doc(`${col}/${col==='plans'?pathKey(id):id}`).delete(); }catch(e){} }
    try{ for(const col of ['platforms','plans','reviews','acts','audit']) for(const [id,v] of Object.entries(N[col])) await db.doc(`${col}/${col==='plans'?pathKey(id):id}`).set(clone(v));
      await db.doc('meta/settings').set(clone(N.meta)); }catch(e){ dbErr(e); throw new SaveError('db'); }
  }
  const prev=S; S=N; if(!saveLocal()){ S=prev; throw new SaveError('local'); }
}

/* ============================ ACCESO ============================ */
/* El login es el del servidor (ADR-0008): aquí solo se cierra la sesión. */
async function logout(){ try{ await BOOT.salir(); }catch(e){} location.replace('/entrar'); }

/* ============================ ARMAZÓN ============================ */
const NAV = [
  ['Seguimiento',[['portafolio','Portafolio','home'],['plataforma','Plataformas','grid'],['planes','Planes de mejora','list'],['revisiones','Revisiones y aprobaciones','shield']]],
  ['Ejecución',[['tablero','Tablero','board'],['cronograma','Cronograma','gantt'],['bitacora','Bitácora diaria','log'],['dedicacion','Dedicación','clock']]],
  ['Dirección',[['gerencia','Informe de jefatura','exec']]],
  ['Administración',[['datos','Datos y equipo','data'],['ayuda','Guía y metodología','help']]],
];
function shell(){
  $("#app").innerHTML = `<div class="stripe" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <header class="mast"><div class="mast-in">
    <div class="m-logo"><img class="lg-l" src="${LOGO.il}" alt="Interlan"><img class="lg-d" src="${LOGO.ild}" alt="Interlan"></div>
    <div class="m-title"><div class="m-eb">Customer Success · Assessments y planes de mejora</div><h1>Control de planes de mejora por plataforma <b>${CLIENT.toUpperCase()}</b></h1></div>
    <div class="m-client"><a class="btn sm ghost" href="/" title="Cambiar de cliente">${esc(CLIENT)}</a><button class="btn sm" id="bSalir" title="Cerrar sesión">${ic('out')}<span>Salir</span></button></div>
  </div></header>
  <div class="shell"><aside class="side" aria-label="Navegación"><div class="who"><span class="av">${initials(me())}</span><div><b>${esc(me())}</b><span>${esc(ui.user.roleL)}${myPlats().length&&!isJefe()?' · '+esc(myPlats().map(pname).join(', ')):''}</span></div></div>
    <nav class="nav" id="nav"></nav>
    <div class="side-foot"><span class="mode ${ui.mode}" id="mode"></span>
      <div style="display:flex;gap:6px"><button class="btn sm ghost" id="bTheme" title="Cambiar tema">${ic('moon')}<span>Tema</span></button><button class="btn sm ghost" id="bOut">${ic('out')}<span>Salir</span></button></div></div>
  </aside><main class="main" id="main"></main></div>
  <footer><div class="foot"><span>Control de planes de mejora · ${CLIENT} · Interlan</span><span id="fstamp"></span></div></footer>`;
  $('#bOut').onclick = logout; $('#bSalir').onclick = logout;
  $('#bTheme').onclick = () => { const r=document.documentElement; const cur=r.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'); r.dataset.theme=cur==='light'?'dark':'light'; try{localStorage.setItem(APP_KEY+'-theme',r.dataset.theme);}catch(e){} };
  $('#nav').addEventListener('click', e=>{ const b=e.target.closest('[data-v]'); if(b) go(b.dataset.v); });
}
function navHtml(){
  const q=reviewQueue(), mine=q.filter(x=>x.mine).length;
  const att=attention().filter(x=>x.rank<=1).length;
  return NAV.map(([g,items])=>`<div class="ng"><div class="ng-t">${g}</div>${items.map(([v,l,i])=>{ const c = v==='revisiones'?mine : v==='planes'?att : 0;
    return `<button data-v="${v}" class="${ui.view===v?'on':''}" ${ui.view===v?'aria-current="page"':''}>${ic(i)}<span>${l}</span>${c?`<span class="cnt" title="${v==='revisiones'?'Pendientes a su cargo':'Planes vencidos, revertidos o con datos por completar'}">${c}</span>`:''}</button>`; }).join('')}</div>`).join('');
}
let VIEWS = {};
function go(v, pid){ if(!VIEWS[v]) v='portafolio'; ui.view=v; if(pid) { ui.pid=pid; ui.ptab=ui.ptab||'assessment'; }
  const h = v==='plataforma'&&ui.pid ? 'plataforma/'+ui.pid : v;
  try{ if(location.hash.slice(1)!==h) history.replaceState(null,'','#'+h); }catch(e){}
  render(); window.scrollTo(0,0); try{ localStorage.setItem(APP_KEY+'-view', h); }catch(e){} }
function render(){
  if(!ui.user) return;
  try{ $('#nav').innerHTML = navHtml(); }catch(e){ $('#nav').innerHTML = NAV.map(([g,items])=>`<div class="ng"><div class="ng-t">${g}</div>${items.map(([v,l,i])=>`<button data-v="${v}">${ic(i)}<span>${l}</span></button>`).join('')}</div>`).join(''); }
  $('#mode').innerHTML = ui.mode==='shared' ? '<i></i>Datos compartidos del equipo' : '<i></i>Datos en este navegador';
  $('#mode').className = 'mode '+ui.mode;
  $('#fstamp').textContent = `Fecha de corte ${fdy(today())} · datos del equipo`;
  try{
    $('#main').innerHTML = modeBanner() + VIEWS[ui.view]();
    bindView();
    if(ui.sel && S.plans[ui.sel]) openPlan(ui.sel, ui.tab, true); else if(ui.sel) closePlan();
  }catch(e){ console.error(e); recovery(e); }
}
function modeBanner(){ return ''; }
function recovery(e){
  $('#main').innerHTML = ph('Recuperación','No se pudo mostrar esta vista','Los datos guardados tienen un formato inesperado.') +
   `<div class="card"><div class="card-b"><p style="margin:0 0 10px">Detalle técnico: <span class="mono">${esc(String(e&&e.message||e).slice(0,200))}</span></p>
   <div class="tools"><button class="btn" id="rvExp">${ic('dl')}Exportar los datos actuales</button><button class="btn" id="rvHome">Ir al portafolio</button></div>
   ${isJefe()?'':'<p style="font-size:13px;color:var(--muted)">Pida a la jefatura que importe una copia válida.</p>'}</div></div>`;
  $('#rvExp').onclick=exportData; $('#rvHome').onclick=()=>{ ui.view='portafolio'; ui.sel=null; render(); };
}
function ph(crumb, title, sub, tools=''){ return `<div class="ph"><div><div class="crumb">${crumb}</div><h2>${title}</h2>${sub?`<div class="sub">${sub}</div>`:''}</div><div class="tools">${tools}</div></div>`; }
function toast(m){ let t=$('.toast'); if(!t){ t=document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t); } t.textContent=m; t.hidden=false; clearTimeout(t._h); t._h=setTimeout(()=>t.hidden=true,3600); }
function kpi(k,v,unit,d,col,extra=''){ return `<div class="card kpi" style="--kc:${col||'var(--il-blue)'}"><div class="k">${k}</div><div class="v">${v}<small>${unit||''}</small></div>${extra}<div class="d">${d}</div></div>`; }
const pIcon = (p,big) => `<span class="pc-ic" style="background:${p.color};color:${onCol(p.color)}${big?';width:56px;height:56px;font-size:15px':''}">${esc(ABBR[p.id]||initials(p.short))}</span>`;

/* ============================ MÉTRICAS POR PLATAFORMA ============================ */
const openRev = r => r.status!=='cerrada';
const lateRev = (r,t) => openRev(r) && r.due && C.D(r.due) < C.D(t);
function platStats(pid){
  const pl=plat(pid), t=today(), P=plansOf(pid), A=actsOf(pid), pf=C.portfolio(P,A,t), si=C.stageInfo(pl), qa=C.qaInfo(pl);
  const R=revArr().filter(r=>r.platform===pid), ro=R.filter(openRev), rl=R.filter(r=>lateRev(r,t));
  const pend=P.filter(p=>p.decision==='pendiente'), critPend=pend.filter(p=>p.sev==='crit'||p.sev==='high');
  const stObs=C.STAGES.filter(x=>['observacion','noconforme'].includes((pl.stages[x.k]||{}).val));
  const started = C.STAGES.some(x=>(pl.stages[x.k]||{}).st!=='pend');
  const delivered = (pl.stages.ent||{}).st==='hecho';
  const lateWin = pl.planned && pl.planned.end && C.D(pl.planned.end)<C.D(t) && !delivered;
  const why=[]; let c='g';
  const red = m => { why.push(m); c='r'; }, yel = m => { why.push(m); if(c==='g') c='y'; };
  if(pf.overdue.length) red(`${plural(pf.overdue.length,'plan vencido','planes vencidos')}`);
  if(pf.byState.rev) red(`${plural(pf.byState.rev,'plan revertido','planes revertidos')}`);
  if(rl.length) red(`${plural(rl.length,'observación vencida','observaciones vencidas')}`);
  if(R.some(r=>openRev(r)&&r.dict==='noconforme')) red('No conformidad abierta');
  if(lateWin) red(`Assessment fuera de la ventana (fin ${fd(pl.planned.end)})`);
  if(ro.length-rl.length>0) yel(`${plural(ro.length-rl.length,'observación abierta','observaciones abiertas')}`);
  if(stObs.length) yel(`Etapa con observación: ${stObs.map(x=>x.l).join(', ')}`);
  if(delivered && pend.length) yel(`${plural(pend.length,'decisión','decisiones')} del cliente pendiente${pend.length===1?'':'s'}`);
  if(pf.spi!=null && pf.spi<0.9) yel(`SPI ${nf(pf.spi,2)}`);
  if(pf.byState.aplic) yel(`${plural(pf.byState.aplic,'plan','planes')} por verificar en consola`);
  if(pf.inconsistent.length) yel(`${plural(pf.inconsistent.length,'plan','planes')} con datos por completar`);
  if(!started) { c='n'; why.unshift('Assessment por iniciar'); }
  const L = {g:'En control', y:'Requiere seguimiento', r:'Requiere acción', n:'Por iniciar'}[c];
  return { pl, P, A, pf, si, qa, R, ro, rl, pend, critPend, delivered, started, light:{c, l:L, why}, hours:C.sumH(A.filter(a=>a.date<=t)) };
}
const LIGHTC = {g:'var(--il-green)', y:'var(--il-yellow)', r:'var(--il-red)', n:'#9A9DB2'};

/* Puntos que requieren atención (planes, revisiones y etapas) */
function attention(pids){
  pids = pids || platsArr().map(p=>p.id); const t=today(), out=[];
  pids.forEach(pid=>{ const s=platStats(pid), pl=s.pl, hp=C.hoursByPlan(s.A.filter(a=>a.date<=t)); const m=new Map();
    const add=(p,tag,cls,why,rank)=>{ if(!m.has(p.key)) m.set(p.key,{kind:'plan',pid,p,tags:[],why:[],rank}); const x=m.get(p.key); x.tags.push({tag,cls}); x.why.push(why); x.rank=Math.min(x.rank,rank); };
    s.pf.overdue.forEach(p=>add(p,`Vencido ${C.daysLate(p,t)} d`,'tag-late',`Fin ${fd(p.planEnd)} · ${C.ST[p.state].l} · avance ${C.progress(p)} %`,0));
    s.P.filter(p=>C.inScope(p)&&p.state==='rev').forEach(p=>add(p,'Revertido','tag-late',(p.notes||'Cambio revertido').split('\n').pop(),0));
    s.pf.inconsistent.forEach(x=>C.inScope(x.p) ? add(x.p,'Datos','tag-info','Por completar: '+x.e.join(', '),1) : add(x.p,'Sin aprobación','tag-late',`Decisión «${C.DEC[x.p.decision].l}» con estado «${C.ST[x.p.state].l}»`,0));
    s.pf.overBudget.forEach(p=>add(p,'Horas','tag-warn',`${hf(hp[p.key]||0)} h de ${C.estHours(p)} h estimadas, avance ${C.progress(p)} %`,1));
    s.pf.stale.forEach(p=>add(p,'Sin actividad','tag-warn',`Más de ${C.STALE_DAYS} días sin actividades`,1));
    s.P.filter(p=>C.inScope(p)&&p.state==='aplic').forEach(p=>add(p,'Por aprobar','tag-warn',`Aplicado el ${fd(p.doneDate)}: falta la aprobación de ${plat(p.platform).admin}`,2));
    s.P.filter(p=>C.inScope(p)&&p.state==='porprog').forEach(p=>add(p,'Sin programar','tag-info','Aprobado y sin fechas',3));
    out.push(...m.values());
    s.rl.forEach(r=>out.push({kind:'review',pid,r,tags:[{tag:`Observación vencida`,cls:'tag-late'}],why:[`${r.obs} · compromiso ${fd(r.due)} · ${r.by}`],rank:0}));
    if(s.critPend.length && s.delivered) out.push({kind:'dec',pid,tags:[{tag:'Decisión del cliente',cls:'tag-warn'}],why:[`${plural(s.pend.length,'plan pendiente','planes pendientes')} de autorización (${s.critPend.length} de prioridad crítica o alta) desde la entrega del ${fd(pl.stages.ent.end)}`],rank:1});
  });
  return out.sort((a,b)=>a.rank-b.rank || (a.p&&b.p ? C.SEV[a.p.sev].o-C.SEV[b.p.sev].o : 0));
}
/* Cola de trabajo de revisión: qué debe hacer cada persona */
function reviewQueue(){
  const t=today(), Q=[];
  platsArr().forEach(pl=>{ const pid=pl.id, P=plansOf(pid);
    P.filter(p=>C.inScope(p)&&p.state==='aplic').forEach(p=>Q.push({type:'verif',pid,ref:p.key,who:pl.admin,t:'Aprobar el plan aplicado (verificar en consola)',d:`${p.code} · ${p.title}`,since:p.doneDate,prio:C.SEV[p.sev].o<=1?0:1}));
    C.STAGES.forEach((x,i)=>{ const v=pl.stages[x.k]||{};
      if(v.st==='hecho' && !v.val) Q.push({type:'stage',pid,ref:x.k,who:pl.csm,t:'Validar etapa del assessment',d:`${i+1}. ${x.l}`,since:v.end,prio:1});
      if(['observacion','noconforme'].includes(v.val)) Q.push({type:'stobs',pid,ref:x.k,who:x.who==='csm'?pl.csm:x.who==='admin'?pl.admin:pl.analyst,t:'Subsanar observación de etapa',d:`${i+1}. ${x.l} · ${v.note||''}`,since:v.valDate,prio:v.val==='noconforme'?0:1}); });
    const qa=pl.stages.qa||{}; if(qa.st==='curso'){ const q=C.qaInfo(pl); if(q.ok<q.total) Q.push({type:'qa',pid,ref:'qa',who:pl.csm,t:'Completar el control de calidad',d:`${q.ok} de ${q.total} criterios conformes`,since:qa.start,prio:1}); }
    revArr().filter(r=>r.platform===pid&&openRev(r)).forEach(r=>{ const late=lateRev(r,t);
      if(!r.response) Q.push({type:'resp',pid,ref:r.id,who:pl.analyst,t:'Responder observación de la CSM',d:r.obs,since:r.date,due:r.due,late,prio:late||r.dict==='noconforme'?0:1});
      else Q.push({type:'close',pid,ref:r.id,who:r.by||pl.csm,t:'Revisar respuesta y cerrar observación',d:r.obs,since:r.date,due:r.due,late,prio:late?0:2}); });
    if((pl.stages.ent||{}).st==='hecho'){ const pend=P.filter(p=>p.decision==='pendiente'); if(pend.length) Q.push({type:'dec',pid,ref:'dec',who:pl.admin,t:'Registrar la autorización del cliente',d:`${plural(pend.length,'plan pendiente','planes pendientes')} de autorización en el acta`,since:pl.stages.ent.end,prio:pend.some(p=>p.sev==='crit')?0:1}); }
    const np=P.filter(p=>C.inScope(p)&&p.state==='porprog'); if(np.length) Q.push({type:'sched',pid,ref:'sched',who:pl.analyst,t:'Programar planes aprobados',d:`${plural(np.length,'plan aprobado','planes aprobados')} sin fechas ni responsable confirmado`,since:null,prio:1});
  });
  Q.forEach(q=>{ q.mine = q.who===me(); });
  return Q.sort((a,b)=>(b.late?1:0)-(a.late?1:0) || a.prio-b.prio || ((a.since||'9')<(b.since||'9')?-1:(a.since||'9')>(b.since||'9')?1:0));
}

/* ---------- Etapas del assessment: reglas ---------- */
const stageDef = k => C.STAGES.find(x=>x.k===k);
const canEditStage = (pid,k) => { const w=stageDef(k).who; return w==='csm' ? isCSMof(pid) : w==='admin' ? isAdminOf(pid) : (isAnalystOf(pid)||isJefe()); };
const WHOL = {csm:'CSM', admin:'administrador', analista:'analista'};
function stageCheck(pl, k, to){
  const i=C.STAGES.findIndex(x=>x.k===k), v=pl.stages[k]||{}, P=plansOf(pl.id);
  if(to==='curso'){
    if(i>0){ const pv=pl.stages[C.STAGES[i-1].k]||{}; if(pv.st!=='hecho') return `Complete primero la etapa «${C.STAGES[i-1].l}».`; if(C.STAGES[i-1].who==='analista' && pv.val!=='conforme') return pv.val ? `La etapa «${C.STAGES[i-1].l}» tiene dictamen «${C.DICT[pv.val].l}» de la CSM: reábrala, corríjala y pida una nueva validación.` : `La etapa «${C.STAGES[i-1].l}» está pendiente de validación de la CSM.`;
      if(pv.val==='noconforme') return `La etapa «${C.STAGES[i-1].l}» tiene una no conformidad: subsánela antes de avanzar.`; }
    return '';
  }
  if(to==='hecho'){
    if(v.st!=='curso') return 'La etapa debe estar en curso.';
    if(k==='pm' && !P.length) return 'Registre los planes de mejora del assessment antes de completar esta etapa.';
    if(k==='qa'){ const q=C.qaInfo(pl); if(q.ok<q.total) return `El control de calidad tiene ${q.total-q.ok} criterio${q.total-q.ok>1?'s':''} sin dictamen conforme.`; }
    if(k==='ent' && (pl.stages.qa||{}).val!=='conforme') return 'El control de calidad debe estar validado como conforme antes de la entrega oficial.';
    if(k==='dec'){ const n=P.filter(p=>p.decision==='pendiente').length; if(n) return `Faltan ${plural(n,'decisión','decisiones')} del cliente por registrar.`; }
    if(k==='eje'){ const n=P.filter(p=>C.inScope(p)&&!C.isClosed(p)).length; if(n) return `${plural(n,'plan aprobado sigue','planes aprobados siguen')} abierto${n>1?'s':''}.`; }
    if(k==='cie'){ const n=P.filter(p=>C.inScope(p)&&p.state!=='verif').length; if(n) return `${plural(n,'plan aprobado no está','planes aprobados no están')} verificado${n>1?'s':''} en consola.`;
      const o=revArr().filter(r=>r.platform===pl.id&&openRev(r)).length; if(o) return `Hay ${plural(o,'observación abierta','observaciones abiertas')} de la CSM.`; }
    return '';
  }
  return '';
}

/* ============================ PORTAFOLIO ============================ */
function vPortafolio(){
  const t=today(), Ps=platsArr(), St=Ps.map(p=>platStats(p.id)), P=plansArr(), A=actsArr();
  const pf=C.portfolio(P,A,t), deliv=St.filter(s=>s.delivered).length, inprog=St.filter(s=>s.started&&!s.delivered).length;
  const R=revArr(), ro=R.filter(openRev), rl=R.filter(r=>lateRev(r,t));
  const q=reviewQueue().filter(x=>x.mine);
  const pids = isJefe() ? null : myPlats();
  const items = attention(pids && pids.length ? pids : null).slice(0,9);
  const spiCol = pf.spi==null?'var(--line-2)':pf.spi>=1?'var(--il-green)':pf.spi>=0.9?'var(--il-yellow)':'var(--il-red)';
  return ph('Seguimiento · Portafolio', `Hola, ${esc(me().split(' ')[0])}`, `Estado de los assessments y de los planes de mejora de ${CLIENT_S} al ${fdy(t)}.${!isJefe()&&myPlats().length?` Sus plataformas: <b>${esc(myPlats().map(pname).join(', '))}</b>.`:''}`,
    `${q.length?`<button class="btn pri" data-go="revisiones">${ic('shield')}Mis pendientes (${q.length})</button>`:''}<button class="btn" data-go="gerencia">${ic('exec')}Informe de jefatura</button>`) +
  `<div class="grid g4">
    ${kpi('Assessments entregados', deliv, ` de ${Ps.length}`, `${inprog} en curso · ${Ps.length-deliv-inprog} por iniciar`, 'var(--il-blue)', `<div class="stg" style="margin:8px 0 2px">${St.map(s=>`<i class="${s.delivered?'ok':s.started?'cur':''}" title="${esc(s.pl.short)}: ${esc(s.si.curL)}"></i>`).join('')}</div>`)}
    ${kpi('Planes de mejora', pf.total, '', `<b>${pf.scope}</b> aprobados · <b>${pf.byDec.pendiente}</b> pendientes de decisión · ${pf.byDec.diferido} diferidos · ${pf.byDec.rechazado} rechazados`, 'var(--il-violet)')}
    ${kpi('Avance ganado', pf.scope?nf(pf.ev,1):'—', pf.scope?' %':'', pf.scope?`Programado <b>${nf(pf.pv,1)} %</b>${pf.spi!=null?` · SPI <b>${nf(pf.spi,2)}</b>`:''} · ${pf.verified} verificados`:'Sin planes aprobados por el cliente todavía', spiCol, pf.scope?`<div class="bar"><div style="width:${pf.ev}%"></div><i style="left:${pf.pv}%"></i></div>`:'')}
    ${kpi('Observaciones CSM', ro.length, ' abiertas', `${rl.length?`<b style="color:var(--crit-ink)">${rl.length} vencidas</b> · `:''}${R.length} revisiones registradas`, rl.length?'var(--il-red)':'var(--il-green)')}
  </div>
  <div class="ph" style="margin:22px 0 10px"><div><h2 style="font-size:18px">Plataformas</h2><div class="sub">Ciclo de 9 etapas del assessment y plan de mejora de cada plataforma. Abra una tarjeta para ver el detalle.</div></div></div>
  <div class="pcards">${St.map(platCard).join('')}</div>
  <div class="grid g21 mt">
    <div class="card"><div class="card-h"><h3>Requiere atención</h3><span class="hint">${pids&&pids.length?'Sus plataformas':'Todas las plataformas'}</span></div><div class="card-b"><div class="att">${items.length?items.map(attRow).join(''):'<div class="empty">Sin alertas: los planes aprobados están dentro de su programación.</div>'}</div></div></div>
    <div class="card"><div class="card-h"><h3>Embudo del portafolio</h3><span class="hint">Del hallazgo a la verificación</span></div><div class="card-b"><div class="fun2">
      ${(()=>{ const L=[['Planes de los assessments',pf.total,'var(--ink)'],['Aprobados por el cliente',pf.scope,'var(--il-blue)'],['En ejecución',pf.byState.prog+pf.byState.ejec+pf.byState.rev,'#E0B800'],['Aplicados',pf.closed,'#7DBF4E'],['Verificados por la CSM',pf.verified,'var(--il-green)']]; const mx=Math.max(1,pf.total); return L.map(([l,v,c])=>`<div><span style="--fc:${c};--w:${Math.max(2,v/mx*100)}%">${l}</span><b>${v}</b></div>`).join(''); })()}
    </div><div class="legend" style="margin-top:12px">${Object.entries(C.DEC).map(([k])=>`<span>${decPill(k)} ${pf.byDec[k]}</span>`).join('')}</div></div></div></div>
  </div>`;
}
function platCard(s){
  const p=s.pl, pf=s.pf;
  return `<button class="pc" style="--pc:${p.color}" data-plat="${esc(p.id)}" aria-label="${esc(p.name)}: ${esc(s.light.l)}">
    <div class="pc-top">${pIcon(p)}<div style="min-width:0"><h3>${esc(p.name)}</h3><small>${esc(p.vendor)} · ${esc(p.kind)}</small></div><span class="tag" style="background:${LIGHTC[s.light.c]};color:${s.light.c==='y'?'#0A0A14':'#fff'}">${s.light.l}</span></div>
    <div class="pc-ppl"><div>Analista<b>${esc(p.analyst)}</b></div><div>Administrador<b>${esc(p.admin)}</b></div><div>CSM<b>${esc(p.csm)}</b></div></div>
    <div class="pc-body">
      <div><div class="pc-foot" style="margin-bottom:5px"><span><b style="color:var(--ink)">Etapa ${Math.min(s.si.done+1,9)} de 9</b> · ${esc(s.si.curL)}</span><span>${p.official?`Calificación ${nf(p.official.score)} %`:'Sin calificación aún'}</span></div>
        <div class="stg" aria-hidden="true">${C.STAGES.map(x=>{ const v=p.stages[x.k]||{}; return `<i class="${v.st==='hecho'&&v.val==='conforme'?'ok':['observacion','noconforme'].includes(v.val)?'obs':v.st!=='pend'?'cur':''}" title="${esc(x.l)}"></i>`; }).join('')}</div></div>
      <div class="pc-stat"><div><b>${pf.total}</b><span>Planes</span></div><div><b>${pf.scope}</b><span>Aprobados</span></div><div><b>${pf.scope?Math.round(pf.ev)+'%':'—'}</b><span>Avance</span></div><div><b style="color:${s.ro.length?'var(--warn-ink)':'inherit'}">${s.ro.length}</b><span>Observ.</span></div></div>
      <div class="pc-foot"><span>${esc(s.light.why.slice(0,2).join(' · ')||'Sin alertas')}</span>${ic('chev')}</div>
    </div></button>`;
}
function attRow(x){
  if(x.kind==='plan') return `<button class="att-i" data-open="${esc(x.p.key)}"><div class="att-t"><span class="tag" style="background:${plat(x.pid).color};color:${onCol(plat(x.pid).color)}">${esc(pname(x.pid))}</span>${x.tags.map(g=>`<span class="tag ${g.cls}">${g.tag}</span>`).join('')}</div><div><b>${esc(x.p.code)} · ${esc(x.p.title)}</b><span>${esc(x.why.join(' · '))}</span></div>${ic('chev')}</button>`;
  return `<button class="att-i" data-plat="${esc(x.pid)}" data-ptab="${x.kind==='review'?'revisiones':'planes'}"><div class="att-t"><span class="tag" style="background:${plat(x.pid).color};color:${onCol(plat(x.pid).color)}">${esc(pname(x.pid))}</span>${x.tags.map(g=>`<span class="tag ${g.cls}">${g.tag}</span>`).join('')}</div><div><b>${x.kind==='review'?'Observación de la CSM':'Autorización del cliente'}</b><span>${esc(x.why.join(' · '))}</span></div>${ic('chev')}</button>`;
}

/* ============================ PLATAFORMA (detalle) ============================ */
function vPlataforma(){
  if(!ui.pid || !plat(ui.pid)){ ui.pid = (myPlats()[0]) || (platsArr()[0]||{}).id; }
  const s=platStats(ui.pid), p=s.pl, pf=s.pf, t=today();
  const tabs=[['assessment','Assessment y calidad'],['planes',`Planes de mejora (${s.P.length})`],['revisiones',`Revisiones CSM (${s.R.length})`],['actividades','Actividades y horas']];
  if(!tabs.some(x=>x[0]===ui.ptab)) ui.ptab='assessment';
  const sel = `<select class="sel" id="pSel" aria-label="Plataforma" style="width:auto">${platsArr().map(x=>opt(x.id,ui.pid,x.name)).join('')}</select>`;
  let body = ui.ptab==='assessment' ? tabAssessment(s) : ui.ptab==='planes' ? tabPlanes(s) : ui.ptab==='revisiones' ? tabRevisiones(s) : tabActs(s);
  return ph('Seguimiento · Plataformas', esc(p.name), `Assessment y plan de mejora de ${esc(p.short)} en ${CLIENT_S}.`, sel) +
  `<div class="phead"><div class="card" style="overflow:hidden"><div class="ph-id" style="--pc:${p.color}">${pIcon(p,true)}<div style="min-width:0"><h3>${esc(p.name)}</h3><small>${esc(p.vendor)} · ${esc(p.kind)}${p.official?` · entregado el ${fdy(p.official.date)}`:''}</small></div>
      <span class="tag" style="margin-left:auto;background:${LIGHTC[s.light.c]};color:${s.light.c==='y'?'#0A0A14':'#fff'}">${s.light.l}</span></div>
      <div class="ph-kv"><div>Analista del assessment<b>${esc(p.analyst)}</b></div><div>Administrador (aprueba)<b>${esc(p.admin)}</b></div><div>CSM (seguimiento)<b>${esc(p.csm)}</b></div><div>Ventana del assessment<b>${p.planned&&p.planned.start?`${fd(p.planned.start)} – ${fd(p.planned.end)}`:(p.official?'Entregado':'Sin programar')}</b></div></div></div>
    <div class="card"><div class="card-b" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
      <div><div class="k" style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.05em">Etapa actual</div><div style="font:700 18px var(--f-disp)">${esc(s.si.curL)}</div><div style="font-size:12px;color:var(--muted)">${s.si.done} de 9 etapas completas y validadas</div></div>
      <div><div class="k" style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.05em">Calificación del assessment</div><div style="font:700 18px var(--f-disp)">${p.official?nf(p.official.score)+' %':'N/D'}</div><div style="font-size:12px;color:var(--muted)">${p.official?'Cumplimiento de la línea base':'Se registra al entregar'}</div></div>
      <div><div class="k" style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.05em">Planes aprobados</div><div style="font:700 18px var(--f-disp)">${pf.scope} <small style="font-size:13px;color:var(--muted)">de ${pf.total}</small></div><div style="font-size:12px;color:var(--muted)">${pf.byDec.pendiente} pendientes de decisión</div></div>
      <div><div class="k" style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.05em">Avance ganado</div><div style="font:700 18px var(--f-disp)">${pf.scope?nf(pf.ev,1)+' %':'—'}</div><div style="font-size:12px;color:var(--muted)">${pf.scope?`programado ${nf(pf.pv,1)} %${pf.spi!=null?' · SPI '+nf(pf.spi,2):''}`:'Sin alcance aprobado'}</div></div>
    </div>${s.light.why.length?`<div style="padding:0 18px 14px;font-size:12px;color:var(--ink-2)">${s.light.why.map(esc).join(' · ')}</div>`:''}</div></div>
  <div class="ptabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" aria-selected="${k===ui.ptab}" class="${k===ui.ptab?'on':''}" data-ptab="${k}">${l}</button>`).join('')}</div>${body}`;
}
function tabAssessment(s){
  const p=s.pl, pid=p.id, t=today();
  const rows = C.STAGES.map((x,i)=>{ const v=p.stages[x.k]||{st:'pend'}; const canE=canEditStage(pid,x.k), isC=isCSMof(pid);
    const n = v.st==='hecho'&&v.val==='conforme'?'ok':v.val==='noconforme'?'nc':v.val==='observacion'?'obs':v.st==='curso'?'cur':'';
    const acts=[];
    if(canE && v.st==='pend') acts.push(`<button class="btn sm" data-stage="${x.k}" data-to="curso">Iniciar</button>`);
    if(canE && v.st==='curso') acts.push(`<button class="btn sm pri" data-stage="${x.k}" data-to="hecho">${ic('check')}Completar</button>`);
    if(isC && v.st==='hecho' && x.who==='analista') acts.push(`<button class="btn sm${!v.val?' pri':''}" data-sval="${x.k}">${ic('shield')}${v.val?'Nuevo dictamen':'Validar'}</button>`);
    if(canE && v.st==='hecho') acts.push(`<button class="btn sm ghost" data-stage="${x.k}" data-to="curso" title="Reabrir la etapa">Reabrir</button>`);
    return `<div class="tl"><span class="tl-n ${n}">${n==='ok'?ic('check'):i+1}</span><div style="min-width:0"><b>${x.l}</b> <span style="font-size:12px;color:var(--muted)">· responsable: ${WHOL[x.who]}</span><p>${x.d}</p>
      <div class="meta">${C.STAGE_ST[v.st].l}${v.start?` · inicio ${fd(v.start)}`:''}${v.end?` · fin ${fd(v.end)}`:''} ${v.st==='hecho'?(x.who==='analista'||v.val!=='conforme'?dictPill(v.val):''):''}${v.valBy&&v.st==='hecho'?` <span style="color:var(--muted)">por ${esc(v.valBy)}${v.valDate?' el '+fd(v.valDate):''}</span>`:''}</div>
      ${v.note?`<p style="color:var(--ink-2)">${esc(v.note)}</p>`:''}</div><div class="tl-a">${acts.join('')}</div></div>`; }).join('');
  const qa=p.qa||{}, qst=(p.stages.qa||{}).st, qEdit=isCSMof(pid) && qst==='curso';
  const qaRows = C.QA_ITEMS.map(([k,l])=>{ const v=qa[k]||{}; return `<div class="qrow"><div><b>${l}</b>${v.st?`<span style="display:block">${dictPill(v.st)} ${esc(v.by||'')}${v.date?' · '+fd(v.date):''}${v.note?' · '+esc(v.note):''}</span>`:'<span style="display:block">Sin dictamen</span>'}</div>
    <div class="seg2" role="group" aria-label="Dictamen: ${esc(l)}">${[['conforme','c','Conforme'],['observacion','o','Observación'],['noconforme','n','No conforme']].map(([d,c,lb])=>`<button class="${v.st===d?'on '+c:''}" data-qa="${k}" data-d="${d}" ${qEdit?'':'disabled'} aria-pressed="${v.st===d}">${lb}</button>`).join('')}</div></div>`; }).join('');
  const ed = canWorkOn(pid);
  return `<div class="grid g21">
    <div class="card"><div class="card-h"><h3>Ciclo de vida del assessment</h3><span class="hint">El analista completa sus etapas, la CSM las valida y el administrador lleva la autorización y el cierre con el cliente</span></div><div class="card-b"><div class="timeline">${rows}</div></div></div>
    <div class="grid" style="gap:16px;align-content:start">
      <div class="card"><div class="card-h"><h3>Control de calidad CSM</h3><span class="hint">${s.qa.ok} de ${s.qa.total} conformes</span></div><div class="card-b">
        ${qst!=='curso'?`<div class="${qst==='hecho'?'okbox':'warn'}" style="margin-bottom:8px">${qst==='hecho'?'Control de calidad cerrado.':'Se habilita cuando la etapa «Control de calidad CSM» está en curso.'}</div>`:''}${qaRows}</div></div>
      ${p.official?`<div class="card"><div class="card-h"><h3>Resultado del assessment</h3><span class="hint">${nf(p.official.score)} % global</span></div><div class="card-b"><div class="hb">${p.official.areas.map(([a,v])=>`<div class="hb-r"><div class="n">${esc(a)}</div><div class="hb-t"><div style="width:${+v||0}%;background:${v>=80?'var(--il-green)':v>=60?'#E0B800':'var(--il-red)'}"></div></div><div class="v">${nf(v)} %</div></div>`).join('')}</div><p style="font-size:12px;color:var(--muted);margin:10px 0 0">Fuente: ${esc(p.official.file)}.</p></div></div>`:''}
      <div class="card"><div class="card-h"><h3>Programación del assessment</h3></div><div class="card-b"><form id="plF" class="kv" novalidate>
        <div class="fld"><label for="plS">Inicio planeado</label><input class="in" type="date" id="plS" value="${esc(p.planned&&p.planned.start||'')}" ${ed?'':'disabled'}></div>
        <div class="fld"><label for="plE">Entrega planeada</label><input class="in" type="date" id="plE" value="${esc(p.planned&&p.planned.end||'')}" ${ed?'':'disabled'}></div>
        <div class="fld" style="grid-column:1/-1"><label for="plN">Notas de alcance y accesos</label><textarea class="in" id="plN" ${ed?'':'disabled'} placeholder="Alcance, accesos de solo lectura a la consola, contactos del cliente">${esc(p.notes||'')}</textarea></div>
        ${ed?`<div style="grid-column:1/-1"><button class="btn pri" type="submit">${ic('check')}Guardar</button> <span class="err" id="plErr" role="alert"></span></div>`:''}</form></div></div>
    </div></div>`;
}
function planTable(L, opts={}){
  const t=today(), hp=C.hoursByPlan(actsArr());
  return `<div class="card"><div class="tw"><table class="tbl lst"><thead><tr>${opts.plat?'<th>Plataforma</th>':''}<th>Código</th><th>Plan de mejora</th><th>Prioridad</th><th>Decisión</th><th>Estado</th><th>Avance</th><th>Responsable</th><th>Ventana</th><th class="r">Horas</th></tr></thead><tbody>
  ${L.length?L.map(p=>{ const h=hp[p.key]||0, est=C.estHours(p), late=C.isOverdue(p,t), inc=(C.inScope(p)||p.state!=='porprog')?C.validatePlan(p):[], pl=plat(p.platform)||{};
    return `<tr class="clk" data-open="${esc(p.key)}" tabindex="0">${opts.plat?`<td data-l="Plataforma"><span class="tag" style="background:${pl.color};color:${onCol(pl.color||'#000000')}">${esc(pl.short)}</span></td>`:''}<td data-l="Código"><span class="code">${esc(p.code)}</span></td>
    <td class="w ttl" data-l="Plan"><b>${esc(p.title)}</b><span>${esc(p.area||'')}${inc.length?` · <span style="color:var(--serious-ink);font-weight:700">${plural(inc.length,'dato')} por completar</span>`:''}</span></td>
    <td data-l="Prioridad">${priPill(p.sev)}</td><td data-l="Decisión">${decPill(p.decision)}</td><td data-l="Estado">${stPill(p.state)}</td>
    <td data-l="Avance">${C.inScope(p)?pbar(C.progress(p), p.state==='verif'?'var(--il-green)':undefined):'<span style="color:var(--muted)">No aplica</span>'}</td>
    <td data-l="Responsable">${esc(p.owner||'—')}</td>
    <td data-l="Ventana" style="white-space:nowrap">${p.planStart?`${fd(p.planStart)} – ${fd(p.planEnd)}`:'—'}${late?` <span class="tag tag-late">Vencido</span>`:''}</td>
    <td class="r num" data-l="Horas" style="white-space:nowrap">${C.inScope(p)?`<b style="color:${C.overBudgetP(p,h)?'var(--crit-ink)':'inherit'}">${hf(h)}</b> / ${est}`:'—'}</td></tr>`; }).join(''):`<tr><td colspan="${opts.plat?10:9}"><div class="empty">${opts.empty||'Ningún plan coincide con los filtros.'}</div></td></tr>`}
  </tbody></table></div></div>`;
}
function tabPlanes(s){
  const p=s.pl, pid=p.id, delivered=s.delivered;
  const tools = `${canWorkOn(pid)?`<button class="btn" data-act="newplan">${ic('plus')}Registrar plan de mejora</button>`:''}${isAdminOf(pid)?`<button class="btn pri" data-act="decide" ${s.P.length?'':'disabled'}>${ic('gavel')}Registrar decisiones del cliente</button>`:''}`;
  const sevs=Object.keys(C.SEV).map(k=>[k,s.P.filter(x=>x.sev===k).length]);
  return `<div class="filters card" style="justify-content:space-between"><div class="legend" style="margin:0">${sevs.map(([k,n])=>`<span>${priPill(k)} ${n}</span>`).join('')}<span>·</span>${Object.keys(C.DEC).map(k=>`<span>${decPill(k)} ${s.pf.byDec[k]}</span>`).join('')}</div><div class="tools">${tools}</div></div>
  ${!delivered&&s.P.length===0?`<div class="warn" style="margin-bottom:12px">El assessment de ${esc(p.short)} aún no tiene planes de mejora. ${esc(p.analyst)} los registra en la etapa «Planes de mejora» con riesgo, recomendación y plan de acción; la CSM los revisa en el control de calidad.</div>`:''}
  ${delivered&&s.pend.length?`<div class="warn" style="margin-bottom:12px">${plural(s.pend.length,'plan espera','planes esperan')} la autorización del cliente. Las registra ${esc(p.admin)}, administrador de la plataforma, tras reunirse con el cliente. Solo los planes aprobados se programan y ejecutan.</div>`:''}
  ${planTable(s.P,{empty:'Sin planes registrados para esta plataforma.'})}`;
}
function revCard(r){
  const t=today(), pl=plat(r.platform)||{}, late=lateRev(r,t);
  const refL = r.scope==='plan' ? (S.plans[r.ref]?`${S.plans[r.ref].code} · ${S.plans[r.ref].title}`:r.ref) : r.scope==='etapa' ? `Etapa: ${(stageDef(r.ref)||{l:r.ref}).l}` : 'Seguimiento general';
  const canResp = openRev(r) && (isAnalystOf(r.platform) || isJefe());
  const canClose = openRev(r) && isCSMof(r.platform) && !!r.response && r.respBy!==me();
  return `<div class="act" style="grid-template-columns:minmax(0,1fr) auto;--tc:${r.dict==='conforme'?'var(--il-green)':r.dict==='noconforme'?'var(--il-red)':'#E0B800'}"><div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px"><span class="mono" style="font-size:11px;color:var(--muted)">${esc(r.id)}</span>${dictPill(r.dict)}<span class="tag ${openRev(r)?(late?'tag-late':'tag-warn'):'tag-info'}">${openRev(r)?(late?'Vencida':'Abierta'):'Cerrada'}</span><span class="tag" style="background:${pl.color};color:${onCol(pl.color||'#000000')}">${esc(pl.short||r.platform)}</span></div>
    <b>${esc(refL)}</b><p style="margin:4px 0 0;color:var(--ink-2)">${esc(r.obs)}</p>
    <p>${esc(r.by)} · ${fd(r.date)}${r.due?` · compromiso <b style="color:${late?'var(--crit-ink)':'inherit'}">${fd(r.due)}</b>`:''}</p>
    ${r.response?`<p style="margin-top:6px;padding:8px 10px;border-radius:8px;background:var(--surface-2);color:var(--ink-2)"><b style="color:var(--ink)">Respuesta${r.respBy?' de '+esc(r.respBy):''}${r.respDate?' · '+fd(r.respDate):''}:</b> ${esc(r.response)}</p>`:''}
    ${r.closedBy?`<p>Cerrada por ${esc(r.closedBy)} el ${fd(r.closedDate)}${r.closeNote?' · '+esc(r.closeNote):''}</p>`:''}</div>
    <div class="tl-a" style="flex-direction:column;align-items:flex-end">${canResp&&!r.response?`<button class="btn sm pri" data-rresp="${esc(r.id)}">Responder</button>`:canResp?`<button class="btn sm" data-rresp="${esc(r.id)}">Actualizar respuesta</button>`:''}${canClose?`<button class="btn sm" data-rclose="${esc(r.id)}">${ic('check')}Cerrar</button>`:''}${r.scope==='plan'&&S.plans[r.ref]?`<button class="btn sm ghost" data-open="${esc(r.ref)}">Ver plan</button>`:''}</div></div>`;
}
function tabRevisiones(s){
  const pid=s.pl.id;
  return `<div class="filters card" style="justify-content:space-between"><span style="font-size:13px;color:var(--ink-2)">Dictámenes de ${esc(s.pl.csm)} sobre el assessment y los planes. Cada observación lleva fecha de compromiso; el analista responde y la CSM la cierra.</span>${isCSMof(pid)?`<button class="btn pri" data-act="newrev" data-pid="${esc(pid)}">${ic('plus')}Nueva revisión</button>`:''}</div>
  <div class="card"><div class="card-b">${s.R.length?s.R.map(revCard).join(''):'<div class="empty">Sin revisiones registradas para esta plataforma.</div>'}</div></div>`;
}
function tabActs(s){
  const A=s.A, byP=C.groupSum(A,a=>a.by), byT=C.groupSum(A,a=>a.type), tot=C.sumH(A);
  return `<div class="grid g3"><div class="card"><div class="card-h"><h3>Horas por persona</h3><span class="hint">${hf(tot)} h</span></div><div class="card-b"><div class="hb">${Object.entries(byP).sort((a,b)=>b[1]-a[1]).map(([n,v])=>`<div class="hb-r"><div class="n">${esc(n)}</div><div class="hb-t"><div style="width:${pctOf(v,tot)}%"></div></div><div class="v">${hf(v)} h</div></div>`).join('')||'<div class="empty">Sin horas registradas</div>'}</div></div></div>
    <div class="card"><div class="card-h"><h3>Por tipo de tarea</h3></div><div class="card-b"><div class="hb">${Object.entries(byT).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="hb-r"><div class="n">${esc(C.ACT_TYPES[k].l)}</div><div class="hb-t"><div style="width:${pctOf(v,tot)}%;background:${TCOL[k]}"></div></div><div class="v">${hf(v)} h</div></div>`).join('')||'<div class="empty">Sin horas registradas</div>'}</div></div></div>
    <div class="card"><div class="card-h"><h3>Registrar</h3></div><div class="card-b"><p style="font-size:13px;color:var(--ink-2);margin:0 0 10px">Las horas del assessment (levantamiento, análisis, documentación) y de la ejecución de cada plan se registran a diario.</p>${canWorkOn(s.pl.id)||role()==='analista'||role()==='csm'?`<button class="btn pri" data-act="newact" data-pid="${esc(s.pl.id)}">${ic('plus')}Registrar actividad</button>`:''}</div></div></div>
  <div class="card mt"><div class="card-h"><h3>Actividades</h3><span class="hint">${A.length} registros</span></div><div class="card-b">${A.length?A.slice(0,80).map(actRow).join(''):'<div class="empty">Sin actividades registradas.</div>'}${A.length>80?`<p style="font-size:12px;color:var(--muted)">Se muestran las 80 más recientes. Use la Bitácora diaria para ver por día.</p>`:''}</div></div>`;
}

/* ============================ PLANES (todas las plataformas) ============================ */
function filtered(){
  const f=ui.f, t=today(), q=f.q.trim().toLowerCase(), hp=C.hoursByPlan(actsArr());
  return plansArr().filter(p=>{ const pl=plat(p.platform)||{};
    if(f.plat!=='all' && p.platform!==f.plat) return false;
    if(f.csm!=='all' && pl.csm!==f.csm) return false;
    if(f.dec!=='all' && p.decision!==f.dec) return false;
    if(f.state!=='all' && p.state!==f.state) return false;
    if(f.sev!=='all' && p.sev!==f.sev) return false;
    if(f.owner!=='all' && (p.owner||'')!==f.owner) return false;
    if(f.flag==='late' && !C.isOverdue(p,t)) return false;
    if(f.flag==='verify' && p.state!=='aplic') return false;
    if(f.flag==='hours' && !(C.inScope(p) && C.overBudgetP(p, hp[p.key]||0))) return false;
    if(f.flag==='data' && !C.validatePlan(p).length) return false;
    if(f.flag==='obs' && !revArr().some(r=>r.scope==='plan'&&r.ref===p.key&&openRev(r))) return false;
    if(f.flag==='hirisk' && !(p.sev==='crit'||p.sev==='high')) return false;
    if(q && !(p.code+' '+p.title+' '+(p.owner||'')+' '+(p.chg||'')+' '+(p.area||'')+' '+(pl.name||'')).toLowerCase().includes(q)) return false;
    return true; });
}
function filterBar(){
  const f=ui.f;
  return `<div class="card filters" role="search">
    <input class="in" id="fq" type="search" placeholder="Buscar código, plan, responsable o cambio" value="${esc(f.q)}" aria-label="Buscar">
    <select class="sel" data-f="plat" aria-label="Plataforma">${opt('all',f.plat,'Toda plataforma')}${platsArr().map(p=>opt(p.id,f.plat,p.short)).join('')}</select>
    <select class="sel" data-f="csm" aria-label="CSM">${opt('all',f.csm,'Toda CSM')}${csms().map(n=>opt(n,f.csm,n)).join('')}</select>
    <select class="sel" data-f="owner" aria-label="Responsable">${opt('all',f.owner,'Todo responsable')}${analysts().map(n=>opt(n,f.owner,n)).join('')}</select>
    <select class="sel" data-f="dec" aria-label="Decisión del cliente">${opt('all',f.dec,'Toda decisión')}${Object.entries(C.DEC).map(([k,d])=>opt(k,f.dec,d.l)).join('')}</select>
    <select class="sel" data-f="state" aria-label="Estado">${opt('all',f.state,'Todo estado')}${C.ST_ORDER.map(k=>opt(k,f.state,C.ST[k].l)).join('')}</select>
    <select class="sel" data-f="sev" aria-label="Prioridad">${opt('all',f.sev,'Toda prioridad')}${Object.entries(C.SEV).map(([k,s])=>opt(k,f.sev,s.l)).join('')}</select>
    <select class="sel" data-f="flag" aria-label="Alertas">${opt('all',f.flag,'Sin filtro de alerta')}${opt('hirisk',f.flag,'Prioridad crítica o alta')}${opt('late',f.flag,'Vencidos')}${opt('verify',f.flag,'Por verificar')}${opt('obs',f.flag,'Con observación abierta')}${opt('hours',f.flag,'Horas superadas')}${opt('data',f.flag,'Datos por completar')}</select>
    <button class="btn sm ghost" data-act="clearf">Restablecer filtros</button>
  </div>`;
}
function vPlanes(){
  const L=filtered();
  return ph('Seguimiento · Planes de mejora','Planes de mejora',`Los ${plansArr().length} planes de las ${platsArr().length} plataformas con su decisión, estado, avance por pasos y horas. Abra un plan para ver el hallazgo, el plan de acción y su historial.`,
    `<button class="btn" data-act="exportcsv">${ic('dl')}Exportar CSV</button>`) + filterBar() + planTable(L,{plat:true}) +
  `<div class="legend" style="margin-top:10px">${L.length} de ${plansArr().length} planes · Horas = registradas / estimadas</div>`;
}

/* ============================ REVISIONES CSM ============================ */
const QICON = {verif:'shield',stage:'check',stobs:'alert',qa:'list',resp:'edit',close:'check',dec:'gavel',sched:'gantt'};
function vRevisiones(){
  const t=today(), Q=reviewQueue(), scope=ui.rq;
  const L = scope==='mine' ? Q.filter(q=>q.mine) : scope==='team' ? Q : Q.filter(q=>q.pid===scope);
  const R=revArr(), ro=R.filter(openRev), rl=R.filter(r=>lateRev(r,t));
  const byCSM = csms().map(n=>{ const ps=platsArr().filter(p=>p.csm===n).map(p=>p.id); const my=R.filter(r=>r.by===n); return {n, ps, rev:my.length, open:R.filter(r=>ps.includes(r.platform)&&openRev(r)).length, late:R.filter(r=>ps.includes(r.platform)&&lateRev(r,t)).length, q:Q.filter(q=>q.who===n).length, last:my.map(r=>r.date).sort().pop()}; });
  return ph('Seguimiento · Revisiones y aprobaciones','Revisiones y aprobaciones','Qué debe hacer cada persona: el administrador autoriza con el cliente y aprueba los planes aplicados; la CSM valida etapas, control de calidad y observaciones; el analista subsana y responde.',
    `<select class="sel" id="rqSel" style="width:auto" aria-label="Alcance">${opt('mine',scope,'Mis pendientes')}${opt('team',scope,'Todo el equipo')}${platsArr().map(p=>opt(p.id,scope,p.short)).join('')}</select>${role()==='csm'||isJefe()?`<button class="btn pri" data-act="newrev">${ic('plus')}Nueva revisión</button>`:''}`) +
  `<div class="grid g4">
    ${kpi('Pendientes', L.length, '', scope==='mine'?'A su cargo':'En el alcance seleccionado', 'var(--il-blue)')}
    ${kpi('Por aprobar', Q.filter(q=>q.type==='verif').length, '', 'Planes aplicados que el administrador debe verificar y aprobar', 'var(--il-green)')}
    ${kpi('Observaciones abiertas', ro.length, '', rl.length?`<b style="color:var(--crit-ink)">${rl.length} con compromiso vencido</b>`:'Ninguna vencida', rl.length?'var(--il-red)':'var(--il-yellow)')}
    ${kpi('Revisiones registradas', R.length, '', `${R.filter(r=>r.dict==='conforme').length} conformes · ${R.filter(r=>r.dict==='observacion').length} observaciones · ${R.filter(r=>r.dict==='noconforme').length} no conformes`, 'var(--il-violet)')}
  </div>
  <div class="grid g21 mt">
    <div class="card"><div class="card-h"><h3>Cola de trabajo</h3><span class="hint">Primero lo vencido y lo crítico</span></div><div class="card-b"><div class="att">
      ${L.length?L.map(q=>{ const pl=plat(q.pid); return `<button class="att-i" ${q.type==='verif'?`data-open="${esc(q.ref)}"`:`data-plat="${esc(q.pid)}" data-ptab="${['resp','close'].includes(q.type)?'revisiones':['dec','sched'].includes(q.type)?'planes':'assessment'}"`}>
        <div class="att-t"><span class="tag" style="background:${pl.color};color:${onCol(pl.color)}">${esc(pl.short)}</span>${q.late?'<span class="tag tag-late">Vencido</span>':''}</div>
        <div><b>${ic(QICON[q.type])} ${esc(q.t)}</b><span>${esc(q.d)} · ${esc(q.who)}${q.since?' · desde '+fd(q.since):''}${q.due?' · compromiso '+fd(q.due):''}</span></div>${ic('chev')}</button>`; }).join(''):`<div class="empty">${scope==='mine'?'No tiene pendientes de revisión.':'Sin pendientes en este alcance.'}</div>`}
    </div></div></div>
    <div class="card"><div class="card-h"><h3>Supervisión por CSM</h3><span class="hint">Carga y oportunidad de la revisión</span></div><div class="card-b">
      ${byCSM.map(x=>`<div class="act" style="grid-template-columns:auto minmax(0,1fr) auto"><span class="av" style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent-ink);font:700 12px var(--f-disp)">${initials(x.n)}</span><div><b>${esc(x.n)}</b><p>${esc(x.ps.map(pname).join(', ')||'Sin plataformas')} · ${x.rev} revisiones · última ${x.last?fd(x.last):'—'}</p></div><div style="text-align:right;font-size:12px"><b style="font:700 18px var(--f-disp)">${x.q}</b><div style="color:${x.late?'var(--crit-ink)':'var(--muted)'}">${x.open} abiertas${x.late?` · ${x.late} vencidas`:''}</div></div></div>`).join('')}
    </div></div>
  </div>
  <div class="card mt"><div class="card-h"><h3>Registro de revisiones</h3><span class="hint">${R.length} dictámenes</span></div><div class="card-b">${R.length?R.slice(0,60).map(revCard).join(''):'<div class="empty">Aún no hay revisiones registradas. La CSM registra un dictamen con «Nueva revisión» o al validar una etapa.</div>'}</div></div>`;
}

/* ============================ DETALLE DEL PLAN ============================ */
function openPlan(key, tab='resumen', keep){
  const p=S.plans[key]; if(!p) return; ui.sel=key; ui.tab=tab;
  let bg=$('.drawer-bg'); if(!bg){ ui.opener=document.activeElement; bg=document.createElement('div'); bg.className='drawer-bg'; document.body.appendChild(bg);
    bg.addEventListener('click',e=>{ if(e.target===bg) closePlan(); }); }
  const t=today(), A=actsArr().filter(a=>a.plan===key), h=C.sumH(A), est=C.estHours(p), pr=C.progress(p), inc=(C.inScope(p)||p.state!=='porprog')?C.validatePlan(p):[];
  const pl=plat(p.platform)||{}, ed=canExec(p.platform), RV=revArr().filter(r=>r.scope==='plan'&&r.ref===key);
  const tabs=[['resumen','Seguimiento'],['detalle','Hallazgo y plan'],['pasos',`Pasos (${(p.steps||[]).filter(s=>s.done).length}/${(p.steps||[]).length})`],['revisiones',`Revisiones (${RV.length})`],['actividades',`Horas (${hf(h)})`],['historial','Historial']];
  let body='';
  if(tab==='resumen'){
    const nx=C.nextOf(p).filter(k=>k!=='verif' || (isAdminOf(p.platform) && p.appliedBy!==me()));
    body = `${inc.length?`<div class="warn">${ic('alert')} Datos por completar: ${inc.map(esc).join(' · ')}</div>`:''}
    ${!C.inScope(p)?`<div class="warn" style="margin-top:8px">Decisión del cliente: «${C.DEC[p.decision].l}»${p.decDate?` (${fd(p.decDate)})`:''}. Solo los planes aprobados se programan y ejecutan.</div>`:''}
    ${p.state==='aplic'?`<div class="warn" style="margin-top:8px">Aplicado por ${esc(p.owner||'el analista')} el ${fd(p.doneDate)}. ${isAdminOf(p.platform)?'Verifique en la consola, registre la evidencia y apruébelo.':`Falta la aprobación de ${esc(pl.admin)} (verificación en consola).`}</div>`:''}
    <div class="grid g3" style="margin-top:12px">
      <div class="box"><h4>Avance</h4>${pbar(pr, p.state==='verif'?'var(--il-green)':undefined)}<div style="font-size:12px;color:var(--muted);margin-top:6px">Según pasos completados</div></div>
      <div class="box"><h4>Horas</h4><div style="font:700 20px var(--f-disp)">${hf(h)} <small style="font-size:13px;color:var(--muted)">de ${est} h</small></div><div style="font-size:12px;color:var(--muted)">${h>=4&&pr&&p.state!=='rev'?`Eficiencia ${nf(est*pr/100/h,2)}`:p.state==='rev'?'Horas de reproceso':'Eficiencia sin dato aún'}</div></div>
      <div class="box"><h4>Programación</h4><div style="font-weight:700">${p.planStart?`${fd(p.planStart)} – ${fd(p.planEnd)}`:'Sin fechas'}</div><div style="font-size:12px;color:${C.isOverdue(p,t)?'var(--crit-ink)':'var(--muted)'}">${C.isOverdue(p,t)?`Vencido hace ${C.daysLate(p,t)} días hábiles`:p.verifDate?`Verificado el ${fd(p.verifDate)} por ${esc(p.verifBy||pl.csm)}`:p.doneDate?`Aplicado el ${fd(p.doneDate)}`:esc(C.light(p,t).l)}</div></div>
    </div>
    ${p.notes?`<div class="box" style="margin-top:12px"><h4>Notas</h4><div style="font-size:13px;white-space:pre-line">${esc(p.notes)}</div></div>`:''}
    ${(ed && nx.length) ? `<h4 style="margin:18px 0 8px;font-size:13px">Cambiar estado</h4><div class="trans">${nx.map(k=>`<button class="btn sm${k==='verif'?' pri':''}" data-move="${k}">${ic(k==='verif'?'shield':'chev')}${k==='verif'?'Aprobar (verificado en consola)':C.ST[k].l}</button>`).join('')}</div>${p.state==='aplic'&&(!isAdminOf(p.platform)||p.appliedBy===me())?`<p style="font-size:12px;color:var(--muted)">La aprobación final la registra ${p.appliedBy===me()&&isAdminOf(p.platform)?'una persona distinta de quien aplicó el cambio (la jefatura)':esc(pl.admin)} (separación de funciones).</p>`:''}`:''}
    <div class="box" style="margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between"><div><h4 style="margin:0">Autorización del cliente</h4><div style="font-size:13px">${decPill(p.decision)} ${p.decDate?fd(p.decDate):''}${p.decRef?` · ${esc(p.decRef)}`:''}${!isAdminOf(p.platform)?` · la registra ${esc(pl.admin)}`:''}</div></div><div class="tools">${isAdminOf(p.platform)?`<button class="btn sm pri" data-act="dec1">${ic('gavel')}Registrar autorización</button>`:''}${isCSMof(p.platform)?`<button class="btn sm" data-act="newrev" data-pid="${esc(p.platform)}" data-ref="${esc(key)}">${ic('shield')}Registrar revisión</button>`:''}</div></div>
    <form id="pf" class="kv" style="margin-top:16px" novalidate>
      <div class="fld"><label for="pOwner">Responsable</label><select class="sel" id="pOwner" ${ed?'':'disabled'}>${opt('',p.owner||'','Sin asignar')}${analysts().map(n=>opt(n,p.owner||'',n)).join('')}</select></div>
      <div class="fld"><label for="pChg">Control de cambios del cliente</label><input class="in mono" id="pChg" value="${esc(p.chg||'')}" placeholder="CHG-AAAA-0000" ${ed?'':'disabled'}></div>
      <div class="fld"><label for="pS">Inicio programado</label><input class="in" type="date" id="pS" value="${esc(p.planStart||'')}" ${ed?'':'disabled'}></div>
      <div class="fld"><label for="pE">Fin programado</label><input class="in" type="date" id="pE" value="${esc(p.planEnd||'')}" ${ed?'':'disabled'}></div>
      <div class="fld"><label for="pEst">Horas estimadas</label><input class="in num" type="number" min="1" max="999" step="1" id="pEst" value="${est}" ${ed?'':'disabled'}><small>Por defecto según esfuerzo «${esc(p.effort||'Medio')}»</small></div>
      <div class="fld"><label for="pDone">Fecha de aplicación</label><input class="in" type="date" id="pDone" value="${esc(p.doneDate||'')}" max="${today()}" ${ed&&['aplic','verif'].includes(p.state)?'':'disabled'}><small>${['aplic','verif'].includes(p.state)?(p.verifDate?`Verificado el ${fd(p.verifDate)}`:'Por verificar'):'Se registra al pasar a «Aplicado»'}</small></div>
      <div class="fld" style="grid-column:1/-1"><label for="pEv">Evidencia de verificación en consola</label><textarea class="in" id="pEv" ${isAdminOf(p.platform)?'':'disabled'} placeholder="Qué se comprobó en la consola y dónde está la captura (la registra el administrador)">${esc(p.evidence||'')}</textarea></div>
      <div class="fld" style="grid-column:1/-1"><label for="pNotes">Notas</label><textarea class="in" id="pNotes" ${ed?'':'disabled'}>${esc(p.notes||'')}</textarea></div>
      ${ed?`<div style="grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn pri" type="submit">${ic('check')}Guardar cambios</button><span class="err" id="pErr" role="alert"></span></div>`:`<p style="grid-column:1/-1;font-size:12px;color:var(--muted)">Solo lectura: ejecutan este plan ${esc(pl.analyst)} (analista) y ${esc(pl.admin)} (administrador). La CSM le hace seguimiento con revisiones.</p>`}
    </form>`;
  } else if(tab==='detalle'){
    const R=p.refs||{}; const RL={nist:'NIST CSF 2.0',sp:'NIST SP 800-53',iso:'ISO/IEC 27001:2022',cis:'CIS v8',mitre:'MITRE ATT&CK',sfc:'SFC CE 007/2018',pci:'PCI DSS v4.0'};
    const box=(h,v)=>v?`<div class="box"><h4>${h}</h4><p>${esc(v)}</p></div>`:'';
    body = `<div class="det">${box('Sección de la consola',p.sec)}${box('Configuración actual',p.cur)}${box('Configuración recomendada',p.rec)}
      <div class="grid g2">${box('Riesgo',p.risk)}${box('Impacto al negocio',p.biz)}</div>
      <div class="grid g2">${box('Impacto del cambio',p.chgImpact)}${box('Por qué aplicarlo',p.why)}</div>
      ${box('Buena práctica del fabricante',p.s1)}${box('Beneficio esperado',p.benefit)}
      <div class="box"><h4>Marcos de referencia</h4><div class="refs">${Object.entries(RL).filter(([k])=>R[k]).map(([k,l])=>`<span><b>${l}</b>${esc(R[k])}</span>`).join('')||'<span>N/D</span>'}</div></div>
      ${Array.isArray(p.ms)&&p.ms.length?`<div class="box"><h4>Hitos</h4><div class="ms">${p.ms.map(m=>Array.isArray(m)?`<div><b>${esc(m[0])}</b>${esc(m[1])}</div>`:`<div>${esc(typeof m==='object'?(m.t||JSON.stringify(m)):m)}</div>`).join('')}</div></div>`:''}
      <div style="font-size:12px;color:var(--muted)">Impacto ${esc(p.impact||'N/D')} · Esfuerzo ${esc(p.effort||'N/D')} · Fase ${p.phase} · clave del assessment <span class="mono">${esc(p.srcKey||p.key)}</span>${p.custom?' · registrado en esta aplicación':''}</div></div>`;
  } else if(tab==='pasos'){
    const lock=stepLock(p);
    body = `<p style="font-size:13px;color:var(--ink-2);margin:0 0 10px">El avance se calcula con estos pasos, tomados del plan de acción del assessment. Al marcar un paso se registra su fecha.</p>
    ${lock?`<div class="warn" style="margin-bottom:10px">${esc(lock)}</div>`:''}
    <div class="steps">${(p.steps||[]).map((s,i)=>`<label class="step ${s.done?'done':''}"><input type="checkbox" data-step="${i}" ${s.done?'checked':''} ${ed&&!lock?'':'disabled'}><span>${esc(s.t)}</span><small>${s.done?fd(s.doneDate):'Pendiente'}</small></label>`).join('')}</div>
    ${ed&&C.inScope(p)&&!['verif','rev'].includes(p.state)?`<form id="stf" style="display:flex;gap:8px;margin-top:12px"><input class="in" id="stNew" placeholder="Agregar un paso al plan de acción" aria-label="Nuevo paso" maxlength="200"><button class="btn" type="submit">${ic('plus')}Agregar</button></form>`:''}`;
  } else if(tab==='revisiones'){
    body = `${isCSMof(p.platform)?`<button class="btn pri" data-act="newrev" data-pid="${esc(p.platform)}" data-ref="${esc(key)}" style="margin-bottom:12px">${ic('plus')}Registrar revisión de este plan</button>`:''}${RV.length?RV.map(revCard).join(''):'<div class="empty">Sin revisiones de la CSM sobre este plan.</div>'}`;
  } else if(tab==='actividades'){
    const byType=C.groupSum(A,a=>a.type);
    body = `${(ed||role()==='csm')&&C.inScope(p)?`<button class="btn pri" data-act="newact" data-plan="${esc(key)}" style="margin-bottom:12px">${ic('plus')}Registrar actividad en este plan</button>`:''}
    <div class="legend" style="margin:0 0 10px">${Object.entries(byType).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<span><i style="background:${TCOL[k]}"></i>${C.ACT_TYPES[k].l} ${hf(v)} h</span>`).join('')}</div>
    ${A.length?A.map(actRow).join(''):'<div class="empty">Sin actividades registradas en este plan.</div>'}`;
  } else {
    const H=auditArr().filter(x=>x.ref===key);
    body = `${(p.cycles||[]).length?`<div class="warn" style="margin-bottom:10px">${plural(p.cycles.length,'reversión registrada','reversiones registradas')}: ${p.cycles.map(c=>`${fd(c.revDate)}${c.change?' ('+esc(c.change)+')':''}`).join(', ')}</div>`:''}
    ${(p.decHist||[]).length?`<div class="box" style="margin-bottom:10px"><h4>Decisiones del cliente</h4>${p.decHist.map(d=>`<div style="font-size:13px">${fd(d.date)} · ${decPill(d.st)}${d.ref?' · '+esc(d.ref):''}</div>`).join('')}</div>`:''}
    ${H.length?`<div class="att">${H.map(x=>`<div class="act" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(x.what)}</b><p>${esc(x.by)}</p></div><small style="color:var(--muted);white-space:nowrap">${new Date(x.ts).toLocaleString('es-CO',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</small></div>`).join('')}</div>`:'<div class="empty">Sin cambios registrados desde la carga inicial.</div>'}`;
  }
  bg.innerHTML = `<div class="drawer" role="dialog" aria-modal="true" aria-labelledby="drT">
    <div class="dr-h"><div class="row"><span class="tag" style="background:${pl.color};color:${onCol(pl.color||'#000000')}">${esc(pl.short)}</span><span class="code">${esc(p.code)}</span>${priPill(p.sev)}${decPill(p.decision)}${stPill(p.state)}<button class="btn sm ghost" style="margin-left:auto" data-act="closep" aria-label="Cerrar">${ic('x')}</button></div>
      <h3 id="drT">${esc(p.title)}</h3><div style="font-size:12px;color:var(--muted)">${esc(p.area||'')} · Fase ${p.phase} · ${esc(p.owner||'sin responsable')} · Admin. ${esc(pl.admin)} · CSM ${esc(pl.csm)}${p.chg?` · ${esc(p.chg)}`:''}</div>
      <div class="dr-tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" aria-selected="${k===tab}" class="${k===tab?'on':''}" data-tab="${k}">${l}</button>`).join('')}</div></div>
    <div class="dr-b">${body}</div></div>`;
  bindDrawer(p);
  if(!keep){ const f=bg.querySelector('.dr-tabs .on'); if(f) f.focus(); }
}
function stepLock(p){
  if(!C.inScope(p)) return 'El cliente no ha aprobado este plan.';
  if(p.state==='porprog') return 'Programe el plan (responsable y fechas) antes de registrar avance.';
  if(p.state==='prog' && !p.chg) return 'Registre el número de control de cambios aprobado para empezar a marcar pasos.';
  if(p.state==='prog' && p.planStart && C.D(p.planStart)>C.D(today())) return `El plan inicia el ${fdy(p.planStart)}: los pasos se habilitan desde esa fecha.`;
  if(p.state==='verif') return 'El plan está verificado: los pasos quedan cerrados. Para reabrirlo use «Revertido».';
  if(p.state==='rev') return 'El cambio fue revertido. Vuelva a programarlo o pase a ejecución con un nuevo número de cambio.';
  return '';
}
function closePlan(){ ui.sel=null; const bg=$('.drawer-bg'); if(bg) bg.remove(); if(ui.opener&&ui.opener.isConnected) ui.opener.focus(); ui.opener=null; }
function actRow(a){
  const p=a.plan?S.plans[a.plan]:null, pl=plat(a.platform)||{};
  const mine = isJefe() || a.by===me() || (role()==='csm' && isCSMof(a.platform));
  return `<div class="act" style="--tc:${TCOL[a.type]}"><i></i><div><b>${esc(a.desc)}</b><p>${esc(C.ACT_TYPES[a.type].l)} · ${esc(a.by)} · ${fdw(a.date)} · ${esc(pl.short||'General')}${p?` · <span class="mono">${esc(p.code)}</span>`:''}${a.result?` · ${esc(a.result)}`:''}</p></div>
    <div><div class="h">${hf(a.hours)} h</div>${mine?`<div class="ops"><button class="btn sm ghost" data-eact="${esc(a.id)}" aria-label="Editar actividad">${ic('edit')}</button><button class="btn sm ghost dng" data-dact="${esc(a.id)}" aria-label="Eliminar actividad">${ic('trash')}</button></div>`:''}</div></div>`;
}
function bindDrawer(p){
  const bg=$('.drawer-bg');
  bg.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>openPlan(p.key,b.dataset.tab));
  bg.querySelector('[data-act="closep"]').onclick=closePlan;
  bg.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>moveState(p.key,b.dataset.move));
  bg.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openPlan(b.dataset.open));
  bg.querySelectorAll('[data-step]').forEach(cb=>cb.onchange=async()=>{ const i=+cb.dataset.step; const q=clone(S.plans[p.key]);
    if(stepLock(q)){ cb.checked=!cb.checked; toast(stepLock(q)); return; }
    q.steps[i].done=cb.checked; q.steps[i].doneDate=cb.checked?today():null;
    if(!cb.checked && q.state==='aplic'){ q.state='ejec'; q.doneDate=null; }
    if(cb.checked && q.state==='prog' && q.chg) q.state='ejec';
    try{ await wPlan(q); }catch(e){ cb.checked=!cb.checked; throw e; }
    await log(`${pname(q.platform)} ${q.code}: paso «${q.steps[i].t}» ${cb.checked?'completado':'reabierto'} · avance ${C.progress(q)} %`, q.key, q.platform);
    if(C.progress(q)===100 && q.state==='ejec') toast('Todos los pasos están completos: puede marcar el plan como «Aplicado».');
    rerender(); });
  const stf=bg.querySelector('#stf'); if(stf) stf.onsubmit=async e=>{ e.preventDefault(); const v=$('#stNew').value.trim(); if(v.length<4){ toast('Escriba el paso (mínimo 4 caracteres).'); return; }
    const q=clone(S.plans[p.key]); q.steps.push({t:v,done:false,doneDate:null}); if(q.state==='aplic'){ q.state='ejec'; q.doneDate=null; }
    await wPlan(q); await log(`${pname(q.platform)} ${q.code}: paso agregado «${v}»`, q.key, q.platform); rerender(); };
  const pf=bg.querySelector('#pf'); if(pf) pf.onsubmit=async e=>{ e.preventDefault();
    const q=clone(S.plans[p.key]);
    q.owner=$('#pOwner').value||null; q.chg=$('#pChg').value.trim()||null; q.planStart=$('#pS').value||null; q.planEnd=$('#pE').value||null;
    const est=Math.round(+$('#pEst').value); q.doneDate=$('#pDone').value||null; if(isAdminOf(q.platform)) q.evidence=$('#pEv').value.trim(); q.notes=$('#pNotes').value.trim();
    const errs=[];
    if(q.planStart&&!C.validDate(q.planStart) || q.planEnd&&!C.validDate(q.planEnd)) errs.push('Fecha no válida.');
    if(q.planStart&&q.planEnd&&C.D(q.planEnd)<C.D(q.planStart)) errs.push('El fin programado es anterior al inicio.');
    if(!(est>=1&&est<=999)) errs.push('Las horas estimadas deben estar entre 1 y 999.');
    if(q.doneDate && C.D(q.doneDate)>C.D(today())) errs.push('La fecha de aplicación no puede ser futura.');
    if(q.doneDate && q.planStart && C.D(q.doneDate)<C.D(q.planStart)) errs.push('La fecha de aplicación es anterior al inicio programado.');
    if(q.state!=='porprog' && C.inScope(q) && (!q.planStart||!q.planEnd)) errs.push('Un plan programado necesita fechas de inicio y fin.');
    if(q.state!=='porprog' && C.inScope(q) && !q.owner) errs.push(`En estado «${C.ST[q.state].l}» el plan necesita un responsable.`);
    if(['ejec','aplic','verif'].includes(q.state) && !q.chg) errs.push(`En estado «${C.ST[q.state].l}» el número de control de cambios es obligatorio.`);
    if(q.doneDate && !['aplic','verif'].includes(q.state)) errs.push('La fecha de aplicación solo se registra en un plan aplicado o verificado.');
    if(['aplic','verif'].includes(q.state) && !q.doneDate) errs.push('Un plan aplicado necesita fecha de aplicación.');
    if(q.doneDate && q.verifDate && C.D(q.doneDate)>C.D(q.verifDate)) errs.push(`La aplicación no puede ser posterior a la verificación (${fdy(q.verifDate)}).`);
    if(q.state==='verif' && !q.evidence) errs.push('Un plan verificado necesita la evidencia.');
    if(q.chg && !/^[A-Za-z0-9][A-Za-z0-9\-_/.]{2,30}$/.test(q.chg)) errs.push('El número de cambio solo admite letras, números y guiones.');
    if(errs.length){ $('#pErr').textContent=errs.join(' '); return; }
    q.estH = est;
    const diff=[]; [['owner','responsable'],['chg','control de cambios'],['planStart','inicio'],['planEnd','fin'],['estH','horas estimadas'],['doneDate','fecha de aplicación'],['evidence','evidencia'],['notes','notas']].forEach(([k,l])=>{ if((p[k]??null)!==(q[k]??null) && !(k==='estH'&&C.estHours(p)===est)) diff.push(l); });
    if(!diff.length){ toast('No hay cambios para guardar.'); return; }
    await wPlan(q); await log(`${pname(q.platform)} ${q.code}: actualizado ${diff.join(', ')}`, q.key, q.platform); toast('Cambios guardados'); rerender(); };
  bg.querySelectorAll('[data-act="newact"]').forEach(b=>b.onclick=()=>actForm(null,b.dataset.plan));
  bg.querySelectorAll('[data-act="newrev"]').forEach(b=>b.onclick=()=>revForm(b.dataset.pid,b.dataset.ref));
  bg.querySelectorAll('[data-act="dec1"]').forEach(b=>b.onclick=()=>decideForm(p.platform,[p.key]));
  bg.querySelectorAll('[data-eact]').forEach(b=>b.onclick=()=>actForm(S.acts[b.dataset.eact]));
  bg.querySelectorAll('[data-dact]').forEach(b=>b.onclick=()=>delAct(b.dataset.dact));
  bindRevButtons(bg);
}
async function moveState(key,to){
  const p=S.plans[key]; if(!p) return;
  if(!canExec(p.platform)){ toast(`Solo ${plat(p.platform).analyst} (analista) o ${plat(p.platform).admin} (administrador) pueden cambiar el estado de este plan.`); return; }
  const why0={evidence:'x',reason:'x',role:isAdminOf(p.platform)?'admin':role()};
  if(to==='verif' && p.appliedBy && p.appliedBy===me()){ toast('Quien aplicó el cambio no puede verificarlo (separación de funciones).'); return; }
  const pre=C.canMove(p,to,why0); if(!pre.ok){ toast(pre.msg); return; }
  const need = to==='verif' ? 'evidence' : to==='rev' ? 'reason' : null;
  if(need){
    modal(`<h3>${to==='verif'?'Verificar en consola':'Revertir el cambio'} · ${esc(pname(p.platform))} ${esc(p.code)}</h3>
      <div class="fld"><label for="mTxt">${to==='verif'?'Evidencia de la verificación':'Motivo de la reversión'}</label><textarea class="in" id="mTxt" placeholder="${to==='verif'?'Qué se comprobó en la consola, en qué políticas y dónde está la captura':'Qué ocurrió y cuál es el siguiente paso'}">${to==='verif'?esc(p.evidence||''):''}</textarea></div>
      <div class="fld"><label for="mDate">Fecha</label><input class="in" type="date" id="mDate" value="${today()}" max="${today()}" min="${esc(to==='verif'?(p.doneDate||p.planStart||''):(p.verifDate||p.doneDate||p.planStart||''))}"></div>
      <div class="err" id="mErr" role="alert"></div><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Confirmar</button></div>`,
      async ()=>{ const txt=$('#mTxt').value.trim(), dt=$('#mDate').value; if(txt.length<10){ $('#mErr').textContent='Escriba al menos 10 caracteres.'; return false; }
        if(!C.validDate(dt)||C.D(dt)>C.D(today())){ $('#mErr').textContent='La fecha no puede ser futura.'; return false; }
        const minD = to==='verif' ? (p.doneDate||p.planStart) : (p.verifDate||p.doneDate||p.planStart);
        if(minD && C.D(dt)<C.D(minD)){ $('#mErr').textContent=`La fecha no puede ser anterior al ${fdy(minD)}.`; return false; }
        const cur=S.plans[key]; const chk=C.canMove(cur,to,to==='verif'?{evidence:txt,role:why0.role}:{reason:txt,role:why0.role}); if(!chk.ok){ $('#mErr').textContent=chk.msg; return false; }
        const q=clone(cur); q.state=to;
        if(to==='verif'){ q.evidence=txt; q.verifDate=dt; q.verifBy=me(); }
        else { q.cycles=[...(q.cycles||[]), {revDate:dt, steps:q.steps, verifDate:q.verifDate||null, doneDate:q.doneDate||null, change:q.chg||null, evidence:q.evidence||''}];
          q.revDate=dt; q.notes=(q.notes?q.notes+'\n':'')+`Revertido el ${fd(dt)}${q.chg?` (cambio ${q.chg})`:''}: ${txt}`;
          q.doneDate=null; q.verifDate=null; q.verifBy=null; q.chg=null; q.evidence=''; q.steps=q.steps.map(s=>({...s,done:false,doneDate:null})); }
        await wPlan(q); await log(`${pname(q.platform)} ${q.code}: ${C.ST[cur.state].l} → ${C.ST[to].l}${to==='rev'?` · ${txt}`:' · evidencia registrada'}`, q.key, q.platform); toast(`${q.code} pasó a «${C.ST[to].l}»`); rerender(); return true; });
    return;
  }
  const q=clone(p); q.state=to;
  if(to==='aplic'){ q.appliedBy=me(); if(!q.doneDate) q.doneDate = q.steps.filter(s=>s.done).map(s=>s.doneDate).sort().pop() || today(); }
  if(to==='ejec'||to==='prog'||to==='porprog'){ q.doneDate=null; q.verifDate=null; q.verifBy=null; q.appliedBy=null; }
  await wPlan(q); await log(`${pname(q.platform)} ${q.code}: ${C.ST[p.state].l} → ${C.ST[to].l}`, q.key, q.platform); toast(`${q.code} pasó a «${C.ST[to].l}»`); rerender();
}

/* ---------- Decisión del cliente (acta de autorización) ---------- */
function decideForm(pid, keys){
  if(!isAdminOf(pid)){ toast(`La autorización del cliente la registra el administrador de la plataforma (${plat(pid).admin}).`); return; }
  const pl=plat(pid), ent=(pl.stages.ent||{}).st==='hecho';
  const L = keys ? keys.map(k=>S.plans[k]) : plansOf(pid);
  modal(`<h3>Autorización del cliente · ${esc(pl.short)}</h3>
    ${!ent?`<div class="warn">El assessment aún no figura como entregado. Registre la entrega oficial antes de las decisiones.</div>`:''}
    <p style="margin:0;font-size:13px;color:var(--ink-2)">Registre lo que el cliente autorizó en la reunión con el administrador de la plataforma. Solo los planes <b>aprobados</b> pasan a ejecución. Cada cambio queda en el historial del plan.</p>
    <div class="kv"><div class="fld"><label for="dDate">Fecha del acta</label><input class="in" type="date" id="dDate" value="${today()}" max="${today()}"></div>
      <div class="fld"><label for="dRef">Referencia del acta</label><input class="in" id="dRef" maxlength="80" placeholder="Ej.: Acta del comité de seguridad"></div></div>
    ${L.length>1?`<div class="tools" style="margin:0"><span style="font-size:12px;color:var(--muted)">Marcar todos:</span>${Object.keys(C.DEC).map(k=>`<button type="button" class="btn sm" data-all="${k}">${C.DEC[k].l}</button>`).join('')}</div>`:''}
    <div class="tw" style="max-height:46vh;overflow:auto"><table class="tbl"><thead><tr><th>Plan</th><th>Prioridad</th><th>Decisión</th></tr></thead><tbody>
      ${L.map(p=>`<tr><td><span class="code">${esc(p.code)}</span> ${esc(p.title)}${p.state!=='porprog'?` <span class="tag tag-warn">${C.ST[p.state].l}</span>`:''}</td><td>${priPill(p.sev)}</td><td><select class="sel" data-dk="${esc(p.key)}" aria-label="Decisión ${esc(p.code)}">${Object.entries(C.DEC).map(([k,d])=>opt(k,p.decision,d.l)).join('')}</select></td></tr>`).join('')}
    </tbody></table></div>
    <div class="err" id="mErr" role="alert"></div><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok" ${ent?'':'disabled'}>Registrar decisiones</button></div>`,
  async ()=>{ const dt=$('#dDate').value, ref=$('#dRef').value.trim();
    if(!C.validDate(dt)||C.D(dt)>C.D(today())){ $('#mErr').textContent='Fecha del acta no válida o futura.'; return false; }
    if(pl.stages.ent && pl.stages.ent.end && C.D(dt)<C.D(pl.stages.ent.end)){ $('#mErr').textContent=`El acta no puede ser anterior a la entrega (${fdy(pl.stages.ent.end)}).`; return false; }
    if(ref.length<4){ $('#mErr').textContent='Escriba la referencia del acta (mínimo 4 caracteres).'; return false; }
    const ch=[...document.querySelectorAll('[data-dk]')].map(s=>({p:S.plans[s.dataset.dk], to:s.value})).filter(x=>x.p.decision!==x.to);
    if(!ch.length){ $('#mErr').textContent='No hay cambios de decisión.'; return false; }
    const back=ch.filter(x=>(x.p.decHist||[]).some(h=>h.date && C.D(h.date)>C.D(dt)));
    if(back.length){ $('#mErr').textContent=`El acta no puede ser anterior a la última decisión registrada de ${back.map(x=>x.p.code).join(', ')}.`; return false; }
    const risky=ch.filter(x=>x.to!=='aprobado' && !['porprog','prog'].includes(x.p.state));
    if(risky.length && !document.querySelector('#mErr').dataset.ack){ document.querySelector('#mErr').dataset.ack='1'; $('#mErr').innerHTML=`<span style="color:var(--serious-ink)">${risky.map(x=>esc(x.p.code)).join(', ')} ya ${risky.length>1?'tienen':'tiene'} trabajo de ejecución: quedarán fuera del alcance y deberán revertirse. Pulse de nuevo para confirmar.</span>`; return false; }
    for(const x of ch){ const q=clone(x.p); const hist=(q.decHist&&q.decHist.length)?q.decHist:(q.decDate?[{st:q.decision,date:q.decDate}]:[]);
      q.decision=x.to; q.decDate=dt; q.decRef=ref; q.decHist=[...hist,{st:x.to,date:dt,ref}]; if(x.to!=='aprobado' && q.state==='prog') q.state='porprog';
      await wPlan(q); await log(`${pl.short} ${q.code}: decisión del cliente ${C.DEC[x.p.decision].l} → ${C.DEC[x.to].l} (${ref}, ${fd(dt)})`, q.key, pid); }
    toast(`${plural(ch.length,'decisión registrada','decisiones registradas')}`); rerender(); return true; });
  document.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>document.querySelectorAll('[data-dk]').forEach(s=>s.value=b.dataset.all));
}

/* ---------- Registro de un plan nuevo (plataformas sin assessment oficial) ---------- */
function planForm(pid){
  if(!canExec(pid)){ toast('Los planes los registran el analista o el administrador de la plataforma.'); return; }
  const pl=plat(pid), areas=(()=>{ const a=[...new Set(plansOf(pid).map(p=>p.area).filter(Boolean))]; return a.length?a:['Políticas','Tecnologías de protección','Cobertura','Higiene de consola','Gobierno y operación','Integraciones']; })();
  modal(`<h3>Registrar plan de mejora · ${esc(pl.short)}</h3>
    <p style="margin:0;font-size:13px;color:var(--ink-2)">Use los mismos campos del dashboard del assessment. Lo que la consola no muestre se escribe como <b>N/D</b> y se lista como pendiente; anonimice hashes, rutas, IP, hostnames y cuentas de API.</p>
    <div class="kv">
      <div class="fld"><label for="nCode">Código</label><input class="in mono" id="nCode" maxlength="7" placeholder="PM-01"></div>
      <div class="fld"><label for="nSev">Prioridad</label><select class="sel" id="nSev">${Object.entries(C.SEV).map(([k,s])=>opt(k,'high',s.l)).join('')}</select></div>
      <div class="fld" style="grid-column:1/-1"><label for="nTit">Título</label><input class="in" id="nTit" maxlength="160"></div>
      <div class="fld"><label for="nArea">Área evaluada</label><select class="sel" id="nArea">${areas.map(a=>opt(a,'',a)).join('')}</select></div>
      <div class="fld"><label for="nPh">Fase</label><select class="sel" id="nPh">${Object.entries(C.PHASES).map(([k,v])=>opt(k,'1',v.l)).join('')}</select></div>
      <div class="fld"><label for="nEff">Esfuerzo</label><select class="sel" id="nEff">${['Bajo','Medio','Alto'].map(v=>opt(v,'Medio',v)).join('')}</select></div>
      <div class="fld"><label for="nImp">Impacto</label><select class="sel" id="nImp">${['Bajo','Medio','Alto'].map(v=>opt(v,'Alto',v)).join('')}</select></div>
      <div class="fld" style="grid-column:1/-1"><label for="nCur">Configuración actual (tal como aparece en la consola)</label><textarea class="in" id="nCur" maxlength="600"></textarea></div>
      <div class="fld" style="grid-column:1/-1"><label for="nRec">Configuración recomendada</label><textarea class="in" id="nRec" maxlength="600"></textarea></div>
      <div class="fld" style="grid-column:1/-1"><label for="nRisk">Riesgo</label><textarea class="in" id="nRisk" maxlength="600"></textarea></div>
      <div class="fld"><label for="nBiz">Impacto al negocio</label><textarea class="in" id="nBiz" maxlength="400"></textarea></div>
      <div class="fld"><label for="nChg">Impacto del cambio</label><textarea class="in" id="nChg" maxlength="400"></textarea></div>
      <div class="fld" style="grid-column:1/-1"><label for="nWhy">Por qué aplicarlo</label><textarea class="in" id="nWhy" maxlength="400"></textarea></div>
      <div class="fld" style="grid-column:1/-1"><label for="nSteps">Plan de acción (un paso por línea)</label><textarea class="in" id="nSteps" maxlength="1500" placeholder="Validar en grupo piloto&#10;Aplicar a todas las políticas&#10;Registrar evidencia"></textarea></div>
      ${['nist:NIST CSF 2.0','sp:NIST SP 800-53','iso:ISO/IEC 27001:2022','cis:CIS v8','mitre:MITRE ATT&CK','sfc:SFC CE 007/2018','pci:PCI DSS v4.0'].map(x=>{ const [k,l]=x.split(':'); return `<div class="fld"><label for="nr_${k}">${l}</label><input class="in" id="nr_${k}" maxlength="80" placeholder="N/D"></div>`; }).join('')}
    </div><div class="err" id="mErr" role="alert"></div>
    <div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Registrar plan</button></div>`,
  async ()=>{ const code=$('#nCode').value.trim().toUpperCase(), key=pid+':'+code, v=id=>$('#'+id).value.trim(), errs=[];
    if(!/^[A-Z]{2,4}-\d{2}$/.test(code)) errs.push('Código con formato AAA-00 (ej.: PM-01, COB-02).'); else if(S.plans[key]) errs.push(`Ya existe ${code} en ${pl.short}.`);
    if(v('nTit').length<8) errs.push('Título de al menos 8 caracteres.');
    ['nCur','nRec','nRisk','nWhy'].forEach(id=>{ if(v(id).length<3) errs.push('Complete configuración actual, recomendada, riesgo y por qué (use N/D si el dato no está).'); });
    const steps=v('nSteps').split('\n').map(s=>s.trim()).filter(s=>s.length>=4);
    if(steps.length<2) errs.push('El plan de acción necesita al menos 2 pasos.');
    if(errs.length){ $('#mErr').textContent=[...new Set(errs)].join(' '); return false; }
    const refs={}; ['nist','sp','iso','cis','mitre','sfc','pci'].forEach(k=>{ const x=v('nr_'+k); refs[k]=x||'N/D'; });
    const p={key,platform:pid,code,srcKey:key,custom:true,title:v('nTit'),sev:$('#nSev').value,phase:+$('#nPh').value,area:$('#nArea').value,sec:'',cur:v('nCur'),rec:v('nRec'),risk:v('nRisk'),biz:v('nBiz')||'N/D',chgImpact:v('nChg')||'N/D',why:v('nWhy'),s1:'',refs,impact:$('#nImp').value,effort:$('#nEff').value,benefit:'',ms:null,
      decision:'pendiente',decDate:null,decHist:[],state:'porprog',owner:pl.analyst,planStart:null,planEnd:null,chg:null,evidence:'',doneDate:null,verifDate:null,verifBy:null,revDate:null,cycles:[],notes:'',steps:steps.map(t=>({t,done:false,doneDate:null})),createdBy:me(),createdAt:nowIso()};
    await wPlan(p); await log(`${pl.short} ${code}: plan de mejora registrado «${p.title}» (${C.SEV[p.sev].l})`, key, pid); toast(`${code} registrado en ${pl.short}`); rerender(); return true; });
}

/* ---------- Revisiones de la CSM ---------- */
function revForm(pid, ref){
  const own = isJefe() ? platsArr() : platsArr().filter(p=>p.csm===me());
  if(!own.length){ toast('Las revisiones las registra la CSM de cada plataforma.'); return; }
  pid = pid && isCSMof(pid) ? pid : own[0].id;
  const scopeDef = ref ? (S.plans[ref]?'plan':'etapa') : 'general';
  const refOpts = (p,sc,cur) => sc==='plan' ? plansOf(p).map(x=>opt(x.key,cur,`${x.code} · ${x.title}`)).join('') : sc==='etapa' ? C.STAGES.map((x,i)=>opt(x.k,cur,`${i+1}. ${x.l}`)).join('') : '';
  modal(`<h3>Nueva revisión de la CSM</h3>
    <div class="kv">
      <div class="fld"><label for="rP">Plataforma</label><select class="sel" id="rP">${own.map(p=>opt(p.id,pid,p.name)).join('')}</select></div>
      <div class="fld"><label for="rS">Alcance</label><select class="sel" id="rS">${opt('general',scopeDef,'Seguimiento general')}${opt('etapa',scopeDef,'Etapa del assessment')}${opt('plan',scopeDef,'Plan de mejora')}</select></div>
      <div class="fld" style="grid-column:1/-1" id="rRw" ${scopeDef==='general'?'hidden':''}><label for="rR">Elemento revisado</label><select class="sel" id="rR">${refOpts(pid,scopeDef,ref||'')}</select></div>
      <div class="fld"><label for="rD">Dictamen</label><select class="sel" id="rD">${Object.entries(C.DICT).map(([k,d])=>opt(k,'observacion',d.l)).join('')}</select></div>
      <div class="fld"><label for="rF">Fecha</label><input class="in" type="date" id="rF" value="${today()}" max="${today()}"></div>
      <div class="fld" style="grid-column:1/-1"><label for="rO">Observación o soporte del dictamen</label><textarea class="in" id="rO" maxlength="500" placeholder="Qué se revisó, qué se encontró y qué se espera del analista"></textarea></div>
      <div class="fld" id="rDw"><label for="rC">Fecha de compromiso</label><input class="in" type="date" id="rC" value="${C.addDays(today(),5)}"><small>Obligatoria para observaciones y no conformidades</small></div>
    </div><div class="err" id="mErr" role="alert"></div>
    <div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Registrar revisión</button></div>`,
  async ()=>{ const p=$('#rP').value, sc=$('#rS').value, rf=sc==='general'?null:$('#rR').value, d=$('#rD').value, f=$('#rF').value, o=$('#rO').value.trim(), due=$('#rC').value;
    if(!isCSMof(p)){ $('#mErr').textContent='Solo la CSM de la plataforma registra revisiones.'; return false; }
    if(!C.validDate(f)||C.D(f)>C.D(today())){ $('#mErr').textContent='Fecha no válida o futura.'; return false; }
    if(o.length<10){ $('#mErr').textContent='Escriba la observación o el soporte del dictamen (mínimo 10 caracteres).'; return false; }
    if(sc!=='general' && !rf){ $('#mErr').textContent='Seleccione el elemento revisado.'; return false; }
    if(d!=='conforme' && (!C.validDate(due)||C.D(due)<C.D(f))){ $('#mErr').textContent='La fecha de compromiso debe ser igual o posterior a la fecha de la revisión.'; return false; }
    const r={id:uid('R'),date:f,by:me(),platform:p,scope:sc,ref:rf,dict:d,obs:o,due:d==='conforme'?null:due,status:d==='conforme'?'cerrada':'abierta',response:'',closedBy:d==='conforme'?me():null,closedDate:d==='conforme'?f:null,createdAt:nowIso()};
    await wRev(r); await log(`${pname(p)}: revisión ${C.DICT[d].l.toLowerCase()} de la CSM${sc==='plan'?' sobre '+S.plans[rf].code:sc==='etapa'?' sobre la etapa '+stageDef(rf).l:''}: ${o}`, sc==='plan'?rf:null, p);
    toast('Revisión registrada'); rerender(); return true; });
  const upd=()=>{ const p=$('#rP').value, sc=$('#rS').value; $('#rRw').hidden=sc==='general'; $('#rR').innerHTML=refOpts(p,sc,''); };
  $('#rP').onchange=upd; $('#rS').onchange=upd; const dd=()=>{ $('#rDw').hidden=$('#rD').value==='conforme'; }; $('#rD').onchange=dd; dd();
}
function bindRevButtons(root){
  root.querySelectorAll('[data-rresp]').forEach(b=>b.onclick=()=>{ const r=S.reviews[b.dataset.rresp]; if(!r) return;
    modal(`<h3>Responder observación ${esc(r.id)}</h3><p style="margin:0;font-size:13px;color:var(--ink-2)">${esc(r.obs)}</p>
      <div class="fld"><label for="rsT">Respuesta y acción tomada</label><textarea class="in" id="rsT" maxlength="500">${esc(r.response||'')}</textarea></div>
      <div class="err" id="mErr" role="alert"></div><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Guardar respuesta</button></div>`,
    async ()=>{ const v=$('#rsT').value.trim(); if(v.length<10){ $('#mErr').textContent='Describa la acción tomada (mínimo 10 caracteres).'; return false; }
      const q={...clone(r), response:v, respBy:me(), respDate:today()}; await wRev(q); await log(`${pname(r.platform)}: respuesta a la observación ${r.id}: ${v}`, r.scope==='plan'?r.ref:null, r.platform); toast('Respuesta registrada: la CSM la revisará'); rerender(); return true; }); });
  root.querySelectorAll('[data-rclose]').forEach(b=>b.onclick=()=>{ const r=S.reviews[b.dataset.rclose]; if(!r) return;
    modal(`<h3>Cerrar observación ${esc(r.id)}</h3><p style="margin:0;font-size:13px;color:var(--ink-2)">${esc(r.obs)}</p>${r.response?`<div class="okbox">Respuesta: ${esc(r.response)}</div>`:'<div class="warn">El analista aún no ha respondido.</div>'}
      <div class="fld"><label for="rcT">Verificación de la CSM</label><textarea class="in" id="rcT" maxlength="300" placeholder="Qué se comprobó para dar por subsanada la observación"></textarea></div>
      <div class="err" id="mErr" role="alert"></div><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Cerrar observación</button></div>`,
    async ()=>{ const v=$('#rcT').value.trim(); if(v.length<10){ $('#mErr').textContent='Describa la verificación (mínimo 10 caracteres).'; return false; }
      if(!isCSMof(r.platform)){ $('#mErr').textContent='Solo la CSM de la plataforma cierra observaciones.'; return false; }
      if(!r.response){ $('#mErr').textContent='El analista aún no ha respondido.'; return false; }
      const q={...clone(r), status:'cerrada', closedBy:me(), closedDate:today(), closeNote:v}; await wRev(q); await log(`${pname(r.platform)}: observación ${r.id} cerrada · ${v}`, r.scope==='plan'?r.ref:null, r.platform); toast('Observación cerrada'); rerender(); return true; }); });
}

/* ---------- Etapas del assessment y control de calidad ---------- */
function stageMove(pid, k, to){
  const pl=plat(pid), x=stageDef(k), v=pl.stages[k]||{};
  if(!canEditStage(pid,k)){ toast(x.who==='csm'?`Esta etapa la gestiona la CSM (${pl.csm}).`:x.who==='admin'?`Esta etapa la gestiona el administrador (${pl.admin}).`:`Esta etapa la gestiona el analista (${pl.analyst}).`); return; }
  const reopen = v.st==='hecho' && to==='curso';
  const idx=C.STAGES.findIndex(s=>s.k===k), nxt=C.STAGES[idx+1];
  if(reopen && nxt && (pl.stages[nxt.k]||{}).st!=='pend'){ toast(`Para reabrir «${x.l}», primero reabra o deje por iniciar la etapa siguiente «${nxt.l}».`); return; }
  const prevEnd = idx>0 ? (pl.stages[C.STAGES[idx-1].k]||{}).end : null;
  const err = reopen ? '' : stageCheck(pl,k,to); if(err){ toast(err); return; }
  const t=today();
  modal(`<h3>${reopen?'Reabrir':to==='curso'?'Iniciar':'Completar'} etapa · ${esc(x.l)}</h3><p style="margin:0;font-size:13px;color:var(--ink-2)">${esc(x.d)}.${to==='hecho'&&x.who==='analista'?` Al completarla queda pendiente de validación por ${esc(pl.csm)}.`:''}</p>
    <div class="fld"><label for="sgD">Fecha</label><input class="in" type="date" id="sgD" value="${t}" max="${t}" min="${esc(to==='hecho'?(v.start||''):(prevEnd||''))}"></div>
    <div class="fld"><label for="sgN">${reopen?'Motivo (obligatorio)':'Nota o evidencia'}</label><textarea class="in" id="sgN" maxlength="300">${reopen?'':esc(v.note||'')}</textarea></div>
    <div class="err" id="mErr" role="alert"></div><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Confirmar</button></div>`,
  async ()=>{ const d=$('#sgD').value, n=$('#sgN').value.trim();
    if(!C.validDate(d)||C.D(d)>C.D(today())){ $('#mErr').textContent='Fecha no válida o futura.'; return false; }
    if(to==='hecho' && v.start && C.D(d)<C.D(v.start)){ $('#mErr').textContent=`La fecha no puede ser anterior al inicio (${fdy(v.start)}).`; return false; }
    if(to==='curso' && !reopen && prevEnd && C.D(d)<C.D(prevEnd)){ $('#mErr').textContent=`La etapa no puede iniciar antes del fin de la anterior (${fdy(prevEnd)}).`; return false; }
    if(reopen && n.length<10){ $('#mErr').textContent='Escriba el motivo de la reapertura (mínimo 10 caracteres).'; return false; }
    const q=clone(plat(pid)); const s=q.stages[k]={...(q.stages[k]||{})};
    if(to==='curso'){ s.st='curso'; if(!reopen||!s.start) s.start=s.start&&reopen?s.start:d; s.end=null; s.val=null; s.valBy=null; s.valDate=null; s.note=n; }
    else { s.st='hecho'; s.end=d; s.note=n||s.note||''; if(x.who!=='analista'){ s.val='conforme'; s.valBy=me(); s.valDate=d; } else { s.val=null; s.valBy=null; s.valDate=null; } }
    await wPlat(q); await log(`${q.short}: etapa «${x.l}» ${reopen?'reabierta · '+n:to==='curso'?'iniciada':'completada'}${to==='hecho'&&x.who==='analista'?' · pendiente de validación de la CSM':''}`, null, pid);
    toast(`Etapa «${x.l}» ${reopen?'reabierta':to==='curso'?'iniciada':'completada'}`); rerender(); return true; });
}
function stageValidate(pid, k){
  const pl=plat(pid), x=stageDef(k), v=pl.stages[k]||{};
  if(!isCSMof(pid)){ toast(`La validación la hace la CSM de la plataforma (${pl.csm}).`); return; }
  if(v.st!=='hecho'){ toast('Solo se valida una etapa completada.'); return; }
  modal(`<h3>Validar etapa · ${esc(x.l)}</h3><p style="margin:0;font-size:13px;color:var(--ink-2)">${esc(x.d)}. Completada por ${esc(pl.analyst)} el ${fd(v.end)}${v.note?': '+esc(v.note):''}.</p>
    <div class="fld"><label for="svD">Dictamen</label><select class="sel" id="svD">${Object.entries(C.DICT).map(([k2,d])=>opt(k2,'conforme',d.l)).join('')}</select></div>
    <div class="fld"><label for="svN">Soporte del dictamen</label><textarea class="in" id="svN" maxlength="400" placeholder="Qué se revisó y, si hay observación, qué debe corregirse"></textarea></div>
    <div class="fld" id="svCw" hidden><label for="svC">Fecha de compromiso</label><input class="in" type="date" id="svC" value="${C.addDays(today(),5)}"></div>
    <div class="err" id="mErr" role="alert"></div><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Registrar dictamen</button></div>`,
  async ()=>{ const d=$('#svD').value, n=$('#svN').value.trim(), due=$('#svC').value, t=today();
    if(n.length<10){ $('#mErr').textContent='Escriba el soporte del dictamen (mínimo 10 caracteres).'; return false; }
    if(d!=='conforme' && (!C.validDate(due)||C.D(due)<C.D(t))){ $('#mErr').textContent='Indique una fecha de compromiso igual o posterior a hoy.'; return false; }
    const q=clone(plat(pid)); Object.assign(q.stages[k],{val:d,valBy:me(),valDate:t,note:d==='conforme'?(q.stages[k].note||n):n});
    await wPlat(q);
    const r={id:uid('R'),date:t,by:me(),platform:pid,scope:'etapa',ref:k,dict:d,obs:n,due:d==='conforme'?null:due,status:d==='conforme'?'cerrada':'abierta',response:'',closedBy:d==='conforme'?me():null,closedDate:d==='conforme'?t:null,createdAt:nowIso()};
    await wRev(r); await log(`${q.short}: etapa «${x.l}» validada como ${C.DICT[d].l.toLowerCase()} · ${n}`, null, pid);
    toast(`Dictamen registrado: ${C.DICT[d].l}`); rerender(); return true; });
  $('#svD').onchange=()=>{ $('#svCw').hidden=$('#svD').value==='conforme'; };
}
async function qaSet(pid, k, d){
  const pl=plat(pid); if(!isCSMof(pid)){ toast('El control de calidad lo registra la CSM.'); return; }
  if((pl.stages.qa||{}).st!=='curso'){ toast('Inicie la etapa «Control de calidad CSM» para registrar dictámenes.'); return; }
  const item=C.QA_ITEMS.find(x=>x[0]===k);
  const save = async note => { const q=clone(pl); q.qa=q.qa||{}; q.qa[k]={st:d,by:me(),date:today(),note:note||''}; await wPlat(q); await log(`${q.short}: control de calidad «${item[1]}» → ${C.DICT[d].l}${note?' · '+note:''}`, null, pid); rerender(); };
  if(d==='conforme'){ try{ await save(''); }catch(e){ if(!(e instanceof SaveError)) throw e; } return; }
  modal(`<h3>${C.DICT[d].l} · control de calidad</h3><p style="margin:0;font-size:13px">${esc(item[1])}</p><div class="fld"><label for="qaN">Qué debe corregir el analista</label><textarea class="in" id="qaN" maxlength="300"></textarea></div><div class="err" id="mErr" role="alert"></div><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Registrar</button></div>`,
    async ()=>{ const n=$('#qaN').value.trim(); if(n.length<10){ $('#mErr').textContent='Describa la corrección (mínimo 10 caracteres).'; return false; } await save(n); return true; });
}

/* ============================ TABLERO ============================ */
function vTablero(){
  const kp=ui.kplat, P=plansArr().filter(p=>C.inScope(p) && (kp==='all'||p.platform===kp)), t=today(), hp=C.hoursByPlan(actsArr());
  return ph('Ejecución · Tablero','Tablero de ejecución',`Planes aprobados por el cliente. Arrastre una tarjeta a otra columna para cambiar su estado (se resaltan las columnas permitidas); en el celular, abra la tarjeta y use «Cambiar estado». La columna «Verificado» (aprobación final) la mueve solo el administrador de la plataforma.`,
    `<select class="sel" id="kSel" style="width:auto" aria-label="Plataforma">${opt('all',kp,'Todas las plataformas')}${platsArr().map(p=>opt(p.id,kp,p.short)).join('')}</select>`) +
  (P.length?`<div class="kan" id="kan">${C.ST_ORDER.map(s=>{ const L=P.filter(p=>p.state===s);
    return `<section class="col" data-col="${s}" aria-label="${C.ST[s].l}"><div class="col-h"><b>${C.ST[s].l}</b><span>${L.length}</span></div><div class="col-b">
    ${L.map(p=>{ const pl=plat(p.platform); return `<button class="kc" style="--kc:${SEVC[p.sev]}" draggable="${canExec(p.platform)}" data-card="${esc(p.key)}" data-open="${esc(p.key)}"><div class="meta"><span><span class="tag" style="background:${pl.color};color:${onCol(pl.color)};padding:0 6px">${esc(pl.short)}</span> <span class="code">${esc(p.code)}</span></span>${C.isOverdue(p,t)?'<span class="tag tag-late">Vencido</span>':''}</div><b>${esc(p.title)}</b>${pbar(C.progress(p))}<div class="meta"><span>${esc(p.owner||'Sin responsable')}</span><span class="num">${hf(hp[p.key]||0)}/${C.estHours(p)} h</span></div></button>`; }).join('')||'<div class="empty" style="padding:8px">Sin planes</div>'}
    </div></section>`; }).join('')}</div>
  <div class="legend">${Object.entries(C.SEV).map(([k,s])=>`<span><i style="background:${SEVC[k]}"></i>Prioridad ${s.l.toLowerCase()}</span>`).join('')}</div>`
  :`<div class="card"><div class="card-b"><div class="empty">Aún no hay planes aprobados por el cliente${kp!=='all'?' en '+esc(pname(kp)):''}. El tablero se llena cuando la CSM registra las decisiones del acta de autorización.</div></div></div>`);
}

/* ============================ CRONOGRAMA ============================ */
function vGantt(){
  const gp=ui.gplat, t=today(), Ps=platsArr().filter(p=>gp==='all'||p.id===gp);
  const P=plansArr().filter(p=>C.inScope(p) && Ps.some(x=>x.id===p.platform));
  const dates=P.flatMap(p=>[p.planStart,p.planEnd,p.doneDate]).concat(Ps.flatMap(p=>[p.planned&&p.planned.start,p.planned&&p.planned.end,p.official&&p.official.date])).filter(d=>d&&C.validDate(d)).concat([t]);
  const a=C.weekStart(C.addDays(dates.reduce((m,d)=>d<m?d:m),-7)), b=C.addDays(C.weekStart(dates.reduce((m,d)=>d>m?d:m)),7);
  const span=Math.max(7,C.diffDays(a,b)), X=d=>C.diffDays(a,d)/span*100;
  const weeks=[]; const stepW=span>200?14:7; for(let d=a; C.D(d)<=C.D(b); d=C.addDays(d,stepW)) weeks.push(d);
  const head=`<div class="gt-row" style="min-height:26px"><div class="lbl"><b style="color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.06em">Plataforma · plan</b></div><div class="gt-head">${weeks.map(w=>`<span style="left:${X(w)}%">${fd(w)}</span>`).join('')}</div></div>`;
  const track = inner => `<div class="gt-track">${weeks.map(w=>`<i class="gt-grid" style="left:${X(w)}%"></i>`).join('')}<i class="gt-today" style="left:${X(t)}%" title="Fecha de corte ${fd(t)}"></i>${inner}</div>`;
  const rows = Ps.map(pl=>{ const L=P.filter(p=>p.platform===pl.id).sort((x,y)=>(x.planStart||'9')<(y.planStart||'9')?-1:1);
    const w = pl.planned&&pl.planned.start&&pl.planned.end ? pl.planned : pl.official ? null : null;
    const ent = (pl.stages.ent||{}).end;
    const aRow = `<div class="gt-row" style="background:var(--surface-2)"><div class="lbl"><span class="tag" style="background:${pl.color};color:${onCol(pl.color)}">${esc(pl.short)}</span><b>Assessment · ${esc(C.stageInfo(pl).curL)}</b></div>${track(
      (w?`<div class="gt-bar" style="left:${X(w.start)}%;width:${Math.max(1.5,(C.diffDays(w.start,w.end)+1)/span*100)}%;background:${pl.color};color:${onCol(pl.color)}" title="Ventana del assessment ${fd(w.start)} – ${fd(w.end)}"><span>${C.stageInfo(pl).done}/9</span></div>`:'')
      + (ent?`<i class="gt-done" style="left:${X(ent)}%" title="Entregado el ${fd(ent)}"></i>`:'') + (!w&&!ent?`<span style="position:absolute;left:0;top:11px;font-size:12px;color:var(--muted)">Sin programar</span>`:''))}</div>`;
    return aRow + L.map(p=>{ const late=C.isOverdue(p,t), col=late?'#C4161A':STC[p.state], tcol=late?'#FFFFFF':STT[p.state];
      return `<div class="gt-row"><div class="lbl"><span class="code">${esc(p.code)}</span><b title="${esc(p.title)}">${esc(p.title)}</b></div>${track(
      (p.planStart&&p.planEnd?`<div class="gt-bar" data-open="${esc(p.key)}" style="left:${X(p.planStart)}%;width:${Math.max(1.5,(C.diffDays(p.planStart,p.planEnd)+1)/span*100)}%;background:${col};color:${tcol}" title="${esc(p.code)} · ${fd(p.planStart)} – ${fd(p.planEnd)} · ${C.ST[p.state].l} · ${C.progress(p)} %"><div class="fill" style="width:${C.progress(p)}%;background:${tcol==='#FFFFFF'?'rgba(0,0,0,.28)':'rgba(255,255,255,.45)'}"></div><span>${C.progress(p)} %</span></div>`:`<span style="position:absolute;left:0;top:11px;font-size:12px;color:var(--muted)">Sin programar</span>`)
      + (p.doneDate?`<i class="gt-done" style="left:${X(p.doneDate)}%" title="Aplicado el ${fd(p.doneDate)}"></i>`:''))}</div>`; }).join(''); }).join('');
  return ph('Ejecución · Cronograma','Cronograma de assessments y planes','Por plataforma: la ventana del assessment y, debajo, los planes aprobados. El sombreado interior es el avance, el rombo marca la entrega o la aplicación real y la línea roja, la fecha de corte.',
    `<select class="sel" id="gSel" style="width:auto" aria-label="Plataforma">${opt('all',gp,'Todas las plataformas')}${platsArr().map(p=>opt(p.id,gp,p.short)).join('')}</select>`) +
  `<div class="card"><div class="card-b gantt"><div class="gt">${head}${rows}</div></div></div>
  <div class="legend">${C.ST_ORDER.map(s=>`<span><i style="background:${STC[s]}"></i>${C.ST[s].l}</span>`).join('')}<span><i style="background:#C4161A"></i>Vencido</span></div>`;
}

/* ============================ BITÁCORA ============================ */
function vBitacora(){
  const t=today(); if(!ui.day) ui.day=t;
  const d=ui.day, A=actsArr(), who=ui.person;
  const ws=C.weekStart(d), week=[0,1,2,3,4,5,6].map(i=>C.addDays(ws,i));
  const AF=A.filter(a=>who==='all'||a.by===who);
  const dayActs=AF.filter(a=>a.date===d);
  const capDay = who==='all' ? team().reduce((s,n)=>s+C.DAY_CAP*alloc()[n]/100,0) : C.DAY_CAP*(alloc()[who]||100)/100;
  const byPerson=C.groupSum(dayActs,a=>a.by);
  return ph('Ejecución · Bitácora','Bitácora diaria','Qué hizo cada persona, en qué plataforma y plan, y cuánto tiempo le dedicó. Registre las actividades el mismo día.',
    `<button class="btn pri" data-act="newact">${ic('plus')}Registrar actividad</button>`) +
  `<div class="card filters"><div class="dnav"><button class="btn sm" data-day="${C.addDays(d,-7)}" aria-label="Semana anterior">${ic('left')}</button><input class="in" type="date" id="dpick" value="${d}" max="${t}" aria-label="Día"><button class="btn sm" data-day="${C.D(C.addDays(d,7))<=C.D(t)?C.addDays(d,7):t}" aria-label="Semana siguiente" ${C.D(C.weekStart(d))>=C.D(C.weekStart(t))?'disabled':''}>${ic('chev')}</button><button class="btn sm" data-day="${t}">Hoy</button></div>
    <select class="sel" id="pfil" aria-label="Persona">${opt('all',who,'Todo el equipo')}${team().map(n=>opt(n,who,n)).join('')}</select>
    <span class="cnt">Semana del ${fd(ws)} · ${hf(C.sumH(AF.filter(a=>a.date>=ws&&a.date<=week[6])))} h</span></div>
  <div class="days" role="list">${week.map(w=>{ const h=C.sumH(AF.filter(a=>a.date===w)); const we=C.isWeekend(w), fut=C.D(w)>C.D(t);
    return `<button role="listitem" class="day ${w===d?'on':''} ${we?'we':''} ${h>capDay*1.1&&!we?'over':''}" data-day="${w}" ${fut?'disabled':''} aria-label="${fdw(w)}: ${hf(h)} horas"><small>${DIA[new Date(C.D(w)).getUTCDay()]} ${new Date(C.D(w)).getUTCDate()}</small><b>${hf(h)}</b><div class="hbar"><div style="width:${Math.min(100,h/(capDay||1)*100)}%"></div></div></button>`; }).join('')}</div>
  <div class="grid g21 mt">
    <div class="card"><div class="card-h"><h3>${fdw(d)}</h3><span class="hint">${dayActs.length} actividades · ${hf(C.sumH(dayActs))} h${C.isWeekend(d)?' · fin de semana':''}</span></div><div class="card-b">${dayActs.length?dayActs.map(actRow).join(''):`<div class="empty">Sin actividades registradas este día. <button class="btn sm" data-act="newact">Registrar la primera</button></div>`}</div></div>
    <div class="card"><div class="card-h"><h3>Distribución del día</h3><span class="hint">Por persona</span></div><div class="card-b">
      <div class="hb">${(who==='all'?team():[who]).map(n=>{ const h=byPerson[n]||0, cap=C.DAY_CAP*(alloc()[n]||100)/100; return `<div class="hb-r"><div class="n">${esc(n)}<small>Asignado a ${CLIENT_S}: ${hf(cap)} h</small></div><div class="hb-t"><div style="width:${Math.min(100,h/C.DAY_CAP*100)}%;background:${h>cap*1.25?'var(--il-orange)':'var(--il-blue)'}"></div><i style="left:${cap/C.DAY_CAP*100}%" title="Dedicación asignada"></i></div><div class="v">${hf(h)} h</div></div>`; }).join('')}</div>
      <p style="font-size:12px;color:var(--muted);margin:12px 0 0">La línea marca la dedicación asignada al cliente (porcentaje de una jornada de ${C.DAY_CAP} h), configurable por la jefatura en «Datos y equipo».</p></div></div>
  </div>`;
}
function actForm(a, planKey, pidDef){
  if(!ui.user) return;
  const isNew=!a; const dDef = ui.view==='bitacora'&&ui.day&&C.D(ui.day)<=C.D(today()) ? ui.day : today();
  const pk = planKey && S.plans[planKey];
  const defPid = pk ? pk.platform : pidDef || (ui.view==='plataforma'&&ui.pid) || myPlats()[0] || platsArr()[0].id;
  a = a ? {...a} : {id:uid('A'), date:dDef, by:me(), platform:defPid, plan:planKey||'', type:'config', desc:'', hours:1, result:''};
  const canOther = isJefe() || role()==='csm';
  const people = isJefe() ? team() : role()==='csm' ? [...new Set([me(), ...platsArr().filter(p=>p.csm===me()).map(p=>p.analyst)])] : [me()];
  const planOpts = pid => opt('',a.plan||'','Assessment o gestión general (sin plan)') + plansOf(pid).filter(p=>C.inScope(p)||p.key===a.plan).map(p=>opt(p.key,a.plan||'',`${p.code} · ${p.title}`)).join('');
  modal(`<h3>${isNew?'Registrar actividad':'Editar actividad'}</h3>
    <div class="kv">
      <div class="fld"><label for="aDate">Fecha</label><input class="in" type="date" id="aDate" value="${a.date}" max="${today()}"></div>
      <div class="fld"><label for="aBy">Persona</label><select class="sel" id="aBy" ${canOther?'':'disabled'}>${(people.includes(a.by)?people:[a.by,...people]).map(n=>opt(n,a.by,n)).join('')}</select></div>
      <div class="fld"><label for="aPl">Plataforma</label><select class="sel" id="aPl">${platsArr().map(p=>opt(p.id,a.platform,p.name)).join('')}</select></div>
      <div class="fld"><label for="aType">Tipo de actividad</label><select class="sel" id="aType">${Object.entries(C.ACT_TYPES).map(([k,t])=>opt(k,a.type,t.l)).join('')}</select></div>
      <div class="fld" style="grid-column:1/-1"><label for="aPlan">Plan de mejora</label><select class="sel" id="aPlan">${planOpts(a.platform)}</select></div>
      <div class="fld"><label for="aH">Horas</label><input class="in num" type="text" inputmode="decimal" id="aH" value="${String(a.hours).replace('.',',')}" autocomplete="off"><small>Fracciones de 15 min: 0,25 · 0,5 · 1,75</small></div>
      <div class="fld" style="grid-column:1/-1"><label for="aDesc">Qué se hizo</label><textarea class="in" id="aDesc" maxlength="300" placeholder="Ej.: Levantamiento de las prevention policies con el administrador de la consola">${esc(a.desc)}</textarea></div>
      <div class="fld" style="grid-column:1/-1"><label for="aRes">Resultado o evidencia (opcional)</label><input class="in" id="aRes" maxlength="200" value="${esc(a.result||'')}"></div>
    </div><div class="err" id="mErr" role="alert"></div>
    <div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">${isNew?'Registrar':'Guardar'}</button></div>`,
  async (okBtn)=>{
    const n={...a, date:$('#aDate').value, by:canOther?$('#aBy').value:a.by, platform:$('#aPl').value, plan:$('#aPlan').value||null, type:$('#aType').value, hours:Number(String($('#aH').value).trim().replace(',','.')), desc:$('#aDesc').value.trim(), result:$('#aRes').value.trim(), createdAt:a.createdAt||nowIso(), demo:isNew?false:a.demo};
    const errs=C.validateActivity(n, actsArr(), plansArr());
    if(!plat(n.platform)) errs.push('Plataforma no válida');
    if(n.plan && S.plans[n.plan] && S.plans[n.plan].platform!==n.platform) errs.push('El plan no pertenece a la plataforma');
    if(C.validDate(n.date) && C.D(n.date)>C.D(today())) errs.push('No se registran actividades en fechas futuras');
    if(errs.length){ $('#mErr').textContent=errs.join(' · '); return false; }
    const warns=C.activityWarnings(n, n.plan?S.plans[n.plan]:null); const pl=plat(n.platform);
    if(n.by!==pl.analyst && n.by!==pl.csm && n.by!==pl.admin) warns.push(`${n.by} no está asignado a ${pl.short}`);
    const sig=JSON.stringify(warns)+n.date+n.plan+n.type+n.by;
    if(warns.length && okBtn.dataset.ack!==sig){ okBtn.dataset.ack=sig; $('#mErr').innerHTML=`<span style="color:var(--serious-ink)">${warns.map(esc).join(' · ')}. Pulse de nuevo para registrar de todas formas.</span>`; okBtn.textContent='Registrar de todas formas'; return false; }
    await wAct(n); const p=n.plan?S.plans[n.plan]:null;
    await log(`${isNew?'Actividad registrada':'Actividad editada'}: ${n.desc} (${hf(n.hours)} h, ${n.by}, ${pl.short}, ${fd(n.date)})`, n.plan, n.platform);
    toast(isNew?`Actividad registrada${p?` en ${p.code}`:''}`:'Actividad actualizada'); ui.day=n.date; rerender(); return true; });
  $('#aPl').onchange=()=>{ a.plan=''; $('#aPlan').innerHTML=planOpts($('#aPl').value); };
}
function delAct(id){ const a=S.acts[id]; if(!a) return;
  modal(`<h3>Eliminar actividad</h3><p style="margin:0">Se eliminará «${esc(a.desc)}» (${hf(a.hours)} h, ${esc(a.by)}, ${fd(a.date)}). La eliminación queda en el historial.</p><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok" style="background:var(--il-red);border-color:var(--il-red)">Eliminar</button></div>`,
  async ()=>{ await dAct(id); await log(`Actividad eliminada: ${a.desc} (${hf(a.hours)} h, ${a.by}, ${fd(a.date)})`, a.plan, a.platform); toast('Actividad eliminada'); rerender(); return true; }); }

/* ============================ DEDICACIÓN ============================ */
function periodRange(){ const t=today();
  if(ui.period==='1w') return [C.weekStart(t), t];
  if(ui.period==='4w') return [C.addDays(t,-27), t];
  const A=actsArr(); return [A.length?A[A.length-1].date:t, t]; }
function vDedicacion(){
  const [a,b]=periodRange(), A=actsArr().filter(x=>x.date>=a&&x.date<=b), tot=C.sumH(A), wd=C.workDays(a,b);
  const byT=C.groupSum(A,x=>x.type), byPl=C.groupSum(A,x=>x.platform), planH=C.sumH(A.filter(x=>x.plan));
  const PS=platsArr();
  return ph('Ejecución · Dedicación','Dedicación del equipo','Horas por persona frente a la dedicación asignada, repartidas por plataforma, y horas reales frente a estimadas por plan.',
    `<select class="sel" id="per" aria-label="Periodo" style="width:auto">${opt('1w',ui.period,'Esta semana')}${opt('4w',ui.period,'Últimas 4 semanas')}${opt('all',ui.period,'Todo el seguimiento')}</select>`) +
  `<div class="grid g4">
    ${kpi('Horas del periodo', hf(tot),' h',`${fd(a)} – ${fd(b)} · ${wd} días hábiles`,'var(--il-violet)')}
    ${kpi('En planes de mejora', pctOf(planH,tot),' %',`${hf(planH)} h en ejecución de planes · ${hf(C.round1(tot-planH))} h en assessment y gestión`,'var(--il-blue)')}
    ${kpi('Promedio diario', wd?nf(tot/wd,1):'—',' h',`Capacidad asignada ${nf(team().reduce((s,n)=>s+C.DAY_CAP*alloc()[n]/100,0),1)} h por día`,'var(--il-green)')}
    ${kpi('Plataforma con más horas', Object.keys(byPl).length?'<span style="font-size:20px;letter-spacing:0">'+esc(pname(Object.entries(byPl).sort((x,y)=>y[1]-x[1])[0][0]))+'</span>':'—','',Object.keys(byPl).length?`${pctOf(Object.entries(byPl).sort((x,y)=>y[1]-x[1])[0][1],tot)} % del periodo`:'Sin registros','var(--il-orange)')}
  </div>
  <div class="card mt"><div class="card-h"><h3>Por persona y plataforma</h3><span class="hint">La línea es el 100 % de la dedicación asignada</span></div><div class="card-b"><div class="hb">
    ${team().map(n=>{ const L=A.filter(x=>x.by===n), h=C.sumH(L), cap=wd*C.DAY_CAP*alloc()[n]/100, pc=cap?h/cap*100:0, scale=Math.max(cap*1.5,h)||1, bp=C.groupSum(L,x=>x.platform), u=userByName(n);
      return `<div class="hb-r"><div class="n">${esc(n)}<small>${u.role==='csm'?'CSM':u.role==='admin'?'Administrador':'Analista'} · ${alloc()[n]} % · ${hf(cap)} h</small></div><div class="hb-t stk">${PS.filter(p=>bp[p.id]).map(p=>`<div style="width:${bp[p.id]/scale*100}%;background:${p.color}" title="${esc(p.short)}: ${hf(bp[p.id])} h"></div>`).join('')}<i style="left:${cap/scale*100}%" title="100 % asignado"></i></div><div class="v" style="color:${pc>115?'var(--serious-ink)':'inherit'}">${Math.round(pc)} %</div></div>`; }).join('')}
  </div><div class="legend" style="margin-top:12px">${PS.map(p=>`<span><i style="background:${p.color}"></i>${esc(p.short)} ${hf(byPl[p.id]||0)} h</span>`).join('')}</div></div></div>
  <div class="grid g2 mt">
    <div class="card"><div class="card-h"><h3>Horas por día y tipo de tarea</h3></div><div class="card-b">${dayChart(a,b,A)}<div class="legend">${Object.keys(C.ACT_TYPES).map(k=>`<span><i style="background:${TCOL[k]}"></i>${C.ACT_TYPES[k].l}</span>`).join('')}</div></div></div>
    <div class="card"><div class="card-h"><h3>Por tipo de tarea</h3></div><div class="card-b"><div class="hb">${Object.entries(byT).sort((x,y)=>y[1]-x[1]).map(([k,v])=>`<div class="hb-r"><div class="n">${esc(C.ACT_TYPES[k].l)}</div><div class="hb-t"><div style="width:${pctOf(v,tot)}%;background:${TCOL[k]}"></div></div><div class="v">${hf(v)} h</div></div>`).join('')||'<div class="empty">Sin registros en el periodo</div>'}</div></div></div>
  </div>
  ${effTable()}`;
}
function effTable(){
  const P=plansArr().filter(C.inScope), hp=C.hoursByPlan(actsArr().filter(x=>x.date<=today()));
  if(!P.length) return `<div class="card mt"><div class="card-b"><div class="empty">Sin planes aprobados: la eficiencia por plan se calcula cuando hay planes en ejecución.</div></div></div>`;
  return `<div class="card mt"><div class="card-h"><h3>Horas reales frente a estimadas por plan</h3><span class="hint">Acumulado · la marca es la estimación</span></div><div class="card-b"><div class="tw"><table class="tbl lst"><thead><tr><th>Plan</th><th>Estado</th><th>Avance</th><th>Horas reales / estimadas</th><th class="r">Eficiencia</th></tr></thead><tbody>
    ${P.map(p=>{ const h=hp[p.key]||0, est=C.estHours(p), pr=C.progress(p), earned=est*pr/100, cpi=h>=4?earned/h:null, mx=Math.max(h,est*1.3)||1, pl=plat(p.platform);
      return `<tr class="clk" data-open="${esc(p.key)}"><td class="w ttl" data-l="Plan"><b><span class="tag" style="background:${pl.color};color:${onCol(pl.color)}">${esc(pl.short)}</span> <span class="code">${esc(p.code)}</span> ${esc(p.title)}</b></td><td data-l="Estado">${stPill(p.state)}</td><td data-l="Avance">${pbar(pr)}</td>
      <td data-l="Horas" style="min-width:170px"><div class="hb-t"><div style="width:${h/mx*100}%;background:${h>est?'var(--il-orange)':'var(--il-blue)'}"></div><i style="left:${est/mx*100}%"></i></div><small class="num" style="color:var(--muted)">${hf(h)} / ${est} h</small></td>
      <td class="r num" data-l="Eficiencia" style="color:${cpi==null?'var(--muted)':cpi<0.8?'var(--crit-ink)':cpi<0.95?'var(--serious-ink)':'var(--good-ink)'};font-weight:800">${p.state==='rev'?'<span style="font-weight:700;font-size:12px">Reproceso</span>':cpi==null?'—':nf(cpi,2)}</td></tr>`; }).join('')}
  </tbody></table></div><p style="font-size:12px;color:var(--muted);margin:10px 0 0">Eficiencia (CPI) = horas estimadas × avance ÷ horas reales. Por debajo de 0,80 el plan consume más tiempo del previsto. Se muestra desde 4 h registradas.</p></div></div>`;
}
function dayChart(a,b,A){
  const days=[]; for(let d=a; C.D(d)<=C.D(b); d=C.addDays(d,1)) if(!C.isWeekend(d)) days.push(d);
  if(!days.length) return '<div class="empty">Sin días hábiles en el periodo</div>';
  const W=640, H=220, L=30, B=26, T=10, types=Object.keys(C.ACT_TYPES);
  const tot=days.map(d=>C.groupSum(A.filter(x=>x.date===d),x=>x.type));
  const mx=Math.max(8, ...tot.map(o=>Object.values(o).reduce((s,v)=>s+v,0)));
  const top=Math.ceil(mx/8)*8, bw=(W-L-6)/days.length, Y=v=>T+(1-v/top)*(H-T-B);
  return `<div class="tw"><svg class="chart" viewBox="0 0 ${W} ${H}" style="min-width:420px" role="img" aria-label="Horas por día">
    ${[0,top/4,top/2,3*top/4,top].map(v=>`<line class="gl" x1="${L}" x2="${W-4}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${L-5}" y="${Y(v)+4}" text-anchor="end">${v}</text>`).join('')}
    ${days.map((d,i)=>{ let acc=0; const x=L+i*bw+bw*.15, w=bw*.7, o=tot[i];
      return types.filter(k=>o[k]).map(k=>{ const y0=Y(acc), y1=Y(acc+o[k]); acc+=o[k]; return `<rect x="${x}" y="${y1}" width="${w}" height="${Math.max(0,y0-y1-1)}" fill="${TCOL[k]}" rx="2"><title>${fdw(d)} · ${C.ACT_TYPES[k].l}: ${hf(o[k])} h</title></rect>`; }).join('')
        + (i%Math.ceil(days.length/8)===0 ? `<text class="ax" x="${x+w/2}" y="${H-8}" text-anchor="middle">${fd(d)}</text>`:''); }).join('')}
  </svg></div>`;
}

/* ============================ INFORME DE JEFATURA ============================ */
function execData(){
  const t=today(), St=platsArr().map(p=>platStats(p.id)), P=plansArr(), A=actsArr(), pf=C.portfolio(P,A,t), R=revArr();
  const deliv=St.filter(s=>s.delivered), red=St.filter(s=>s.light.c==='r'), pendCrit=P.filter(p=>p.decision==='pendiente'&&p.sev==='crit');
  const lines=[
    `Assessments: ${deliv.length} de ${St.length} entregados (${deliv.map(s=>`${s.pl.short} ${s.pl.official?nf(s.pl.official.score)+' %':''}`.trim()).join(', ')||'ninguno'}); ${St.filter(s=>s.started&&!s.delivered).length} en curso; ${St.filter(s=>!s.started).length} por iniciar.`,
    `Planes de mejora: ${pf.total} en total; ${pf.scope} aprobados, ${pf.byDec.pendiente} pendientes de decisión del cliente (${pendCrit.length} críticos), ${pf.byDec.diferido} diferidos y ${pf.byDec.rechazado} rechazados.`,
    pf.scope?`Ejecución: avance ganado ${nf(pf.ev,1)} % frente a ${nf(pf.pv,1)} % programado${pf.spi!=null?` (SPI ${nf(pf.spi,2)})`:''}; ${pf.closed} aplicados, ${pf.verified} verificados por la CSM; ${pf.overdue.length} vencidos.`:'Ejecución: sin planes aprobados todavía; la ejecución inicia con el acta de autorización del cliente.',
    `Revisión CSM: ${R.length} revisiones registradas; ${R.filter(openRev).length} observaciones abiertas, ${R.filter(r=>lateRev(r,t)).length} con compromiso vencido.`,
    `Horas registradas: ${hf(pf.hTotal)} h${pf.cpi!=null?`; eficiencia ${nf(pf.cpi,2)}`:''}.`,
    red.length?`Plataformas que requieren acción: ${red.map(s=>`${s.pl.short} (${s.light.why.slice(0,2).join(', ')})`).join('; ')}.`:'Ninguna plataforma en rojo.'];
  return {t,St,P,A,pf,R,lines,pendCrit};
}
function vGerencia(){
  const x=execData(), {t,St,P,pf,R}=x;
  const sem={g:0,y:0,r:0,n:0}; St.forEach(s=>sem[s.light.c]++);
  const heat=(rows,cols,fn,cl)=>{ const mx=Math.max(1,...rows.flatMap(r=>cols.map(c=>fn(r[0],c[0])))); return `<div class="tw"><table class="heat"><thead><tr><th></th>${cols.map(c=>`<th>${c[1]}</th>`).join('')}<th>Total</th></tr></thead><tbody>${rows.map(r=>{ const tot=cols.reduce((s,c)=>s+fn(r[0],c[0]),0); return `<tr><td class="l">${r[1]}</td>${cols.map(c=>{ const v=fn(r[0],c[0]); return `<td style="background:${v?`color-mix(in srgb, ${cl(r[0],c[0])} ${Math.round(18+v/mx*62)}%, var(--surface))`:'var(--surface-2)'};color:${v/mx>0.6?'#fff':'var(--ink)'}" title="${r[1]} · ${c[1]}: ${v}">${v||'·'}</td>`; }).join('')}<td style="background:var(--surface-2)">${tot}</td></tr>`; }).join('')}</tbody></table></div>`; };
  const SEVR=Object.entries(C.SEV).map(([k,s])=>[k,s.l]);
  const byAn = analysts().map(n=>{ const ps=platsArr().filter(p=>p.analyst===n); const L=P.filter(p=>p.owner===n&&C.inScope(p)); const A=x.A.filter(a=>a.by===n&&a.date<=t);
    return {n, ps, ap:L.length, cl:L.filter(C.isClosed).length, run:L.filter(p=>['prog','ejec'].includes(p.state)).length, late:L.filter(p=>C.isOverdue(p,t)).length, h:C.sumH(A), last:A.map(a=>a.date).sort().pop(), obs:R.filter(r=>ps.some(p=>p.id===r.platform)&&openRev(r)&&!r.response).length, st:ps.map(p=>C.stageInfo(p).curL).join(', ')}; });
  const byCsm = csms().map(n=>{ const ps=platsArr().filter(p=>p.csm===n), ids=ps.map(p=>p.id), Q=reviewQueue().filter(q=>q.who===n), my=R.filter(r=>r.by===n);
    return {n, ps, q:Q.length, verif:Q.filter(q=>q.type==='verif').length, dec:P.filter(p=>ids.includes(p.platform)&&p.decision==='pendiente').length, rev:my.length, open:R.filter(r=>ids.includes(r.platform)&&openRev(r)).length, late:R.filter(r=>ids.includes(r.platform)&&lateRev(r,t)).length, last:my.map(r=>r.date).sort().pop()}; });
  const byAdm = admins().map(n=>{ const ps=platsArr().filter(p=>p.admin===n), ids=ps.map(p=>p.id), L=P.filter(p=>ids.includes(p.platform));
    return {n, ps, pend:L.filter(p=>p.decision==='pendiente').length, crit:L.filter(p=>p.decision==='pendiente'&&(p.sev==='crit'||p.sev==='high')).length, ap:L.filter(C.inScope).length, verif:L.filter(p=>C.inScope(p)&&p.state==='aplic').length, ok:L.filter(p=>p.state==='verif').length, last:L.map(p=>p.decDate).filter(Boolean).sort().pop()}; }).filter(a=>a.ps.length);
  return ph('Dirección · Informe de jefatura','Informe de jefatura',`Supervisión de ${esc((USERS.find(u=>u.role==='jefe')||{name:'la jefatura'}).name)} al ${fdy(t)}: assessments, planes de mejora, revisión de las CSM y trabajo de los analistas.`,
    `<button class="btn" data-act="copyexec">${ic('copy')}Copiar resumen</button>`) +
  `<section class="exec-h"><div><small>Portafolio de ${CLIENT_S} · ${plural(platsArr().length,'plataforma')}</small><h3>${pf.scope?`Avance ganado <b>${nf(pf.ev,1)} %</b> frente a <b>${nf(pf.pv,1)} %</b> programado`:`<b>${pf.byDec.pendiente}</b> planes esperan la autorización del cliente`}</h3><p>${esc(x.lines[0])} ${esc(x.lines[3])}</p></div>
    <div class="sem"><div><i style="background:var(--il-green)"></i>Plataformas en control<b>${sem.g}</b></div><div><i style="background:var(--il-yellow)"></i>Requieren seguimiento<b>${sem.y}</b></div><div><i style="background:var(--il-red)"></i>Requieren acción<b>${sem.r}</b></div><div><i style="background:#9A9DB2"></i>Por iniciar<b>${sem.n}</b></div></div></section>
  <div class="card mt"><div class="card-h"><h3>Estado por plataforma</h3><span class="hint">Semáforo, etapa del assessment, decisión del cliente y ejecución</span></div><div class="card-b"><div class="tw"><table class="tbl lst ptbl"><thead><tr><th></th><th>Plataforma</th><th>Equipo</th><th>Assessment</th><th class="r">Calificación</th><th class="r">Planes</th><th class="r">Aprob.</th><th class="r">Pend.</th><th>Avance</th><th class="r">Observ.</th></tr></thead><tbody>
    ${St.map(s=>{ const p=s.pl; return `<tr class="clk" data-plat="${esc(p.id)}" tabindex="0"><td><span class="light l-${s.light.c}" title="${esc(s.light.l)}" aria-label="${esc(s.light.l)}"></span></td><td class="ttl w" data-l="Plataforma"><b>${esc(p.name)}</b><span>${esc(s.light.why.slice(0,3).join(' · ')||s.light.l)}</span></td><td data-l="Equipo" style="font-size:12px">${esc(p.analyst)}<br><span style="color:var(--muted)">Admin. ${esc(p.admin)}<br>CSM ${esc(p.csm)}</span></td>
      <td data-l="Assessment"><div class="stg">${C.STAGES.map(st=>{ const v=p.stages[st.k]||{}; return `<i class="${v.st==='hecho'&&v.val==='conforme'?'ok':['observacion','noconforme'].includes(v.val)?'obs':v.st!=='pend'?'cur':''}" title="${esc(st.l)}"></i>`; }).join('')}</div><small style="color:var(--muted)">${esc(s.si.curL)}</small></td>
      <td class="r num" data-l="Calificación">${p.official?nf(p.official.score)+' %':'N/D'}</td><td class="r num" data-l="Planes">${s.pf.total}</td><td class="r num" data-l="Aprobados">${s.pf.scope}</td><td class="r num" data-l="Pendientes" style="color:${s.pend.length&&s.delivered?'var(--serious-ink)':'inherit'};font-weight:700">${s.pf.byDec.pendiente}</td>
      <td data-l="Avance">${s.pf.scope?pbar(s.pf.ev):'<span style="color:var(--muted)">—</span>'}</td><td class="r num" data-l="Observaciones">${s.ro.length}${s.rl.length?` <span class="tag tag-late">${s.rl.length} venc.</span>`:''}</td></tr>`; }).join('')}
  </tbody></table></div></div></div>
  <div class="card mt"><div class="card-h"><h3>Administradores de plataforma</h3><span class="hint">Autorización del cliente y aprobación final de cada plan</span></div><div class="card-b"><div class="cw">${byAdm.map(a=>`<div class="box"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${esc(a.n)}</b><span style="font-size:12px;color:var(--muted)">${esc(a.ps.map(p=>p.short).join(' · '))}</span></div>
      <div class="row2"><span>Pendientes de autorización del cliente</span><b style="color:${a.crit?'var(--serious-ink)':'inherit'}">${a.pend}${a.crit?` (${a.crit} críticos o altos)`:''}</b></div><div class="row2"><span>Autorizados · aprobados finales</span><b>${a.ap} · ${a.ok}</b></div><div class="row2"><span>Aplicados por aprobar</span><b>${a.verif}</b></div><div class="row2"><span>Última autorización</span><b>${a.last?fd(a.last):'—'}</b></div></div>`).join('')}</div></div></div>
  <div class="grid g2 mt">
    <div class="card"><div class="card-h"><h3>Supervisión de las CSM</h3><span class="hint">Oportunidad de la revisión</span></div><div class="card-b"><div class="cw" style="grid-template-columns:1fr">${byCsm.map(c=>`<div class="box"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${esc(c.n)}</b><span style="font-size:12px;color:var(--muted)">${esc(c.ps.map(p=>p.short).join(' · '))}</span></div>
      <div class="row2"><span>Pendientes de revisión</span><b>${c.q}</b></div><div class="row2"><span>Observaciones abiertas</span><b style="color:${c.late?'var(--crit-ink)':'inherit'}">${c.open}${c.late?` (${c.late} vencidas)`:''}</b></div><div class="row2"><span>Revisiones registradas · última</span><b>${c.rev} · ${c.last?fd(c.last):'—'}</b></div></div>`).join('')}</div></div></div>
    <div class="card"><div class="card-h"><h3>Trabajo de los analistas</h3><span class="hint">Planes aprobados a su cargo</span></div><div class="card-b"><div class="cw" style="grid-template-columns:repeat(2,minmax(0,1fr))">${byAn.map(a=>`<div class="box"><div><b>${esc(a.n)}</b><div style="font-size:12px;color:var(--muted)">${esc(a.ps.map(p=>p.short).join(', '))} · ${esc(a.st)}</div></div>
      <div class="row2"><span>Aprobados · cerrados</span><b>${a.ap} · ${a.cl}</b></div><div class="row2"><span>Vencidos</span><b style="color:${a.late?'var(--crit-ink)':'inherit'}">${a.late}</b></div><div class="row2"><span>Horas · última actividad</span><b>${hf(a.h)} h · ${a.last?fd(a.last):'—'}</b></div>${a.obs?`<div class="row2"><span>Observaciones sin responder</span><b style="color:var(--serious-ink)">${a.obs}</b></div>`:''}</div>`).join('')}</div></div></div>
  </div>
  <div class="grid g2 mt">
    <div class="card"><div class="card-h"><h3>Riesgo por decisión del cliente</h3><span class="hint">Planes por prioridad y decisión</span></div><div class="card-b">${heat(SEVR, Object.entries(C.DEC).map(([k,d])=>[k,d.l]), (s,d)=>P.filter(p=>p.sev===s&&p.decision===d).length, (s)=>({crit:'#C4161A',high:'#F7931E',med:'#C9A400',low:'#6B6F86'})[s])}<p style="font-size:12px;color:var(--muted);margin:10px 0 0">Los planes críticos y altos pendientes o diferidos son riesgo que el cliente mantiene: deben quedar con su aceptación explícita en el acta.</p></div></div>
    <div class="card"><div class="card-h"><h3>Riesgo en ejecución</h3><span class="hint">Planes aprobados por prioridad y estado</span></div><div class="card-b">${pf.scope?heat(SEVR, C.ST_ORDER.map(k=>[k,C.ST[k].l]), (s,st)=>P.filter(p=>C.inScope(p)&&p.sev===s&&p.state===st).length, (s,st)=>st==='verif'?'#2E9E44':st==='rev'?'#C4161A':({crit:'#C4161A',high:'#F7931E',med:'#C9A400',low:'#6B6F86'})[s]):'<div class="empty">Sin planes aprobados todavía.</div>'}</div></div>
  </div>
  <div class="card mt"><div class="card-h"><h3>Decisiones críticas pendientes del cliente</h3><span class="hint">${x.pendCrit.length} planes de prioridad crítica</span></div><div class="card-b">${x.pendCrit.length?x.pendCrit.map(p=>`<button class="att-i" data-open="${esc(p.key)}"><div class="att-t"><span class="tag" style="background:${plat(p.platform).color};color:${onCol(plat(p.platform).color)}">${esc(pname(p.platform))}</span>${priPill(p.sev)}</div><div><b>${esc(p.code)} · ${esc(p.title)}</b><span>${esc(p.risk||'')}</span></div>${ic('chev')}</button>`).join(''):'<div class="empty">Sin planes críticos pendientes de decisión.</div>'}</div></div>`;
}

/* ============================ DATOS Y EQUIPO ============================ */
function vDatos(){
  const au=auditArr().slice(0,80);
  return ph('Administración · Datos','Datos y equipo','Planes de los ingenieros (PlanM), respaldo, asignaciones del equipo y historial de cambios.') +
  `<div class="grid g2">
    <div class="card"><div class="card-h"><h3>Planes de los ingenieros (PlanM)</h3><span class="hint">Carpeta de planes de SharePoint</span></div><div class="card-b">
      <p style="font-size:13px;color:var(--ink-2);margin:0 0 10px">Cada plataforma se alimenta del PlanM más reciente que guardó el ingeniero con AppAssessmentsIngenieros. Cuando llega uno nuevo, el administrador de la plataforma revisa los cambios y elige cuáles aplica. El seguimiento (estados, pasos, horas, revisiones) no se modifica.</p>
      <div id="pmOut"><div class="empty">Consultando la carpeta…</div></div>
      <div id="syncOut" style="margin-top:12px"></div></div></div>
    <div class="card"><div class="card-h"><h3>Respaldo y conjunto de datos</h3></div><div class="card-b">
      <p style="font-size:13px;color:var(--ink-2);margin:0 0 10px">${ui.mode==='shared'?'Los datos se comparten con todo el equipo en el almacén de este sitio.':'Los datos se guardan solo en este navegador. Exporte una copia para respaldarlos.'}</p>
      <div class="tools"><button class="btn" data-act="export">${ic('dl')}Exportar copia (JSON)</button><button class="btn" data-act="exportcsv">${ic('dl')}Planes (CSV)</button>${isJefe()?`<label class="btn" for="fImp">${ic('up')}Importar copia</label><input type="file" id="fImp" accept=".json,application/json" hidden>`:''}</div>
      </div></div>
  </div>
  ${isJefe()?`<div class="card mt"><div class="card-h"><h3>Asignaciones por plataforma</h3><span class="hint">Analista que hace el assessment, administrador que autoriza y aprueba con el cliente, y CSM que hace seguimiento</span></div><div class="card-b"><form id="asF"><div class="tw"><table class="tbl"><thead><tr><th>Plataforma</th><th>Analista</th><th>Administrador</th><th>CSM</th></tr></thead><tbody>
      ${platsArr().map(p=>`<tr><td><b>${esc(p.name)}</b></td><td><select class="sel" data-asa="${esc(p.id)}" aria-label="Analista de ${esc(p.short)}">${analysts().map(n=>opt(n,p.analyst,n)).join('')}</select></td><td><select class="sel" data-asm="${esc(p.id)}" aria-label="Administrador de ${esc(p.short)}">${admins().map(n=>opt(n,p.admin,n)).join('')}</select></td><td><select class="sel" data-asc="${esc(p.id)}" aria-label="CSM de ${esc(p.short)}">${csms().map(n=>opt(n,p.csm,n)).join('')}</select></td></tr>`).join('')}
    </tbody></table></div><label class="chk" style="margin-top:10px;display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" id="asR" checked> Reasignar al nuevo analista los planes abiertos del analista anterior</label>
    <button class="btn pri" type="submit" style="margin-top:10px">${ic('check')}Guardar asignaciones</button></form></div></div>
  <div class="card mt"><div class="card-h"><h3>Dedicación asignada y fecha de corte</h3><span class="hint">Porcentaje de una jornada de ${C.DAY_CAP} h dedicado a ${CLIENT_S}</span></div><div class="card-b"><form id="alF" class="grid g4">
    ${team().map((n,i)=>`<div class="fld"><label for="al${i}">${esc(n)}</label><input class="in num" type="number" min="5" max="100" step="5" id="al${i}" data-n="${esc(n)}" value="${alloc()[n]}"></div>`).join('')}
    <div class="fld"><label for="cut">Fecha de corte</label><input class="in" type="date" id="cut" value="${esc(S.meta.cutoff||'')}"><small>Vacía = fecha de hoy</small></div>
    <div style="display:flex;align-items:flex-end"><button class="btn pri" type="submit">Guardar</button></div></form></div></div>`:''}
  <div class="card mt"><div class="card-h"><h3>Historial de cambios</h3><span class="hint">Últimos ${au.length} registros · quién, qué y cuándo</span></div><div class="card-b"><div class="tw"><table class="tbl lst"><thead><tr><th>Fecha</th><th>Persona</th><th>Plataforma</th><th>Cambio</th></tr></thead><tbody>
    ${au.map(x=>`<tr><td data-l="Fecha" style="white-space:nowrap">${new Date(x.ts).toLocaleString('es-CO',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</td><td data-l="Persona">${esc(x.by)}</td><td data-l="Plataforma">${esc(x.platform?pname(x.platform):'—')}</td><td class="w" data-l="Cambio">${esc(x.what)}</td></tr>`).join('')}
  </tbody></table></div></div></div>`;
}
function latestRecord(){ const L=[]; actsArr().forEach(a=>L.push(a.date)); revArr().forEach(r=>L.push(r.date,r.respDate,r.closedDate));
  plansArr().forEach(p=>{ L.push(p.doneDate,p.verifDate,p.revDate,p.decDate); (p.steps||[]).forEach(s=>L.push(s.doneDate)); (p.decHist||[]).forEach(h=>L.push(h.date)); });
  platsArr().forEach(p=>C.STAGES.forEach(x=>{ const v=p.stages[x.k]||{}; L.push(v.start,v.end,v.valDate); }));
  return L.filter(d=>d&&C.validDate(d)).sort().pop()||null; }
function exportData(){ const name=`planes_mejora_${CLIENT_S.toLowerCase()}_${today()}.json`;
  const txt=JSON.stringify({app:'interlan-seguimiento-planes',version:1,exportedAt:nowIso(),platforms:platsArr(),plans:plansArr(),reviews:revArr(),acts:actsArr(),audit:auditArr(),meta:S.meta},null,2); offerFile(name,txt,'application/json'); }
function exportCsv(){ const t=today(), hp=C.hoursByPlan(actsArr());
  const rows=[['Plataforma','Código','Plan','Área','Prioridad','Fase','Decisión','Fecha decisión','Estado','Avance %','Responsable','CSM','Inicio','Fin','Vencido','Horas reales','Horas estimadas','Cambio','Verificado por','Observaciones abiertas']]
    .concat(plansArr().map(p=>{ const pl=plat(p.platform)||{}; return [pl.short,p.code,p.title,p.area||'',C.SEV[p.sev].l,p.phase,C.DEC[p.decision].l,p.decDate||'',C.ST[p.state].l,C.inScope(p)?C.progress(p):'',p.owner||'',pl.csm||'',p.planStart||'',p.planEnd||'',C.isOverdue(p,t)?'Sí':'No',hp[p.key]||0,C.estHours(p),p.chg||'',p.verifBy||'',revArr().filter(r=>r.scope==='plan'&&r.ref===p.key&&openRev(r)).length]; }));
  offerFile(`planes_mejora_${CLIENT_S.toLowerCase()}_${t}.csv`, '﻿'+rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(';')).join('\r\n'), 'text/csv'); }
async function offerFile(name, txt, type){
  if(dlcap){ try{ await dlcap.save({filename:name, data:new Blob([txt],{type})}); toast('Archivo listo para guardar'); return; }catch(e){ if(e&&/declin|cancel|abort/i.test(e.code||e.message||'')) return; } }
  if(!window.claude){ try{ const u=URL.createObjectURL(new Blob([txt],{type})); const a=document.createElement('a'); a.href=u; a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(u);a.remove();},500); toast('Archivo descargado'); return; }catch(e){} }
  modal(`<h3>Copia de los datos</h3><p style="margin:0;font-size:13px">Este visor no permite descargar archivos. Copie el contenido y guárdelo como <span class="mono">${esc(name)}</span>.</p><textarea class="in mono" id="cpT" style="min-height:220px;font-size:11px" readonly>${esc(txt)}</textarea><div class="mrow"><button class="btn" data-m="no">Cerrar</button><button class="btn pri" data-m="ok">${ic('copy')}Copiar</button></div>`,
    async ()=>{ const el=$('#cpT'); try{ await navigator.clipboard.writeText(txt); toast('Copiado al portapapeles'); }catch(e){ el.focus(); el.select(); toast('Seleccionado: use Ctrl+C'); return false; } return true; });
}
function readFile(input, cb){ const f=input.files[0]; if(!f) return; if(f.size>8e6){ toast('El archivo supera 8 MB.'); input.value=''; return; }
  const r=new FileReader(); r.onload=()=>{ let j; try{ j=JSON.parse(r.result); }catch(e){ toast('No se pudo leer el archivo: no es un JSON válido.'); input.value=''; return; } input.value=''; try{ cb(j, f.name); }catch(e){ if(!(e instanceof SaveError)) toast('No se pudo procesar el archivo: '+(e.message||'formato no válido')); } }; r.readAsText(f); }
function previewSync(json, fname, pid){
  const out=$('#syncOut'); if(!isAdminOf(pid)){ toast('Solo el administrador de la plataforma sincroniza la autorización del cliente.'); return; }
  let res; try{ res=C.syncDecisions(plansArr(), json, pid); }catch(e){ out.innerHTML=`<div class="warn">${esc(e.message)}</div>`; return; }
  const pl=plat(pid), ent=pl.stages.ent||{};
  if(ent.st!=='hecho'){ out.innerHTML=`<div class="warn">El assessment de ${esc(pl.short)} no figura como entregado: registre la entrega oficial antes de las decisiones del cliente.</div>`; return; }
  const badD=[]; res.changed=res.changed.filter(c=>{ const d=c.date||today(), last=((S.plans[c.key].decHist||[]).map(h=>h.date).filter(Boolean).sort().pop());
    const why = C.D(d)>C.D(today())?'fecha futura' : ent.end&&C.D(d)<C.D(ent.end)?`anterior a la entrega (${fd(ent.end)})` : last&&C.D(d)<C.D(last)?`anterior a la última decisión (${fd(last)})` : '';
    if(why){ badD.push(`${c.code}: ${why}`); return false; } c.date=d; return true; });
  const risky=res.changed.filter(c=>c.to!=='aprobado' && !['porprog','prog'].includes(S.plans[c.key].state));
  out.innerHTML = `<div class="${res.changed.length?'warn':'okbox'}">${esc(fname)} · ${esc(pname(pid))}: ${res.matched} decisiones enlazadas, ${res.changed.length} cambian${res.unknown.length?`, ${res.unknown.length} sin plan equivalente`:''}.${!res.matched?' Revise que el archivo corresponda a esta plataforma.':''}</div>${badD.length?`<div class="warn" style="margin-top:8px">${plural(badD.length,'decisión omitida','decisiones omitidas')} por fecha no válida: ${esc(badD.join(' · '))}.</div>`:''}
    ${res.changed.length?`<table class="tbl" style="margin-top:10px"><thead><tr><th>Plan</th><th>Actual</th><th>Assessment</th></tr></thead><tbody>${res.changed.map(c=>`<tr><td><span class="code">${esc(c.code)}</span></td><td>${decPill(c.from)}</td><td>${decPill(c.to)}${risky.includes(c)?` <span class="tag tag-late">Ya en «${C.ST[S.plans[c.key].state].l}»</span>`:''}</td></tr>`).join('')}</tbody></table>
    <div class="fld" style="margin-top:8px"><label for="syR">Referencia del acta${risky.length?' y motivo':''} (obligatorio)</label><input class="in" id="syR" maxlength="200" placeholder="Ej.: Acta del comité de seguridad del 12-nov"></div>
    <button class="btn pri" id="applySync" style="margin-top:10px">${ic('check')}Aplicar ${plural(res.changed.length,'cambio')}</button>`:''}`;
  const b=$('#applySync'); if(b) b.onclick=async()=>{ const why=($('#syR').value||'').trim();
    if(why.length<6){ toast('Escriba la referencia del acta (mínimo 6 caracteres).'); $('#syR').focus(); return; }
    b.disabled=true;
    try{ for(const c of res.changed){ const q=clone(S.plans[c.key]);
      const hist=(q.decHist&&q.decHist.length)?q.decHist:(q.decDate?[{st:q.decision,date:q.decDate}]:[]);
      q.decision=c.to; q.decDate=c.date||today(); q.decRef=why; q.decHist=[...hist,{st:c.to,date:q.decDate,ref:why}];
      if(c.to!=='aprobado' && q.state==='prog') q.state='porprog';
      await wPlan(q); await log(`${pname(pid)} ${q.code}: decisión ${C.DEC[c.from].l} → ${C.DEC[c.to].l} (sincronizado con el assessment · ${why})`, q.key, pid); } }catch(e){ b.disabled=false; if(e instanceof SaveError) return; throw e; }
    toast(`${plural(res.changed.length,'decisión sincronizada','decisiones sincronizadas')}`); rerender(); };
}
/* ============================ PLANES DE LOS INGENIEROS (PlanM) · AppAdmins ============================
   Estado por solución, vista previa de cambios y sincronización (ADR-0031). Las reglas las aplica el servidor. */
const pmBase = () => `/api/v1/clientes/${encodeURIComponent(BOOT.cliente.id)}`;
const PM_ESTADO = { al_dia:'Al día', actualizable:'Hay un PlanM nuevo', sin_importar:'Solución sin importar' };
const fts = s => s ? fdy(String(s).slice(0,10)) : '—';
async function loadPlanM(){
  const out=$('#pmOut'); if(!out) return;
  let d; try{ d=await BOOT.api('GET', `${pmBase()}/planm`); }catch(e){ if(out.isConnected) out.innerHTML=`<div class="warn">${esc(e.message)}</div>`; return; }
  if(!out.isConnected) return;
  if(!d.configurada){ out.innerHTML='<div class="warn">El servidor no tiene configurada la carpeta de planes (variable APPADMINS_CARPETA_PLANES).</div>'; return; }
  const rows=d.soluciones.map(s=>{ const u=s.ultimo;
    const act = s.estado==='actualizable' ? `<button class="btn sm" data-pmver="${esc(s.plataforma)}">${ic('sync')}Ver cambios</button>`
      : (s.estado==='sin_importar' && isJefe()) ? `<button class="btn sm" data-pmimp="${esc(s.solucion)}">${ic('plus')}Importar</button>` : '';
    return `<tr><td data-l="Solución"><b>${esc(s.solucion)}</b></td><td data-l="Último PlanM">${u?`${esc(fts(u.generadoEn))} · ${esc(u.tecnico)}<br><span class="mono" style="font-size:11px;color:var(--muted)">${esc(u.archivo)}</span>`:'—'}</td><td data-l="Estado"><span class="tag${s.estado==='al_dia'?'':' tag-late'}">${esc(PM_ESTADO[s.estado]||s.estado)}</span></td><td>${act}</td></tr>`; }).join('');
  out.innerHTML = (rows?`<div class="tw"><table class="tbl lst"><thead><tr><th>Solución</th><th>Último PlanM</th><th>Estado</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty">No hay PlanM de este cliente en la carpeta.</div>')
    + (d.errores.length?`<div class="warn" style="margin-top:10px"><b>${plural(d.errores.length,'archivo con error','archivos con error')}</b> (no se usan):<ul style="margin:4px 0 0;font-size:12px">${d.errores.map(e=>`<li><span class="mono">${esc(e.archivo)}</span>: ${esc(e.error)}</li>`).join('')}</ul></div>`:'');
  out.querySelectorAll('[data-pmver]').forEach(b=>b.onclick=()=>previewPlanM(b.dataset.pmver));
  out.querySelectorAll('[data-pmimp]').forEach(b=>b.onclick=()=>importSolution(b.dataset.pmimp));
}
async function previewPlanM(pid){
  const out=$('#syncOut'); out.innerHTML='<div class="empty">Comparando con el PlanM…</div>';
  let d; try{ d=await BOOT.api('GET', `${pmBase()}/plataformas/${encodeURIComponent(pid)}/sincronizacion`); }catch(e){ out.innerHTML=`<div class="warn">${esc(e.message)}</div>`; return; }
  const c=d.cambios, pl=plat(pid);
  const sec=(t,items,fn)=> items.length?`<h4 style="margin:14px 0 6px">${t} (${items.length})</h4>${fn(items)}`:'';
  const lst = items => `<ul style="margin:0;padding-left:18px;font-size:13px">${items.map(x=>`<li><span class="code">${esc(x.code)}</span> ${esc(x.title||'')}${x.motivo?` · <i>${esc(x.motivo)}</i>`:''}${x.campos?` · ${esc(x.campos.join(', '))}`:''}${x.doneDate?` · aplicado el ${esc(fts(x.doneDate))}`:''}</li>`).join('')}</ul>`;
  const decs = items => `<div class="tw"><table class="tbl"><thead><tr><th>Aplicar</th><th>Plan</th><th>En el control</th><th>En el PlanM</th></tr></thead><tbody>${items.map(x=>`<tr><td><input type="checkbox" data-pmdec="${esc(x.code)}" ${d.puedeAplicar?'checked':'disabled'} aria-label="Aplicar la decisión de ${esc(x.code)}"></td><td><span class="code">${esc(x.code)}</span> ${esc(x.title||'')}</td><td>${decPill(x.de)}</td><td>${decPill(x.a)}${x.enCurso?` <span class="tag tag-late">Ya en «${esc(C.ST[x.estado].l)}»</span>`:''}</td></tr>`).join('')}</tbody></table></div>`;
  const total=c.nuevos.length+c.decisiones.length+c.textos.length;
  out.innerHTML = `<div class="${total?'warn':'okbox'}">${esc(pname(pid))} · <span class="mono">${esc(d.planm.archivo)}</span> (${esc(fts(d.planm.generadoEn))}, ${esc(d.planm.tecnico)}): ${plural(c.nuevos.length,'plan nuevo','planes nuevos')}, ${plural(c.decisiones.length,'decisión distinta','decisiones distintas')}, ${plural(c.textos.length,'plan con textos actualizados','planes con textos actualizados')}.</div>`
    + sec('Planes nuevos', c.nuevos, lst)
    + sec('Decisiones del cliente distintas', c.decisiones, decs)
    + sec('Textos actualizados por el ingeniero', c.textos, lst)
    + sec('Aplicados en consola según el ingeniero', c.aplicados, lst)
    + sec('Planes retirados (se informan, no se borran)', c.retirados, lst)
    + (d.puedeAplicar
      ? `${c.textos.length?`<label class="chk" style="display:flex;gap:8px;align-items:center;font-size:13px;margin-top:10px"><input type="checkbox" id="pmTxt" checked> Actualizar los textos de los planes</label>`:''}
         ${c.decisiones.length?`<div class="fld" style="margin-top:8px"><label for="pmRef">Referencia del acta o del correo del cliente (obligatoria si aplica decisiones)</label><input class="in" id="pmRef" maxlength="200" placeholder="Ej.: Acta del comité de seguridad del 12-nov"></div>`:''}
         <button class="btn pri" id="pmApply" style="margin-top:10px">${ic('check')}Aplicar</button>`
      : `<div class="warn" style="margin-top:10px">Los cambios los aplica el administrador de la plataforma${pl&&pl.admin?` (${esc(pl.admin)})`:''}.</div>`);
  const b=$('#pmApply'); if(b) b.onclick=async()=>{
    const decisiones=[...out.querySelectorAll('[data-pmdec]:checked')].map(x=>x.dataset.pmdec);
    const ref=($('#pmRef')||{value:''}).value.trim();
    if(decisiones.length && ref.length<6){ toast('Escriba la referencia del acta (mínimo 6 caracteres).'); $('#pmRef').focus(); return; }
    b.disabled=true;
    try{
      const r=await BOOT.api('POST', `${pmBase()}/plataformas/${encodeURIComponent(pid)}/sincronizacion`, {archivo:d.planm.archivo, hash:d.planm.hash, decisiones, textos:!!($('#pmTxt')&&$('#pmTxt').checked), ref});
      toast(`Sincronizado: ${plural(r.nuevos,'plan nuevo','planes nuevos')}, ${plural(r.decisiones,'decisión','decisiones')}, ${plural(r.textos,'texto actualizado','textos actualizados')}`);
      await BOOT.refrescar();
    }catch(e){ b.disabled=false; toast(e.message); }
  };
}
function importSolution(sol){
  const sel=(id,l,ns)=>`<div class="fld"><label for="${id}">${l}</label><select class="sel" id="${id}">${ns.map(n=>opt(n,'',n)).join('')}</select></div>`;
  modal(`<h3>Importar ${esc(sol)}</h3><p style="margin:0;font-size:13px">Se crea la plataforma con los planes del PlanM más reciente de ${esc(CLIENT)}. Asigne el equipo:</p>
    ${sel('imA','Analista',analysts())}${sel('imM','Administrador de la plataforma',admins())}${sel('imC','CSM',csms())}
    <div class="err" id="imErr" role="alert"></div><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Importar</button></div>`,
    async ()=>{ try{ const r=await BOOT.api('POST', `${pmBase()}/plataformas`, {solucion:sol, analyst:$('#imA').value, admin:$('#imM').value, csm:$('#imC').value});
      toast(`${sol} importada con ${plural(r.planes,'plan','planes')}`); await BOOT.refrescar(); return true; }
      catch(e){ $('#imErr').textContent=e.message; return false; } });
}

function validateImport(j){
  const e=C.validateBackup(j, null); if(e.length) return e;
  const ids=new Set();
  if(!Array.isArray(j.platforms) || !j.platforms.length || j.platforms.length>30) return ['Faltan las plataformas o superan el límite.'];
  j.platforms.forEach((p,i)=>{ const w=`Plataforma ${i+1}`; if(!p||!/^[a-z0-9]{2,12}$/.test(p.id||'')) { e.push(w+': identificador no válido'); return; } if(ids.has(p.id)) e.push(w+': repetida'); ids.add(p.id);
    if(typeof p.name!=='string'||typeof p.short!=='string'||!/^#[0-9A-Fa-f]{6}$/.test(p.color||'')) e.push(w+': nombre o color no válido');
    if(!analysts().includes(p.analyst)||!csms().includes(p.csm)||!admins().includes(p.admin)) e.push(w+': analista, administrador o CSM no pertenece al equipo');
    if(!isObj(p.stages) || C.STAGES.some(x=>!isObj(p.stages[x.k]) || !C.STAGE_ST[p.stages[x.k].st] || (p.stages[x.k].val && !C.DICT[p.stages[x.k].val]))) e.push(w+': etapas no válidas');
    if(p.official!=null && (!isObj(p.official) || !(Number.isFinite(p.official.score)&&p.official.score>=0&&p.official.score<=100) || !C.validDate(p.official.date) || typeof p.official.file!=='string' || !Array.isArray(p.official.areas) || p.official.areas.some(a=>!Array.isArray(a)||typeof a[0]!=='string'||!(Number.isFinite(a[1])&&a[1]>=0&&a[1]<=100)))) e.push(w+': resultado oficial no válido');
    if(p.planned!=null && (!isObj(p.planned) || (p.planned.start&&!C.validDate(p.planned.start)) || (p.planned.end&&!C.validDate(p.planned.end)))) e.push(w+': programación no válida');
    if(C.STAGES.some(x=>isObj(p.stages&&p.stages[x.k]) && ['start','end','valDate'].some(k=>p.stages[x.k][k]!=null && !C.validDate(p.stages[x.k][k])))) e.push(w+': fechas de etapa no válidas');
    if(p.qa!=null && (!isObj(p.qa) || Object.values(p.qa).some(v=>!isObj(v)||!C.DICT[v.st]))) e.push(w+': control de calidad no válido'); });
  j.plans.forEach((p,i)=>{ if(!ids.has(p.platform)) e.push(`Plan ${i+1}: plataforma inexistente`); else if(!String(p.key).startsWith(p.platform+':')) e.push(`Plan ${i+1}: clave y plataforma no coinciden`); });
  j.acts.forEach((a,i)=>{ if(!ids.has(a.platform)) e.push(`Actividad ${i+1}: plataforma inexistente`); });
  if(j.reviews!=null){ if(!Array.isArray(j.reviews)) e.push('Revisiones no válidas'); else j.reviews.forEach((r,i)=>{ const w=`Revisión ${i+1}`; if(!r||!/^[A-Za-z0-9_-]{2,40}$/.test(r.id||'')) e.push(w+': identificador no válido'); else if(!ids.has(r.platform)||!C.DICT[r.dict]||!['general','etapa','plan'].includes(r.scope)||!C.validDate(r.date)||typeof r.obs!=='string'||!['abierta','cerrada'].includes(r.status)) e.push(w+': datos no válidos'); else if(r.due!=null&&!C.validDate(r.due)) e.push(w+': fecha de compromiso no válida'); }); }
  return e.slice(0,12);
}
function importBackup(json){
  const errs=validateImport(json);
  if(errs.length){ modal(`<h3>Copia rechazada</h3><p style="margin:0">No se importó nada. La copia tiene datos no válidos:</p><ul style="margin:0;font-size:13px">${errs.map(e=>`<li>${esc(e)}</li>`).join('')}</ul><div class="mrow"><button class="btn" data-m="no">Cerrar</button><button class="btn pri" data-m="ok">Entendido</button></div>`, async()=>true); return; }
  const audit=(Array.isArray(json.audit)?json.audit:[]).filter(a=>a&&/^[A-Za-z0-9_-]{2,40}$/.test(a.id||'')&&typeof a.what==='string'&&typeof a.ts==='string').map(a=>({id:a.id,ts:a.ts,by:String(a.by||''),what:a.what.slice(0,400),ref:typeof a.ref==='string'?a.ref:null,platform:typeof a.platform==='string'?a.platform:null}));
  const m=isObj(json.meta)?json.meta:{}; const meta={mode:m.mode==='demo'?'demo':'oficial', cutoff:C.validDate(m.cutoff)?m.cutoff:'', alloc:Object.fromEntries(Object.entries(isObj(m.alloc)?m.alloc:{}).filter(([k,v])=>team().includes(k)&&Number.isFinite(v)&&v>=5&&v<=100))};
  modal(`<h3>Importar copia</h3><p style="margin:0">Se reemplazarán los datos actuales por ${json.platforms.length} plataformas, ${json.plans.length} planes, ${(json.reviews||[]).length} revisiones y ${json.acts.length} actividades exportados el ${esc(String(json.exportedAt||'').slice(0,10))}.</p><div class="mrow"><button class="btn" data-m="no">Cancelar</button><button class="btn pri" data-m="ok">Reemplazar</button></div>`,
  async ()=>{ await replaceAll({platforms:json.platforms, plans:json.plans, reviews:json.reviews||[], acts:json.acts, audit, meta}); await log(`Copia importada (${json.plans.length} planes, ${json.acts.length} actividades)`); toast('Copia importada'); rerender(); return true; });
}

/* ============================ GUÍA ============================ */
function vAyuda(){
  const tbl = USERS.filter(u=>u.role!=='jefe').length;
  return ph('Administración · Guía','Guía y metodología','Cómo se controla cada assessment y cada plan de mejora, quién hace qué y cómo se calcula cada indicador.') +
  `<div class="grid g2"><div class="card"><div class="card-b prose">
    <h4>Roles y separación de funciones</h4>
    <p><b>Analista</b> (hace el assessment): completa las etapas de planeación, levantamiento, análisis, planes de mejora y ejecución; programa los planes autorizados, registra el número de cambio del cliente, marca los pasos y los deja en «Aplicado»; responde las observaciones; registra sus horas.</p>
    <p><b>Administrador de la plataforma</b> (aprueba): se reúne con el cliente, registra su autorización por plan (acta con fecha y referencia), puede programar y aplicar los planes, da la <b>aprobación final</b> de cada plan aplicado tras verificarlo en consola y lleva el cierre con el cliente. No necesita a la CSM para autorizar ni aprobar.</p>
    <p><b>CSM</b> (seguimiento al assessment): valida con dictamen cada etapa del analista, lleva el control de calidad, registra la entrega oficial y hace seguimiento con observaciones y fechas de compromiso. No modifica los planes.</p>
    <p><b>Jefatura</b>: supervisa todo, cambia asignaciones y dedicación, importa copias y puede actuar en cualquier rol. Quien aplica un cambio no puede darle la aprobación final: si el administrador lo aplicó, lo aprueba la jefatura.</p>
    <p>Asignación vigente: ${platsArr().map(p=>`${esc(p.short)}: ${esc(p.analyst)} · ${esc(p.admin)} · CSM ${esc(p.csm)}`).join('; ')}.</p>
    <h4>Rutina recomendada</h4><ol>
      <li><b>Analista, a diario</b>: registre las horas en la Bitácora, marque pasos y responda observaciones en «Revisiones y aprobaciones › Mis pendientes».</li>
      <li><b>Administrador, después de cada reunión con el cliente</b>: registre la autorización y apruebe los planes aplicados («Revisiones › Mis pendientes»).</li><li><b>CSM, dos veces por semana</b>: etapas por validar, control de calidad y observaciones por cerrar.</li>
      <li><b>Jefatura, cada viernes</b>: revise el Informe de jefatura, las observaciones vencidas y las decisiones críticas pendientes; copie el resumen para el comité.</li></ol>
    <h4>Reglas de control (no se pueden saltar)</h4><ul>
      <li>Una etapa del assessment no inicia sin completar la anterior; una no conformidad bloquea la siguiente.</li>
      <li>La entrega oficial exige el control de calidad conforme (8 criterios de la metodología Interlan).</li>
      <li>Solo los planes <b>autorizados</b> por el cliente se programan y ejecutan; la autorización la registra el administrador con fecha y referencia del acta.</li>
      <li>Programar exige responsable y fechas; ejecutar, número de control de cambios; aplicar, todos los pasos; aprobar (verificado), evidencia del administrador.</li>
      <li>Revertir guarda el ciclo anterior: el avance ya reportado no se reescribe y se exige un nuevo cambio.</li>
      <li>El cierre exige todos los aprobados verificados y ninguna observación abierta.</li></ul>
    <h4>Origen de los datos</h4><p>Las plataformas y los planes de cada cliente vienen de los archivos <span class="mono">PlanM</span> que guardan los ingenieros con AppAssessmentsIngenieros en la carpeta de SharePoint. El seguimiento (etapas, control de calidad, revisiones, estados, horas) se guarda en el servidor de AppAdmins y lo ve todo el equipo. Cada cambio queda en el historial y en la bitácora del servidor.</p>
  </div></div>
  <div class="card"><div class="card-h"><h3>Ciclo del assessment</h3></div><div class="card-b"><div class="timeline">${C.STAGES.map((x,i)=>`<div class="tl" style="grid-template-columns:40px minmax(0,1fr)"><span class="tl-n">${i+1}</span><div><b>${x.l}</b><p>${x.d} · ${x.who==='csm'?'CSM':'analista, valida la CSM'}</p></div></div>`).join('')}</div>
    <h4 style="margin:16px 0 8px">Control de calidad CSM</h4><ol style="margin:0;padding-left:18px;font-size:13px;color:var(--ink-2)">${C.QA_ITEMS.map(([,l])=>`<li>${l}</li>`).join('')}</ol></div></div></div>
  <div class="card mt"><div class="card-h"><h3>Cómo se calculan los indicadores</h3></div><div class="card-b"><dl class="def">
    <dt>Alcance</dt><dd>Solo planes con decisión «Aprobado». Pendientes, diferidos y rechazados no cuentan en avance ni cronograma.</dd>
    <dt>Peso</dt><dd>Prioridad del assessment: crítica 10, alta 6, media 3, baja 1.</dd>
    <dt>Avance de un plan</dt><dd>Pasos completados ÷ pasos totales. Verificado = 100 %; Revertido = 0 %.</dd>
    <dt>Avance ganado / programado</dt><dd>Σ (peso × avance) ÷ Σ peso, frente a Σ (peso × fracción hábil transcurrida de la ventana) ÷ Σ peso.</dd>
    <dt>SPI</dt><dd>Avance ganado ÷ programado. 1,00 = al día.</dd>
    <dt>Eficiencia (CPI)</dt><dd>Horas estimadas × avance ÷ horas reales (estimación por esfuerzo: bajo 12 h, medio 32 h, alto 60 h). Las horas de planes revertidos son reproceso.</dd>
    <dt>Semáforo de plataforma</dt><dd>Rojo: planes vencidos o revertidos, observaciones vencidas, no conformidad abierta o assessment fuera de su ventana. Amarillo: observaciones abiertas, etapa con observación, decisiones del cliente pendientes tras la entrega, SPI &lt; 0,90, planes por verificar o con datos por completar. Verde: en control. Gris: por iniciar.</dd>
    <dt>Observación vencida</dt><dd>Observación abierta cuya fecha de compromiso es anterior a la fecha de corte.</dd>
    <dt>Sin actividad</dt><dd>Plan programado o en ejecución, ya iniciado, sin registros en ${C.STALE_DAYS} días.</dd>
  </dl></div></div>`;
}

/* ============================ MODAL Y EVENTOS ============================ */
function trapFocus(root, e){ if(e.key!=='Tab') return; const f=[...root.querySelectorAll('button:not([disabled]),[href],input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent!==null);
  if(!f.length) return; const a=f[0], z=f[f.length-1]; if(e.shiftKey && document.activeElement===a){ e.preventDefault(); z.focus(); } else if(!e.shiftKey && document.activeElement===z){ e.preventDefault(); a.focus(); } else if(!root.contains(document.activeElement)){ e.preventDefault(); a.focus(); } }
function modal(html, onOk){
  const opener=document.activeElement;
  const bg=document.createElement('div'); bg.className='modal-bg'; bg.innerHTML=`<div class="card modal" role="dialog" aria-modal="true">${html}</div>`; document.body.appendChild(bg);
  const close=()=>{ bg.remove(); document.removeEventListener('keydown',esc_,true); if(ui.pending && !document.querySelector('.modal-bg')) rerender(); if(opener&&opener.isConnected) opener.focus(); };
  const esc_=e=>{ if(e.key==='Escape'){ e.stopPropagation(); close(); } else trapFocus(bg,e); }; document.addEventListener('keydown',esc_,true);
  bg.addEventListener('click',e=>{ if(e.target===bg) close(); });
  bg.querySelector('[data-m="no"]').onclick=close;
  const ok=bg.querySelector('[data-m="ok"]'); ok.onclick=async()=>{ ok.disabled=true; let r=false; try{ r=await onOk(ok); }catch(e){ if(!(e instanceof SaveError)){ console.error(e); toast('No se pudo completar la acción.'); } r=false; } ok.disabled=false; if(r!==false) close(); };
  const f=bg.querySelector('input:not([readonly]):not([disabled]),select:not([disabled]),textarea'); if(f) f.focus();
}
const safe = fn => async (...a) => { try{ await fn(...a); }catch(e){ if(!(e instanceof SaveError)){ console.error(e); toast('No se pudo completar la acción.'); } } };
function bindView(){
  const m=$('#main');
  m.querySelectorAll('[data-open]').forEach(el=>{ el.addEventListener('click',e=>{ e.stopPropagation(); openPlan(el.dataset.open); }); if(el.tagName==='TR') el.addEventListener('keydown',e=>{ if(e.key==='Enter') openPlan(el.dataset.open); }); });
  m.querySelectorAll('[data-plat]').forEach(el=>{ const f=()=>{ ui.pid=el.dataset.plat; ui.ptab=el.dataset.ptab||'assessment'; go('plataforma'); }; el.addEventListener('click',f); if(el.tagName==='TR') el.addEventListener('keydown',e=>{ if(e.key==='Enter') f(); }); });
  m.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
  m.querySelectorAll('[data-ptab]:not([data-plat])').forEach(b=>b.onclick=()=>{ ui.ptab=b.dataset.ptab; render(); });
  m.querySelectorAll('[data-act="newact"]').forEach(b=>b.onclick=()=>actForm(null,b.dataset.plan,b.dataset.pid));
  m.querySelectorAll('[data-act="newrev"]').forEach(b=>b.onclick=()=>revForm(b.dataset.pid||ui.pid,b.dataset.ref));
  m.querySelectorAll('[data-act="newplan"]').forEach(b=>b.onclick=()=>planForm(ui.pid));
  m.querySelectorAll('[data-act="decide"]').forEach(b=>b.onclick=()=>decideForm(ui.pid));
  m.querySelectorAll('[data-eact]').forEach(b=>b.onclick=()=>actForm(S.acts[b.dataset.eact]));
  m.querySelectorAll('[data-dact]').forEach(b=>b.onclick=()=>delAct(b.dataset.dact));
  m.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>stageMove(ui.pid,b.dataset.stage,b.dataset.to));
  m.querySelectorAll('[data-sval]').forEach(b=>b.onclick=()=>stageValidate(ui.pid,b.dataset.sval));
  m.querySelectorAll('[data-qa]').forEach(b=>b.onclick=safe(()=>qaSet(ui.pid,b.dataset.qa,b.dataset.d)));
  bindRevButtons(m);
  m.querySelectorAll('[data-act="clearf"]').forEach(b=>b.onclick=()=>{ ui.f=F0(); render(); });
  m.querySelectorAll('[data-f]').forEach(s=>s.onchange=()=>{ ui.f[s.dataset.f]=s.value; render(); });
  const fq=$('#fq'); if(fq){ fq.oninput=()=>{ ui.f.q=fq.value; clearTimeout(fq._t); fq._t=setTimeout(()=>{ const pos=fq.selectionStart; render(); const n=$('#fq'); n.focus(); n.setSelectionRange(pos,pos); },220); }; }
  const sel=(id,fn)=>{ const e=$(id); if(e) e.onchange=()=>fn(e.value); };
  sel('#pSel',v=>{ ui.pid=v; go('plataforma'); }); sel('#rqSel',v=>{ ui.rq=v; render(); }); sel('#kSel',v=>{ ui.kplat=v; render(); }); sel('#gSel',v=>{ ui.gplat=v; render(); });
  sel('#pfil',v=>{ ui.person=v; render(); }); sel('#per',v=>{ ui.period=v; render(); });
  m.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{ ui.day=b.dataset.day; render(); });
  const dp=$('#dpick'); if(dp) dp.onchange=()=>{ if(C.validDate(dp.value)){ ui.day=C.D(dp.value)>C.D(today())?today():dp.value; render(); } };
  const q=s=>m.querySelector(s);
  if(q('[data-act="copyexec"]')) q('[data-act="copyexec"]').onclick=async()=>{ const x=execData(); const txt=`Control de planes de mejora · ${CLIENT} · corte ${fdy(x.t)}\n\n${x.lines.map(l=>'• '+l).join('\n')}${x.pendCrit.length?`\n\nDecisiones críticas pendientes:\n${x.pendCrit.map(p=>`• ${pname(p.platform)} ${p.code} ${p.title}`).join('\n')}`:''}`;
    try{ await navigator.clipboard.writeText(txt); toast('Resumen copiado: péguelo en el correo o el chat'); }catch(e){ offerFile('resumen_jefatura.txt',txt,'text/plain'); } };
  if(q('[data-act="export"]')) q('[data-act="export"]').onclick=exportData;
  m.querySelectorAll('[data-act="exportcsv"]').forEach(b=>b.onclick=exportCsv);
  if($('#pmOut')) loadPlanM();
  const fi=$('#fImp'); if(fi) fi.onchange=()=>readFile(fi,j=>importBackup(j));
  const plF=$('#plF'); if(plF) plF.onsubmit=safe(async e=>{ e.preventDefault(); const s=$('#plS').value||null, en=$('#plE').value||null, n=$('#plN').value.trim();
    if((s&&!C.validDate(s))||(en&&!C.validDate(en))||(s&&en&&C.D(en)<C.D(s))){ $('#plErr').textContent='Fechas no válidas: la entrega debe ser posterior al inicio.'; return; }
    const q2=clone(plat(ui.pid)); q2.planned={start:s,end:en}; q2.notes=n; await wPlat(q2); await log(`${q2.short}: programación del assessment ${s?fd(s):'—'} – ${en?fd(en):'—'}`, null, ui.pid); toast('Programación guardada'); rerender(); });
  const asF=$('#asF'); if(asF) asF.onsubmit=safe(async e=>{ e.preventDefault(); needJefe(); const re=$('#asR').checked; const ch=[];
    for(const p of platsArr()){ const a=asF.querySelector(`[data-asa="${p.id}"]`).value, c=asF.querySelector(`[data-asc="${p.id}"]`).value, m=asF.querySelector(`[data-asm="${p.id}"]`).value; if(a!==p.analyst||c!==p.csm||m!==p.admin) ch.push({p,a,c,m}); }
    if(!ch.length){ toast('No hay cambios de asignación.'); return; }
    for(const x of ch){ const q2=clone(x.p); const old=q2.analyst; q2.analyst=x.a; q2.csm=x.c; q2.admin=x.m; await put('platforms', q2.id, q2);
      if(re && old!==x.a) for(const pl of plansOf(q2.id).filter(pl=>pl.owner===old && !['verif'].includes(pl.state))){ const q3=clone(pl); q3.owner=x.a; await put('plans', q3.key, q3); }
      await log(`${q2.short}: asignación ${old} → ${x.a} (analista)${x.p.csm!==x.c?`, ${x.p.csm} → ${x.c} (CSM)`:''}${x.p.admin!==x.m?`, ${x.p.admin} → ${x.m} (administrador)`:''}`, null, q2.id); }
    toast('Asignaciones guardadas'); rerender(); });
  const alF=$('#alF'); if(alF) alF.onsubmit=safe(async e=>{ e.preventDefault(); const al={}; let bad=false;
    alF.querySelectorAll('[data-n]').forEach(i=>{ const v=Math.round(+i.value); if(!(v>=5&&v<=100)) bad=true; al[i.dataset.n]=v; });
    const cut=$('#cut').value; if(bad){ toast('La dedicación debe estar entre 5 % y 100 %.'); return; } if(cut && !C.validDate(cut)){ toast('Fecha de corte no válida.'); return; }
    const lr=latestRecord(); if(cut && lr && C.D(cut)<C.D(lr)){ toast(`La fecha de corte no puede ser anterior al último registro (${fdy(lr)}): los indicadores mezclarían datos posteriores.`); return; }
    await wMeta({...S.meta, alloc:al, cutoff:cut}); await log(`Configuración actualizada: dedicación y fecha de corte${cut?' '+cut:' (hoy)'}`); toast('Configuración guardada'); rerender(); });
  const kan=$('#kan'); if(kan){
    let dragKey=null;
    kan.querySelectorAll('[data-card]').forEach(c=>{ c.addEventListener('dragstart',e=>{ dragKey=c.dataset.card; c.classList.add('dragging'); e.dataTransfer.setData('text/plain',dragKey); e.dataTransfer.effectAllowed='move';
        const p=S.plans[dragKey]; kan.querySelectorAll('[data-col]').forEach(col=>{ const to=col.dataset.col; if(to!==p.state) col.classList.add(C.canMove(p,to,{evidence:'x',reason:'x',role:isAdminOf(p.platform)?'admin':role()}).ok?'can':'cannot'); }); });
      c.addEventListener('dragend',()=>{ c.classList.remove('dragging'); kan.querySelectorAll('[data-col]').forEach(col=>col.classList.remove('can','cannot','drop')); }); });
    kan.querySelectorAll('[data-col]').forEach(col=>{ col.addEventListener('dragover',e=>{ e.preventDefault(); col.classList.add('drop'); }); col.addEventListener('dragleave',()=>col.classList.remove('drop'));
      col.addEventListener('drop',e=>{ e.preventDefault(); col.classList.remove('drop'); const k=e.dataTransfer.getData('text/plain')||dragKey; if(k && S.plans[k] && S.plans[k].state!==col.dataset.col) safe(moveState)(k,col.dataset.col); }); });
  }
}
document.addEventListener('keydown',e=>{ const d=$('.drawer-bg'); if(!d || $('.modal-bg')) return; if(e.key==='Escape') closePlan(); else trapFocus(d,e); });

/* ============================ ARRANQUE ============================ */
VIEWS = { portafolio:vPortafolio, plataforma:vPlataforma, planes:vPlanes, revisiones:vRevisiones, tablero:vTablero, cronograma:vGantt, bitacora:vBitacora, dedicacion:vDedicacion, gerencia:vGerencia, datos:vDatos, ayuda:vAyuda };
function routeFromHash(h){ if(!h) return null; const [v,pid]=h.split('/'); if(!VIEWS[v]) return null; return {v,pid:pid&&S.platforms[pid]?pid:null}; }
async function boot(){ try{ await bootInner(); }catch(e){ console.error(e); ui.ready=true; recovery(e); } }
async function bootInner(){
  shell();
  $('#main').innerHTML = '<div class="empty" style="padding:60px 0">Cargando el control de planes…</div>';
  const shared = await connectShared();
  if(!shared){ ui.ready=true; $('#main').innerHTML = ph('Seguimiento','Sin conexión con el servidor','No se pudieron cargar los datos del equipo. Recargue la página.'); return; }
  if(!Object.keys(S.platforms).length){
    $('#main').innerHTML = ph('Seguimiento','Este cliente aún no tiene plataformas','Las plataformas y los planes se crean al importar los PlanM del cliente.') + `<div class="card"><div class="card-b"><p style="margin:0">${isJefe()?'Importe los PlanM del cliente para comenzar.':'Pida a la jefatura que importe los PlanM del cliente.'}</p></div></div>`;
    ui.ready=true; return;
  }
  ui.ready=true;
  const bad=validateImport({app:'interlan-seguimiento-planes',platforms:platsArr(),plans:plansArr(),acts:actsArr(),reviews:revArr()});
  if(bad.length){ try{ $('#nav').innerHTML=navHtml(); }catch(e){} recovery(new Error(bad.join(' · '))); return; }
  let r=routeFromHash(location.hash.slice(1)); if(!r){ try{ r=routeFromHash(localStorage.getItem(APP_KEY+'-view')); }catch(e){} }
  if(!r) r={v: isJefe()?'gerencia':'portafolio'};
  if(r.pid) ui.pid=r.pid;
  if(isJefe()) ui.rq='team';
  if(!ui.pid) ui.pid = myPlats()[0] || (platsArr()[0]||{}).id;
  go(r.v);
}
window.addEventListener('hashchange',()=>{ const r=routeFromHash(location.hash.slice(1)); if(ui.ready && r && (r.v!==ui.view || (r.pid && r.pid!==ui.pid))){ if(r.pid) ui.pid=r.pid; go(r.v); } });
window.addEventListener('unhandledrejection', e=>{ if(e.reason instanceof SaveError) e.preventDefault(); });
(function init(){
  try{ const th=localStorage.getItem(APP_KEY+'-theme'); if(th) document.documentElement.dataset.theme=th; }catch(e){}
  ui.user = {...BOOT.usuario};
  boot();
})();
