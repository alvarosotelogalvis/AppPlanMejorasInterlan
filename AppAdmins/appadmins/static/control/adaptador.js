/* AppAdmins · arranque de la vista Control y adaptador `db` contra la API (ADR-0031).

   La vista guarda con  db.doc('<colección>/<id>').set(v) / .delete()  y escucha con
   db.collection(c).onSnapshot(fn)  y  db.doc('meta/settings').onSnapshot(fn).
   Aquí esas llamadas van a  /api/v1/clientes/<cliente>/control  y los cambios del equipo
   llegan consultando cada 15 s (y al volver a la pestaña). El servidor vuelve a comprobar
   todas las reglas por rol; las del navegador son solo para la experiencia de uso. */
'use strict';
(function () {
  const arranque = JSON.parse(document.getElementById('arranque').textContent);
  const BASE = '/api/v1/clientes/' + encodeURIComponent(arranque.cliente.id) + '/control';
  const COLECCIONES = ['platforms', 'plans', 'reviews', 'acts', 'audit'];
  const INTERVALO_MS = 15000;

  let csrf = arranque.csrf;
  let etag = null;
  let datos = null;                 // { platforms: {id: doc}, …, meta: {…} | null }
  const oyentes = {};               // colección → [fn]
  const oyentesMeta = [];
  let pendiente = null;             // consulta en curso

  function aSesionVencida() { location.replace('/entrar'); }

  async function pedir(metodo, ruta, cuerpo, cabeceras) {
    const r = await fetch(ruta, {
      method: metodo,
      credentials: 'same-origin',
      headers: Object.assign({ 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, cabeceras || {}),
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    if (r.status === 401) { aSesionVencida(); throw Object.assign(new Error('Sesión vencida'), { code: 'unauthenticated' }); }
    return r;
  }

  async function errorDe(r) {
    let msg = 'No se pudo guardar el cambio.';
    try { const j = await r.json(); if (j && j.error && j.error.mensaje) msg = j.error.mensaje; } catch (e) { /* sin cuerpo */ }
    const code = r.status === 403 ? 'permission_denied' : r.status === 413 ? 'quota_exceeded' : r.status === 409 ? 'aborted' : 'unknown';
    return Object.assign(new Error(msg), { code, serverMsg: msg, status: r.status });
  }

  const instantanea = col => ({
    docs: Object.entries(datos[col] || {}).map(([id, v]) => ({ id, data: () => v })),
  });
  const instantaneaMeta = () => ({ exists: !!datos.meta, data: () => datos.meta || {} });

  function avisar() {
    COLECCIONES.forEach(col => (oyentes[col] || []).forEach(fn => { try { fn(instantanea(col)); } catch (e) { console.error(e); } }));
    oyentesMeta.forEach(fn => { try { fn(instantaneaMeta()); } catch (e) { console.error(e); } });
  }

  async function consultar() {
    if (pendiente) return pendiente;
    pendiente = (async () => {
      try {
        const r = await pedir('GET', BASE, undefined, etag ? { 'If-None-Match': etag } : {});
        if (r.status === 304) return;
        if (!r.ok) throw await errorDe(r);
        const j = await r.json();
        etag = r.headers.get('ETag');
        const d = j.data;
        datos = { meta: d.meta };
        COLECCIONES.forEach(col => { datos[col] = d[col] || {}; });
        avisar();
      } finally {
        pendiente = null;
      }
    })();
    return pendiente;
  }

  function ruta(path) {
    const [col, id] = String(path).split('/');
    if (!col || !id || (col !== 'meta' && !COLECCIONES.includes(col))) throw new Error('Ruta no válida: ' + path);
    return { col, id, url: BASE + '/' + encodeURIComponent(col) + '/' + encodeURIComponent(id) };
  }

  const db = {
    collection(col) {
      return {
        onSnapshot(fn, fallo) {
          (oyentes[col] = oyentes[col] || []).push(fn);
          if (datos) fn(instantanea(col));
          else consultar().catch(e => { if (fallo) fallo(e); });
          return () => { oyentes[col] = (oyentes[col] || []).filter(f => f !== fn); };
        },
      };
    },
    doc(path) {
      const { col, id, url } = ruta(path);
      return {
        async set(valor) {
          const r = await pedir('PUT', url, valor);
          if (!r.ok) throw await errorDe(r);
          const j = await r.json();
          if (datos) { if (col === 'meta') datos.meta = j.data.doc; else (datos[col] = datos[col] || {})[id] = j.data.doc; }
        },
        async delete() {
          const r = await pedir('DELETE', url);
          if (!r.ok && r.status !== 404) throw await errorDe(r);
          if (datos && col !== 'meta' && datos[col]) delete datos[col][id];
        },
        onSnapshot(fn, fallo) {
          if (col !== 'meta') throw new Error('Solo meta/settings admite onSnapshot por documento.');
          oyentesMeta.push(fn);
          if (datos) fn(instantaneaMeta());
          else consultar().catch(e => { if (fallo) fallo(e); });
          return () => {};
        },
      };
    },
  };

  setInterval(() => { if (!document.hidden) consultar().catch(() => {}); }, INTERVALO_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) consultar().catch(() => {}); });

  // Dos roles (ADR-0038): la vista trata al Administrador como la antigua jefatura y a la CSM como consulta.
  const ROL_VISTA = { administrador: 'jefe', csm: 'consulta' };
  const rolVista = r => ROL_VISTA[r] || 'consulta';

  window.APPADMINS = {
    cliente: arranque.cliente,
    usuario: {
      u: arranque.usuario.usuario, name: arranque.usuario.nombre,
      role: rolVista(arranque.usuario.rol), roleL: arranque.usuario.rolNombre,
    },
    db,
    async salir() { await pedir('DELETE', '/api/v1/sesiones/actual'); },
    /** Llamada a la API de AppAdmins: devuelve `data` o lanza un Error con el mensaje del servidor. */
    async api(metodo, ruta, cuerpo) {
      const r = await pedir(metodo, ruta, cuerpo);
      if (!r.ok) throw await errorDe(r);
      return (await r.json()).data;
    },
    /** Trae ya los cambios del servidor (después de importar o sincronizar). */
    async refrescar() {
      if (pendiente) { try { await pendiente; } catch (e) { /* se reintenta abajo */ } }
      await consultar();
    },
  };

  // Lo que la vista esperaba del bloque de datos incrustado, ahora desde el servidor.
  window.DATA = {
    CLIENT: arranque.cliente.nombre,
    CLIENT_S: arranque.cliente.corto,
    USERS: arranque.usuarios.map(u => ({ u: u.usuario, name: u.nombre, role: rolVista(u.rol), roleL: u.rolNombre })),
    CATALOG: [],
  };
})();
