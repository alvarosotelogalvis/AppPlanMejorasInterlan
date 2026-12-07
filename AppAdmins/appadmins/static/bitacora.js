/* Consulta de la bitácora (permiso auditoria.ver). */
'use strict';
(() => {
  const { api, mensaje, esc } = window.AA;
  const $ = s => document.querySelector(s);
  let pagina = 1, paginas = 1;

  const filtros = () => {
    const p = new URLSearchParams();
    ['desde', 'hasta', 'usuario', 'accion', 'ref'].forEach(k => { const v = $('#fFiltros').elements[k].value.trim(); if (v) p.set(k, v); });
    return p;
  };

  function detalle(txt) {
    if (!txt) return '';
    let bonito = txt;
    try { bonito = JSON.stringify(JSON.parse(txt), null, 2); } catch (e) { /* texto plano */ }
    return `<details><summary>Ver detalle</summary><pre>${esc(bonito)}</pre></details>`;
  }

  async function cargar() {
    const p = filtros(); p.set('pagina', String(pagina));
    $('#csv').href = '/api/v1/bitacora?' + (() => { const q = filtros(); q.set('formato', 'csv'); return q.toString(); })();
    const res = await api('GET', '/api/v1/bitacora?' + p.toString());
    if (res.status !== 200) { $('#resultado').innerHTML = `<div class="aviso error">${esc(mensaje(res))}</div>`; return; }
    const d = res.datos.data;
    paginas = d.paginas;
    const sel = $('#bAccion');
    if (sel.options.length === 1) sel.insertAdjacentHTML('beforeend', d.acciones.map(a => `<option>${esc(a)}</option>`).join(''));
    $('#resultado').innerHTML = d.filas.length
      ? `<table class="bitacora"><thead><tr><th>Fecha (UTC)</th><th>Usuario</th><th>Acción</th><th>Referencia</th><th>IP</th><th>Detalle</th></tr></thead><tbody>${
        d.filas.map(f => `<tr><td>${esc(f.ts.replace('T', ' ').replace('Z', ''))}</td><td>${esc(f.usuario || '—')}</td><td><code>${esc(f.accion)}</code></td><td>${esc(f.ref || '')}</td><td>${esc(f.ip || '')}</td><td>${detalle(f.detalle)}</td></tr>`).join('')
      }</tbody></table>`
      : '<p class="nota">No hay registros con esos filtros.</p>';
    $('#pag').textContent = `Página ${d.pagina} de ${d.paginas} · ${d.total} registros`;
    $('#ant').disabled = d.pagina <= 1;
    $('#sig').disabled = d.pagina >= d.paginas;
  }

  $('#fFiltros').addEventListener('submit', ev => { ev.preventDefault(); pagina = 1; cargar(); });
  $('#ant').addEventListener('click', () => { if (pagina > 1) { pagina--; cargar(); } });
  $('#sig').addEventListener('click', () => { if (pagina < paginas) { pagina++; cargar(); } });
  cargar().catch(() => { $('#resultado').innerHTML = '<div class="aviso error">No hay conexión con el servidor.</div>'; });
})();
