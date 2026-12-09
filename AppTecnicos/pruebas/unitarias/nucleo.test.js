/* Pruebas unitarias del núcleo de AppAssessmentsIngenieros.
   Ejecutar:  node --test AppTecnicos/pruebas/unitarias/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const N = require('../../src/js/nucleo.js');

const RAIZ = path.resolve(__dirname, '../../..');
const plantilla = cod => JSON.parse(fs.readFileSync(path.join(RAIZ, 'shared/plantillas', cod + '.json'), 'utf8'));
const AHORA = new Date(2026, 10, 26, 9, 30, 0); // 26-nov-2026 09:30 local
const nuevo = (cod = 'SES') => N.crearPlan({ tecnico: 'José Pérez', cliente: 'Distribuidora de Bogotá', plantilla: plantilla(cod), hashPlantilla: 'abc', ahora: AHORA });

test('normalizar: tildes, espacios, puntos y CamelCase (ADR-0018)', () => {
  assert.equal(N.normalizar('José Pérez'), 'JosePerez');
  assert.equal(N.normalizar('A.C.M.E'), 'ACME');
  assert.equal(N.normalizar('acme'), 'Acme');
  assert.equal(N.normalizar('Distribuidora de Bogotá'), 'DistribuidoraDeBogota');
  assert.equal(N.normalizar('  Ñandú  S.A.S. '), 'NanduSAS');
  assert.equal(N.normalizar('---'), '');
});

test('nombre del archivo: formato ddmmaaaa y validación con calendario (ADR-0017)', () => {
  const base = N.nombreBase({ solucion: 'SES', cliente: 'Distribuidora de Bogotá', tecnico: 'José Pérez' }, AHORA);
  assert.equal(base, 'PlanM-SES-DistribuidoraDeBogota-JosePerez-26112026');
  assert.ok(N.nombreValido(base + '.json'));
  assert.ok(N.nombreValido(base + '_2.json'));
  assert.ok(!N.nombreValido('PlanM-SES-A-B-31022026.json'), '31 de febrero no existe');
  assert.ok(!N.nombreValido('PlanM-SES-A-B-261126.json'), 'año de 2 dígitos');
  assert.ok(!N.nombreValido('PlanM-SES-A B-C-26112026.json'));
  assert.throws(() => N.nombreBase({ solucion: 'SES', cliente: '¿?', tecnico: 'X' }), /Faltan datos/);
});

test('las plantillas del repositorio son válidas para la app', () => {
  for (const cod of ['SES', 'ESC']) assert.deepEqual(N.validarPlantilla(plantilla(cod)), [], cod);
  assert.ok(N.validarPlantilla({ app: 'otra' }).length > 0);
  const mala = plantilla('ESC'); mala.planes[1].code = mala.planes[0].code;
  assert.ok(N.validarPlantilla(mala).some(e => /repetido/.test(e)));
});

test('crear plan: copia la plantilla y deja vacíos los campos del técnico', () => {
  const p = nuevo();
  assert.equal(p.meta.solucion, 'SES');
  assert.equal(p.meta.cliente, 'Distribuidora de Bogotá');
  assert.equal(p.planes.length, plantilla('SES').planes.length);
  for (const x of p.planes) {
    assert.equal(x.origen, 'plantilla');
    assert.equal(x.cur, ''); assert.equal(x.decision, 'pendiente'); assert.equal(x.observaciones, ''); assert.equal(x.noAplica, false);
  }
  assert.throws(() => N.crearPlan({ tecnico: '', cliente: 'X', plantilla: plantilla('SES') }), /técnico/);
  assert.throws(() => N.crearPlan({ tecnico: 'A', cliente: ' ', plantilla: plantilla('SES') }), /cliente/);
  assert.throws(() => N.crearPlan({ tecnico: 'A', cliente: 'B', plantilla: { app: 'x' } }), /plantilla no es válida/);
});

test('decisión: 4 estados de la vista SES, fecha automática e historial (ADR-0025)', () => {
  assert.deepEqual(Object.keys(N.DEC), ['pendiente', 'aprobado', 'diferido', 'rechazado']);
  const p = nuevo(), id = p.planes[0].id, x = p.planes[0];
  N.setDecision(p, id, 'aprobado', AHORA);
  assert.equal(x.decDate, '2026-11-26'); assert.equal(x.doneDate, null, 'aprobar no marca aplicado');
  N.setDecision(p, id, 'diferido', new Date(2026, 10, 28));
  N.setDecision(p, id, 'pendiente', new Date(2026, 11, 4));
  assert.equal(x.decDate, null);
  assert.deepEqual(x.decHist.map(h => h.a), ['aprobado', 'diferido', 'pendiente']);
  for (const viejo of ['en_curso', 'implementado', 'verificado', 'otro']) assert.throws(() => N.setDecision(p, id, viejo), /no válida/);
});

test('"Aplicado en consola": casilla solo en planes aprobados, se desmarca al cambiar la decisión (ADR-0025)', () => {
  const p = nuevo(), id = p.planes[0].id, x = p.planes[0];
  assert.throws(() => N.setAplicado(p, id, true, AHORA), /aprobado/);
  N.setDecision(p, id, 'aprobado', AHORA);
  N.setAplicado(p, id, true, new Date(2026, 10, 28));
  assert.equal(x.doneDate, '2026-11-28');
  assert.equal(N.resumen(p).aplicados, 1);
  N.setAplicado(p, id, false);
  assert.equal(x.doneDate, null);
  N.setAplicado(p, id, true, AHORA);
  N.setDecision(p, id, 'rechazado', AHORA);
  assert.equal(x.doneDate, null, 'se desmarca si deja de estar aprobado');
  assert.equal(N.resumen(p).aplicados, 0);
});

test('planes guardados con los estados ESC anteriores se llevan al modelo SES', async () => {
  const p = nuevo(), [a, b, c] = p.planes;
  Object.assign(a, { decision: 'implementado', doneDate: '2026-11-25' });
  Object.assign(b, { decision: 'en_curso', doneDate: null });
  Object.assign(c, { decision: 'diferido', doneDate: '2026-11-25' });
  assert.equal(N.migrarDecisiones(p), 2);
  assert.deepEqual([a.decision, a.doneDate], ['aprobado', '2026-11-25']);
  assert.deepEqual([b.decision, b.doneDate], ['aprobado', null]);
  assert.equal(c.doneDate, null);
  const paq = N.armarPaquete(nuevo(), AHORA); paq.planes[0].decision = 'verificado'; paq.planes[0].doneDate = '2026-11-20';
  const r = N.planDesdePublicado(paq, AHORA);
  assert.deepEqual([r.planes.find(x => x.id === paq.planes[0].id).decision], ['aprobado']);
});

test('"Actual" viene de la plantilla del cliente y el técnico puede actualizarlo (ADR-0026, ADR-0027)', () => {
  const pl = plantilla('SES');
  pl.planes[0].cur = 'Tamper Protection: Off en 2 políticas';
  const p = N.crearPlan({ tecnico: 'Ana', cliente: 'Cliente', plantilla: pl, ahora: AHORA });
  const [a, b] = p.planes;
  assert.equal(a.cur, 'Tamper Protection: Off en 2 políticas');
  assert.equal(a.curPlantilla, 'Tamper Protection: Off en 2 políticas', 'guarda el valor original');
  assert.equal(b.cur, '', 'sin valor en la plantilla queda vacío');
  assert.equal(b.curPlantilla, undefined);
  assert.equal(N.curModificado(a), false);
  N.setCampo(p, a.id, 'cur', 'Tamper Protection: On');
  assert.equal(a.cur, 'Tamper Protection: On');
  assert.equal(a.curPlantilla, 'Tamper Protection: Off en 2 políticas', 'el original no cambia');
  assert.equal(N.curModificado(a), true);
  N.setCampo(p, b.id, 'cur', 'Registrado en la consola');
  assert.equal(N.curModificado(b), true, 'la plantilla no traía valor y el técnico lo escribió');
  N.restaurarCur(p, a.id);
  assert.equal(a.cur, 'Tamper Protection: Off en 2 políticas');
  assert.equal(N.curModificado(a), false);
  const ad = N.agregarPlan(p, { title: 'Propio', rec: 'R', cur: 'X' });
  assert.equal(N.curModificado(ad), false, 'en los adicionales no aplica');
  assert.throws(() => N.restaurarCur(p, ad.id), /plantilla/);
});

test('campos editables: en planes de plantilla el técnico escribe Observaciones y Actual', () => {
  const p = nuevo(), id = p.planes[0].id;
  N.setCampo(p, id, 'observaciones', 'x'.repeat(3000));
  assert.equal(p.planes[0].observaciones.length, N.MAX_OBS);
  for (const c of ['title', 'rec', 'sev', 'phase']) assert.throws(() => N.setCampo(p, id, c, 'Otro'), /no se puede editar/);
  const a = N.agregarPlan(p, { title: 'Propio', rec: 'R', cur: 'Inicial' });
  N.setCampo(p, a.id, 'cur', 'Actual del plan propio');
  assert.equal(a.cur, 'Actual del plan propio', 'en los planes adicionales sí lo escribe el técnico');
});

test('"No aplica" exige motivo y bloquea la decisión', () => {
  const p = nuevo(), id = p.planes[1].id;
  assert.throws(() => N.setNoAplica(p, id, true, '  '), /motivo/);
  N.setNoAplica(p, id, true, 'El cliente no usa macOS');
  assert.equal(p.planes[1].noAplica, true);
  assert.equal(p.planes[1].observaciones, 'El cliente no usa macOS');
  assert.throws(() => N.setDecision(p, id, 'aprobado'), /No aplica/);
  const r = N.resumen(p);
  assert.equal(r.noAplica, 1); assert.equal(r.aplicables, r.total - 1);
  N.setNoAplica(p, id, false);
  assert.equal(p.planes[1].noAplica, false);
});

test('planes adicionales: código AD-NN, grupo propio y todos los campos editables', () => {
  const p = nuevo();
  const a = N.agregarPlan(p, { title: 'Revisar exclusiones', rec: 'Sin exclusiones amplias', sev: 'high', impact: 'Alto', effort: 'Bajo' }, AHORA);
  assert.equal(a.code, 'AD-01'); assert.equal(a.origen, 'propio'); assert.equal(a.phase, 1); assert.equal(a.grupo, 'adicionales');
  assert.ok(p.grupos.some(g => g.id === 'adicionales'));
  N.setCampo(p, a.id, 'title', 'Revisar exclusiones de Allow List');
  N.setCampo(p, a.id, 'phase', '3');
  assert.equal(a.phase, 3);
  const b = N.agregarPlan(p, { title: 'Otro', rec: 'R' });
  assert.equal(b.code, 'AD-02');
  N.eliminarPlan(p, a.id);
  const c = N.agregarPlan(p, { title: 'Tercero', rec: 'R' });
  assert.equal(c.code, 'AD-03', 'no reutiliza códigos eliminados');
  assert.throws(() => N.agregarPlan(p, { title: '', rec: 'R' }), /nombre del plan/);
});

test('eliminar y restaurar dejan trazabilidad', () => {
  const p = nuevo(), x = p.planes[2];
  N.eliminarPlan(p, x.id, AHORA);
  assert.ok(!p.planes.includes(x));
  assert.equal(p.planesEliminados[0].code, x.code);
  N.restaurarPlan(p, x.id);
  assert.ok(p.planes.includes(x));
  assert.equal(p.planesEliminados.length, 0);
});

test('JSON canónico: claves ordenadas, sin espacios, igual que Python sort_keys', () => {
  assert.equal(N.canonico({ b: 1, a: [true, null, 'ñ'], c: { z: 1, y: 'x"y' } }), '{"a":[true,null,"ñ"],"b":1,"c":{"y":"x\\"y","z":1}}');
});

test('paquete publicado: firma, verificación e integridad alterada', async () => {
  const p = nuevo();
  N.setDecision(p, p.planes[0].id, 'aprobado', AHORA);
  N.setAplicado(p, p.planes[0].id, true, AHORA);
  N.setDecision(p, p.planes[1].id, 'aprobado', AHORA);
  N.eliminarPlan(p, p.planes[3].id, AHORA);
  const paq = await N.firmar(N.armarPaquete(p, AHORA));
  assert.equal(paq.app, 'interlan-plan-mejora');
  assert.equal(paq.schemaVersion, 1);
  assert.equal(paq.integridad.algoritmo, 'SHA-256');
  assert.match(paq.integridad.hash, /^[0-9a-f]{64}$/);
  assert.deepEqual(paq.planes.filter(x => x.decision === 'aprobado').map(x => x.state).sort(), ['aplic', null]);
  assert.equal(paq.resumen.aplicados, 1);
  assert.equal(paq.planesEliminados.length, 1);
  assert.equal(paq.planesEliminados[0].plan, undefined, 'no publica el contenido del plan eliminado');
  assert.ok(await N.verificarIntegridad(paq));
  const alterado = JSON.parse(JSON.stringify(paq)); alterado.planes[0].cur = 'editado a mano';
  assert.equal(await N.verificarIntegridad(alterado), false);
});

test('retomar un plan publicado conserva lo llenado y la secuencia de adicionales', async () => {
  const pl = plantilla('ESC'); pl.planes[0].cur = 'SPF Off';
  const p = N.crearPlan({ tecnico: 'José Pérez', cliente: 'Distribuidora de Bogotá', plantilla: pl, ahora: AHORA });
  N.setCampo(p, p.planes[0].id, 'observaciones', 'Revisado');
  N.setDecision(p, p.planes[0].id, 'aprobado', AHORA);
  N.agregarPlan(p, { title: 'Adicional', rec: 'R' });
  N.agregarPlan(p, { title: 'Adicional 2', rec: 'R' });
  const paq = JSON.parse(JSON.stringify(await N.firmar(N.armarPaquete(p, AHORA))));
  assert.equal(N.tipoArchivo(paq), 'publicado');
  const r = N.planDesdePublicado(paq);
  const x = r.planes.find(y => y.id === p.planes[0].id);
  assert.equal(x.cur, 'SPF Off'); assert.equal(x.curPlantilla, 'SPF Off'); assert.equal(x.observaciones, 'Revisado'); assert.equal(x.decision, 'aprobado'); assert.equal(x.state, undefined);
  assert.equal(r.meta.cliente, 'Distribuidora de Bogotá');
  assert.equal(r.secuenciaAdicional, 2);
  assert.equal(N.agregarPlan(r, { title: 'Nuevo', rec: 'R' }).code, 'AD-03');
  assert.throws(() => N.planDesdePublicado({ app: 'interlan-plan-mejora', schemaVersion: 9 }), /no es válido/);
});

test('publicar exige motivo en "No aplica"; el respaldo no lo exige', async () => {
  const p = nuevo(), id = p.planes[0].id;
  N.setNoAplica(p, id, true, 'Motivo');
  N.setCampo(p, id, 'observaciones', '');
  assert.match(N.erroresPublicacion(p)[0], /No aplica/);
  assert.throws(() => N.armarPaquete(p), /No se puede guardar/);
  const resp = N.armarPaquete(p, AHORA, { validar: false });
  assert.equal(resp.planes.find(x => x.id === id).noAplica, true);
});
