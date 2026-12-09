/* =========================================================================
   AppAssessmentsIngenieros · publicación en la carpeta de SharePoint sincronizada (ADR-0015, ADR-0017)
   Mecanismo validado en la prueba de concepto (AppTecnicos/pruebas/RESULTADOS-prueba-carpeta.md):
   File System Access API desde file://, sin sobrescribir (consecutivo _2, _3…), marcador de carpeta.
   ========================================================================= */
'use strict';

const MARCADOR = '.planm-carpeta.json';

const Publicador = {
  soportado() { return typeof window !== 'undefined' && 'showDirectoryPicker' in window; },

  async permiso(dir, pedir) {
    const op = { mode: 'readwrite' };
    let st = await dir.queryPermission(op);
    if (st !== 'granted' && pedir) st = await dir.requestPermission(op);
    return st;
  },

  async existe(dir, nombre) {
    try { await dir.getFileHandle(nombre); return true; }
    catch (e) { if (e.name === 'NotFoundError') return false; if (e.name === 'TypeMismatchError') return true; throw e; }
  },

  async nombreLibre(dir, base) {
    let nombre = `${base}.json`;
    for (let i = 2; await this.existe(dir, nombre); i++) {
      if (i > 99) throw new Error('Hay demasiadas publicaciones con el mismo nombre hoy.');
      nombre = `${base}_${i}.json`;
    }
    return nombre;
  },

  async escribir(dir, nombre, contenido) {
    const fh = await dir.getFileHandle(nombre, { create: true });
    const w = await fh.createWritable();
    try { await w.write(contenido); await w.close(); }
    catch (e) { try { await w.abort(); } catch (_) { /* sin acción */ } throw e; }
  },

  async elegirCarpeta() {
    const dir = await window.showDirectoryPicker({ id: 'planm', mode: 'readwrite' });
    await Carpeta.guardar(dir);
    return dir;
  },

  /* Estado de la carpeta recordada: sin carpeta, sin permiso, sin marcador o lista */
  async estado(pedirPermiso = false) {
    const dir = await Carpeta.obtener();
    if (!dir) return { estado: 'sin-carpeta' };
    let permiso;
    try { permiso = await this.permiso(dir, pedirPermiso); } catch (e) { return { estado: 'error', dir, error: e.message }; }
    if (permiso !== 'granted') return { estado: 'sin-permiso', dir };
    let marcador = false;
    try { marcador = await this.existe(dir, MARCADOR); } catch (e) { return { estado: 'error', dir, error: e.message }; }
    return { estado: marcador ? 'lista' : 'sin-marcador', dir };
  },

  /* Publica el paquete firmado; devuelve el nombre del archivo creado */
  async publicar(dir, base, contenido) {
    const nombre = await this.nombreLibre(dir, base);
    if (!NUCLEO.nombreValido(nombre)) throw new Error('El nombre del archivo no cumple el formato: ' + nombre);
    await this.escribir(dir, nombre, contenido);
    return nombre;
  },

  descargar(nombre, contenido, tipo = 'application/json') {
    const b = new Blob([contenido], { type: tipo });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
};
