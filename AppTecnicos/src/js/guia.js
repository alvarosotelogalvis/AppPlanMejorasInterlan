/* =========================================================================
   AppAssessmentsIngenieros · asistente "Nuevo assessment" (ADR-0037)
   Lógica sin interfaz, probada con node:test: valida los datos del assessment y arma el prompt
   para la IA a partir de shared/prompts/generar-plantilla-desde-capturas.md, que build.py incrusta.
   ========================================================================= */
'use strict';

/* build.py reemplaza el marcador con el texto del prompt; ejecutado desde src/ con Node (pruebas) se lee del archivo */
const PROMPT_IA = (v => (v.startsWith('__') && typeof require === 'function')
  ? require('fs').readFileSync(require('path').join(__dirname, '..', '..', '..', 'shared', 'prompts', 'generar-plantilla-desde-capturas.md'), 'utf8')
  : v)('__PROMPT_IA__');

const FORMAS_MANUAL = { url: 'URL', carpeta: 'Carpeta', adjunto: 'Adjunto' };
const MAX_MANUALES = 15;

/* Lo que conviene capturar de la consola (paso 1) */
const CAPTURAS = [
  'Políticas: cada política y sus opciones (protección, firewall, exclusiones, actualizaciones).',
  'Configuración general de la consola y del servicio.',
  'Cobertura del agente: equipos protegidos, versiones y equipos sin agente o desactualizados.',
  'Cuentas de administración, roles y acceso (MFA, cuentas compartidas o sin uso).',
  'Integraciones y API configuradas.',
  'Alertas, reportes y tareas programadas.'
];

const limpio = v => String(v == null ? '' : v).replace(/`/g, "'").replace(/\s+/g, ' ').trim();

function datosVacios(hoy) {
  return { codigo: '', solucion: '', cliente: '', fecha: hoy || '', notas: '', manuales: [{ nombre: '', version: '', forma: 'url', ubicacion: '' }] };
}

function fechaValida(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return false;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
}

/* Errores de los datos del paso 2; lista vacía si todo está bien */
function validarDatos(d) {
  const e = [];
  if (!/^[A-Z0-9]{2,12}$/.test(limpio(d.codigo).toUpperCase())) e.push('Código de la solución: de 2 a 12 letras o números, por ejemplo SES.');
  if (limpio(d.solucion).length < 3) e.push('Escribe el nombre de la solución, por ejemplo Symantec Endpoint Security.');
  if (!limpio(d.cliente)) e.push('Escribe el nombre del cliente.');
  else if (limpio(d.cliente).length > 80) e.push('El nombre del cliente tiene más de 80 caracteres.');
  if (!fechaValida(d.fecha)) e.push('Indica la fecha de las capturas.');
  const M = (d.manuales || []).filter(m => limpio(m.nombre) || limpio(m.ubicacion));
  if (!M.length) e.push('Agrega al menos un manual de mejores prácticas.');
  if (M.length > MAX_MANUALES) e.push(`Máximo ${MAX_MANUALES} manuales.`);
  M.forEach((m, i) => {
    const n = `Manual ${i + 1}`;
    if (!limpio(m.nombre)) e.push(`${n}: escribe su nombre.`);
    if (!FORMAS_MANUAL[m.forma]) e.push(`${n}: elige si es URL, carpeta o adjunto.`);
    else if (!limpio(m.ubicacion)) e.push(`${n}: ${m.forma === 'url' ? 'pega la URL' : m.forma === 'carpeta' ? 'escribe la ruta de la carpeta o del archivo' : 'escribe el nombre del PDF que vas a adjuntar'}.`);
    else if (m.forma === 'url' && !/^https:\/\/\S+$/.test(limpio(m.ubicacion))) e.push(`${n}: la URL debe empezar por https://.`);
  });
  if (String(d.notas || '').length > 2000) e.push('Las notas tienen más de 2000 caracteres.');
  return e;
}

function manualesUsados(d) { return (d.manuales || []).filter(m => limpio(m.nombre) || limpio(m.ubicacion)); }
function usaCarpeta(d) { return manualesUsados(d).some(m => m.forma === 'carpeta'); }
function usaAdjunto(d) { return manualesUsados(d).some(m => m.forma === 'adjunto'); }

function seccionDatos(d) {
  const L = manualesUsados(d).map((m, i) => `  ${i + 1}. \`${limpio(m.nombre)}${limpio(m.version) ? ' · ' + limpio(m.version) : ''} · ${FORMAS_MANUAL[m.forma]}: ${limpio(m.ubicacion)}\``);
  const notas = limpio(d.notas);
  return ['## Datos del assessment (los llena el ingeniero)', '',
    `- **Solución** (código de 2 a 12 letras o números y nombre): \`${limpio(d.codigo).toUpperCase()} · ${limpio(d.solucion)}\``,
    `- **Cliente**: \`${limpio(d.cliente)}\``,
    `- **Fecha de las capturas**: \`${d.fecha}\``,
    '- **Manuales de mejores prácticas que debes consultar**:',
    ...L,
    `- **Notas del ingeniero**: ${notas ? '`' + notas + '`' : 'ninguna'}`, ''].join('\n');
}

/* Arma el prompt para la IA: quita la sección "Cómo usarlo" (está en la app) y llena "Datos del assessment" */
function armarPrompt(d, base = PROMPT_IA) {
  const err = validarDatos(d);
  if (err.length) throw new Error(err.join(' '));
  const txt = String(base).replace(/\r\n/g, '\n');
  const iUso = txt.indexOf('\n## Cómo usarlo'), iDatos = txt.indexOf('\n## Datos del assessment'), iInstr = txt.indexOf('\n# Instrucciones para el agente de IA');
  if (iUso < 0 || iDatos < 0 || iInstr < 0 || !(iUso < iDatos && iDatos < iInstr)) throw new Error('El prompt incluido en la app no tiene las secciones esperadas.');
  const fin = txt.lastIndexOf('\n---', iInstr);
  return txt.slice(0, iUso).trimEnd() + '\n\n---\n\n' + seccionDatos(d) + txt.slice(fin);
}

function normalizarNombre(txt) {
  return String(txt || '').normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map(p => p[0].toUpperCase() + p.slice(1)).join('');
}
function nombreJson(d) { return `${limpio(d.codigo).toUpperCase()}-${normalizarNombre(d.cliente) || 'Cliente'}.json`; }
/* ext: 'md' o 'txt' (el texto es el mismo; .txt para las IA o equipos que no aceptan .md) */
function nombrePrompt(d, ext = 'md') { return `Prompt-${limpio(d.codigo).toUpperCase()}-${normalizarNombre(d.cliente) || 'Cliente'}.${ext === 'txt' ? 'txt' : 'md'}`; }

/* Texto para pegarle a la IA cuando la app rechaza el JSON (paso 4) */
function mensajeErrores(errores) {
  return 'La app AppAssessmentsIngenieros rechazó el JSON que entregaste con estos errores:\n'
    + errores.map(e => '- ' + e).join('\n')
    + '\n\nCorrígelos siguiendo las reglas de la sección 5 del prompt y entrega de nuevo el JSON completo.';
}

const GUIA = { PROMPT_IA, FORMAS_MANUAL, MAX_MANUALES, CAPTURAS, datosVacios, validarDatos, usaCarpeta, usaAdjunto, armarPrompt, nombreJson, nombrePrompt, mensajeErrores };
if (typeof module === 'object' && module.exports) module.exports = GUIA;
