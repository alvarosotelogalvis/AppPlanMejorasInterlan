/* Gestión de usuarios (Administrador). Las reglas las aplica el servidor. */
'use strict';
(() => {
  const { api, mensaje, esc } = window.AA;
  const $ = s => document.querySelector(s);
  let catalogo = null;

  function aviso(el, msg, esError) {
    el.textContent = msg;
    el.className = 'aviso' + (esError ? ' error' : '');
    el.hidden = !msg;
  }

  function tarjeta(u) {
    const roles = catalogo.roles.map(r => `<option value="${r.clave}"${r.clave === u.rol ? ' selected' : ''}>${esc(r.nombre)}</option>`).join('');
    const delRol = new Set(catalogo.rolPermisos[u.rol] || []);
    const permisos = catalogo.permisos.map(p => {
      const enRol = delRol.has(p.clave);
      const marcado = enRol ? u.excepciones.revocar.includes(p.clave) : u.excepciones.conceder.includes(p.clave);
      return `<label class="perm"><input type="checkbox" data-perm="${p.clave}" data-tipo="${enRol ? 'revocar' : 'conceder'}"${marcado ? ' checked' : ''}>
        ${enRol ? 'Quitar' : 'Conceder'}: ${esc(p.descripcion)}</label>`;
    }).join('');
    const suyos = new Set(u.clientes.map(c => c.id));
    const clientes = u.rol !== 'csm' ? '<p class="nota">El Administrador ve todos los clientes.</p>'
      : `<fieldset data-clientes><legend>Clientes que consulta</legend>${catalogo.clientes.length
        ? catalogo.clientes.map(c => `<label class="perm"><input type="checkbox" data-cliente="${esc(c.id)}"${suyos.has(c.id) ? ' checked' : ''}> ${esc(c.nombre)}</label>`).join('')
        : '<span class="nota">Todavía no hay clientes.</span>'}</fieldset>`;
    return `<details class="usuario${u.activo ? '' : ' inactivo'}" data-id="${esc(u.id)}">
      <summary><b>${esc(u.nombre)}</b> <span>${esc(u.usuario)} · ${esc(u.rolNombre)}${u.activo ? '' : ' · inactivo'}${u.bloqueadoHasta ? ' · bloqueado' : ''}</span></summary>
      <form novalidate>
        <div class="fila">
          <div><label>Nombre completo<input name="nombre" value="${esc(u.nombre)}" maxlength="80"></label></div>
        </div>
        <div class="fila">
          <div><label>Rol<select name="rol">${roles}</select></label></div>
          <div><label class="chk"><input type="checkbox" name="activo"${u.activo ? ' checked' : ''}> Activo</label></div>
        </div>
        ${clientes}
        <fieldset><legend>Excepciones a los permisos del rol</legend>${permisos}</fieldset>
        ${u.bloqueadoHasta ? `<p class="nota">Bloqueado por intentos fallidos hasta ${esc(u.bloqueadoHasta.replace('T', ' ').slice(0, 16))} UTC.</p><button type="button" class="secundario" data-desbloquear>Desbloquear</button>` : ''}
        <button type="submit">Guardar cambios</button>
        <div class="aviso" role="status" aria-live="polite" hidden></div>
      </form>
    </details>`;
  }

  async function cargar(abierto) {
    const res = await api('GET', '/api/v1/usuarios');
    if (res.status !== 200) { $('#lista').innerHTML = `<div class="aviso error">${esc(mensaje(res))}</div>`; return; }
    catalogo = res.datos.data;
    if (!$('#nRol').options.length) {
      $('#nRol').innerHTML = catalogo.roles.map(r => `<option value="${r.clave}">${esc(r.nombre)}</option>`).join('');
      $('#nRol').value = 'csm';
    }
    $('#lista').innerHTML = catalogo.usuarios.map(tarjeta).join('');
    if (abierto) { const d = document.querySelector(`details[data-id="${CSS.escape(abierto)}"]`); if (d) d.open = true; }
    document.querySelectorAll('details.usuario form').forEach(f => {
      const id = f.closest('details').dataset.id;
      const out = f.querySelector('.aviso');
      f.addEventListener('submit', async ev => {
        ev.preventDefault();
        const boton = f.querySelector('button[type="submit"]');
        boton.disabled = true;
        try {
          let res = await api('PATCH', `/api/v1/usuarios/${encodeURIComponent(id)}`, {
            nombre: f.nombre.value, rol: f.rol.value, activo: f.activo.checked,
          });
          if (res.status !== 200) { aviso(out, mensaje(res), true); return; }
          const marcados = [...f.querySelectorAll('[data-perm]:checked')];
          res = await api('PUT', `/api/v1/usuarios/${encodeURIComponent(id)}/permisos`, {
            conceder: marcados.filter(c => c.dataset.tipo === 'conceder').map(c => c.dataset.perm),
            revocar: marcados.filter(c => c.dataset.tipo === 'revocar').map(c => c.dataset.perm),
          });
          if (res.status !== 200) { aviso(out, mensaje(res), true); return; }
          if (f.querySelector('[data-clientes]') && f.rol.value === 'csm') {
            res = await api('PUT', `/api/v1/usuarios/${encodeURIComponent(id)}/clientes`, {
              clientes: [...f.querySelectorAll('[data-cliente]:checked')].map(c => c.dataset.cliente),
            });
            if (res.status !== 200) { aviso(out, mensaje(res), true); return; }
          }
          await cargar(id);
          const nuevo = document.querySelector(`details[data-id="${CSS.escape(id)}"] .aviso`);
          if (nuevo) aviso(nuevo, 'Cambios guardados.', false);
        } finally { boton.disabled = false; }
      });
      const d = f.querySelector('[data-desbloquear]');
      if (d) d.addEventListener('click', async () => {
        const res = await api('PATCH', `/api/v1/usuarios/${encodeURIComponent(id)}`, { desbloquear: true });
        if (res.status === 200) await cargar(id); else aviso(out, mensaje(res), true);
      });
    });
  }

  $('#fNuevo').addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = ev.currentTarget, out = f.querySelector('.aviso');
    const res = await api('POST', '/api/v1/usuarios', {
      usuario: f.usuario.value.trim(), nombre: f.nombre.value, rol: f.rol.value,
    });
    if (res.status !== 201) { aviso(out, mensaje(res), true); return; }
    f.reset(); f.rol.value = 'csm';
    aviso(out, `Usuario creado. Entra con su correo y el código que le llega ahí.`, false);
    await cargar(res.datos.data.id);
  });

  cargar().catch(() => { $('#lista').innerHTML = '<div class="aviso error">No hay conexión con el servidor.</div>'; });
})();
