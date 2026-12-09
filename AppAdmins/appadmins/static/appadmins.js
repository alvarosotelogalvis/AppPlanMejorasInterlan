/* Páginas propias de AppAdmins: entrada con código y salida. Sin scripts en línea (CSP). */
'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const csrf = () => document.querySelector('meta[name="csrf-token"]').content;

  async function api(metodo, ruta, cuerpo) {
    const r = await fetch(ruta, {
      method: metodo,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf() },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    let datos = null;
    try { datos = await r.json(); } catch (e) { datos = null; }
    return { status: r.status, datos };
  }

  function aviso(msg, esError) {
    const a = $('#aviso');
    if (!a) return;
    a.textContent = msg;
    a.className = 'aviso' + (esError ? ' error' : '');
    a.hidden = !msg;
  }

  const mensaje = res => (res.datos && res.datos.error && res.datos.error.mensaje) ||
    (res.datos && res.datos.data && res.datos.data.mensaje) || 'No se pudo completar. Intenta de nuevo.';

  async function pedirCodigo(boton) {
    const usuario = $('#usuario').value.trim();
    if (!usuario) { aviso('Escribe tu usuario de correo.', true); $('#usuario').focus(); return; }
    boton.disabled = true;
    try {
      const res = await api('POST', '/api/v1/codigos-acceso', { usuario });
      if (res.status === 202) {
        aviso(mensaje(res), false);
        $('#fCodigo').hidden = false;
        $('#codigo').value = '';
        $('#codigo').focus();
      } else {
        aviso(mensaje(res), true);
      }
    } catch (e) {
      aviso('No hay conexión con el servidor.', true);
    } finally {
      boton.disabled = false;
    }
  }

  const fU = $('#fUsuario');
  if (fU && $('#fCodigo')) {
    // El dominio se muestra fijo; si la persona escribe el correo completo, se oculta.
    const dom = $('#dominio');
    if (dom) $('#usuario').addEventListener('input', ev => { dom.hidden = ev.target.value.includes('@'); });
    fU.addEventListener('submit', ev => { ev.preventDefault(); pedirCodigo(fU.querySelector('button')); });
    $('#otroCodigo').addEventListener('click', ev => pedirCodigo(ev.currentTarget));
    $('#fCodigo').addEventListener('submit', async ev => {
      ev.preventDefault();
      const boton = ev.currentTarget.querySelector('button[type="submit"]');
      boton.disabled = true;
      try {
        const res = await api('POST', '/api/v1/sesiones', { usuario: $('#usuario').value.trim(), codigo: $('#codigo').value });
        if (res.status === 200) { location.replace('/'); return; }
        aviso(mensaje(res), true);
        $('#codigo').select();
      } catch (e) {
        aviso('No hay conexión con el servidor.', true);
      } finally {
        boton.disabled = false;
      }
    });
  }

  // Clientes nuevos de la carpeta de planes (solo la jefatura)
  document.querySelectorAll('form.nuevo').forEach(f => {
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const out = f.querySelector('.aviso');
      const mostrar = (msg, esError) => { out.textContent = msg; out.className = 'aviso' + (esError ? ' error' : ''); out.hidden = !msg; };
      const plataformas = [...f.querySelectorAll('tr[data-solucion]')].map(tr => ({
        solucion: tr.dataset.solucion,
        analyst: tr.querySelector('[name="analyst"]').value,
        admin: tr.querySelector('[name="admin"]').value,
        csm: tr.querySelector('[name="csm"]').value,
      }));
      const incompleta = plataformas.find(p => !p.analyst || !p.admin || !p.csm);
      if (incompleta) { mostrar(`Asigna analista, administrador y CSM a ${incompleta.solucion}.`, true); return; }
      const boton = f.querySelector('button[type="submit"]');
      boton.disabled = true;
      try {
        const res = await api('POST', '/api/v1/clientes', {
          clave: f.dataset.clave, nombre: f.querySelector('[name="nombre"]').value.trim(),
          corto: f.querySelector('[name="corto"]').value.trim(), plataformas,
        });
        if (res.status === 201) { location.assign('/clientes/' + encodeURIComponent(res.datos.data.id)); return; }
        mostrar(mensaje(res), true);
      } catch (e) {
        mostrar('No hay conexión con el servidor.', true);
      } finally {
        boton.disabled = false;
      }
    });
  });

  // Ayudas para las páginas de usuarios y bitácora
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.AA = { api, mensaje, esc };

  const salir = $('#salir');
  if (salir) {
    salir.addEventListener('click', async () => {
      salir.disabled = true;
      try { await api('DELETE', '/api/v1/sesiones/actual'); } finally { location.replace('/entrar'); }
    });
  }
})();
