/* =========================================================================
   AppAssessmentsIngenieros · almacenamiento en el navegador
   - Plan activo, técnico recordado, tema y modo edición: localStorage.
   - Respaldos automáticos: las últimas 3 copias antes de reemplazar el plan (ADR-0018).
   - Carpeta de SharePoint: el "handle" del directorio se guarda en IndexedDB (ADR-0015).
   ========================================================================= */
'use strict';

const CLAVE = 'apptec-planm-v1';
const CLAVE_TECNICO = CLAVE + '-tecnico';
const CLAVE_RESPALDOS = CLAVE + '-respaldos';
const CLAVE_TEMA = CLAVE + '-tema';
const CLAVE_EDICION = CLAVE + '-edicion';
const CLAVE_UI = CLAVE + '-ui';
const CLAVE_ASISTENTE = CLAVE + '-asistente';  // borrador del asistente "Nuevo assessment" (ADR-0037)
const MAX_RESPALDOS = 3;

const Almacen = {
  leer(clave, porDefecto = null) {
    try { const v = localStorage.getItem(clave); return v == null ? porDefecto : JSON.parse(v); } catch (e) { return porDefecto; }
  },
  escribir(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); return true; } catch (e) { return false; }
  },
  cargarPlan() {
    const d = this.leer(CLAVE);
    return d && d.schema === 1 && d.plan && Array.isArray(d.plan.planes) ? d.plan : null;
  },
  guardarPlan(plan) { return this.escribir(CLAVE, { schema: 1, plan }); },
  /* Guarda una copia del plan actual antes de reemplazarlo o cerrarlo */
  respaldar(plan, motivo) {
    if (!plan) return;
    const L = this.leer(CLAVE_RESPALDOS, []);
    L.unshift({ fecha: new Date().toISOString(), motivo, plan });
    this.escribir(CLAVE_RESPALDOS, L.slice(0, MAX_RESPALDOS));
  },
  respaldos() { return this.leer(CLAVE_RESPALDOS, []); },
  tecnico() { return this.leer(CLAVE_TECNICO, ''); },
  recordarTecnico(n) { this.escribir(CLAVE_TECNICO, n); }
};

/* ---------- IndexedDB: carpeta elegida ---------- */
const BD_NOMBRE = 'apptec-planm', BD_TABLA = 'handles', BD_CLAVE = 'carpeta';
function abrirBD() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BD_NOMBRE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(BD_TABLA);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}
async function bdOperar(modo, fn) {
  const bd = await abrirBD();
  return new Promise((ok, mal) => {
    const tx = bd.transaction(BD_TABLA, modo), st = tx.objectStore(BD_TABLA), r = fn(st);
    tx.oncomplete = () => { bd.close(); ok(r && r.result); };
    tx.onerror = () => { bd.close(); mal(tx.error); };
  });
}
const Carpeta = {
  async obtener() { try { return (await bdOperar('readonly', st => st.get(BD_CLAVE))) || null; } catch (e) { return null; } },
  async guardar(h) { await bdOperar('readwrite', st => st.put(h, BD_CLAVE)); },
  async olvidar() { await bdOperar('readwrite', st => st.delete(BD_CLAVE)); }
};
