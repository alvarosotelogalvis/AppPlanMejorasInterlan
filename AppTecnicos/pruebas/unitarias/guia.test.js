/* Pruebas unitarias del asistente "Nuevo assessment" (ADR-0037).
   Ejecutar:  node --test AppTecnicos/pruebas/unitarias/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../../src/js/guia.js');

const datos = (extra = {}) => Object.assign({
  codigo: 'ses', solucion: 'Symantec Endpoint Security', cliente: 'Distribuidora de Bogotá', fecha: '2026-12-09', notas: '',
  manuales: [
    { nombre: 'Best Practices SES', version: '14.3', forma: 'url', ubicacion: 'https://example.com/ses.pdf' },
    { nombre: 'Hardening', version: '', forma: 'adjunto', ubicacion: 'Hardening-SES.pdf' }
  ]
}, extra);

test('el prompt de shared/prompts está disponible para el asistente', () => {
  assert.match(G.PROMPT_IA, /# Instrucciones para el agente de IA/);
  assert.match(G.PROMPT_IA, /## Datos del assessment/);
});

test('validarDatos: datos completos no tienen errores', () => {
  assert.deepEqual(G.validarDatos(datos()), []);
});

test('validarDatos: obligatorios, código, fecha y URL https', () => {
  const e = G.validarDatos(datos({ codigo: 'S', solucion: '', cliente: ' ', fecha: '2026-02-31', manuales: [{ nombre: 'M', version: '', forma: 'url', ubicacion: 'http://x' }] }));
  assert.equal(e.length, 5, e.join(' | '));
  assert.ok(e.some(x => /https:\/\//.test(x)));
  assert.ok(G.validarDatos(datos({ manuales: [{ nombre: '', version: '', forma: 'url', ubicacion: '' }] })).some(x => /al menos un manual/.test(x)));
  assert.ok(G.validarDatos(datos({ manuales: [{ nombre: 'M', version: '', forma: 'carpeta', ubicacion: '' }] })).some(x => /ruta/.test(x)));
});

test('armarPrompt: llena los datos, quita "Cómo usarlo" y conserva las instrucciones', () => {
  const p = G.armarPrompt(datos({ notas: 'Sin `servidores` de laboratorio' }));
  assert.ok(p.startsWith('# Prompt:'));
  assert.ok(!p.includes('## Cómo usarlo'));
  assert.ok(!p.includes('<nombre del cliente>'), 'no quedan los ejemplos del prompt');
  assert.match(p, /\*\*Solución\*\* .*`SES · Symantec Endpoint Security`/);
  assert.match(p, /\*\*Cliente\*\*: `Distribuidora de Bogotá`/);
  assert.match(p, /\*\*Fecha de las capturas\*\*: `2026-12-09`/);
  assert.match(p, /1\. `Best Practices SES · 14\.3 · URL: https:\/\/example\.com\/ses\.pdf`/);
  assert.match(p, /2\. `Hardening · Adjunto: Hardening-SES\.pdf`/);
  assert.match(p, /Notas del ingeniero\*\*: `Sin 'servidores' de laboratorio`/, 'las comillas invertidas no rompen el formato');
  assert.ok(p.indexOf('## Datos del assessment') < p.indexOf('# Instrucciones para el agente de IA'));
  assert.ok(p.trimEnd().endsWith(G.PROMPT_IA.replace(/\r\n/g, '\n').trimEnd().split('\n').pop()));
});

test('armarPrompt: rechaza datos incompletos y un prompt sin las secciones', () => {
  assert.throws(() => G.armarPrompt(datos({ cliente: '' })), /cliente/);
  assert.throws(() => G.armarPrompt(datos(), '# Otro texto'), /secciones/);
});

test('nombres sugeridos y ayudas', () => {
  assert.equal(G.nombreJson(datos()), 'SES-DistribuidoraDeBogota.json');
  assert.equal(G.nombrePrompt(datos()), 'Prompt-SES-DistribuidoraDeBogota.md');
  assert.equal(G.nombrePrompt(datos(), 'txt'), 'Prompt-SES-DistribuidoraDeBogota.txt');
  assert.ok(G.usaAdjunto(datos()));
  assert.ok(!G.usaCarpeta(datos()));
  const m = G.mensajeErrores(['Plan 1: falta rec.']);
  assert.match(m, /- Plan 1: falta rec\./);
  assert.match(m, /JSON completo/);
});
