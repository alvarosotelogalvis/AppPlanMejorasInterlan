/* Genera archivos publicados de muestra con el núcleo real, para las pruebas de contrato en Python.
   Uso: node generar_muestras.js <carpeta_salida>
   Escribe un archivo por plantilla con el nombre que usaría la app. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const N = require('../../src/js/nucleo.js');

const RAIZ = path.resolve(__dirname, '../../..');
const salida = process.argv[2];
if (!salida) { console.error('Uso: node generar_muestras.js <carpeta_salida>'); process.exit(2); }
fs.mkdirSync(salida, { recursive: true });

(async () => {
  const ahora = new Date(2026, 10, 26, 10, 0, 0);
  for (const cod of ['SES', 'ESC']) {
    const pl = JSON.parse(fs.readFileSync(path.join(RAIZ, 'shared/plantillas', cod + '.json'), 'utf8'));
    pl.planes[0].cur = 'Desactivado en 2 políticas · "comillas" y ñ'; // "Actual" viene en la plantilla del cliente (ADR-0026)
    const plan = N.crearPlan({ tecnico: 'José Pérez', cliente: 'Cliente de Prueba Ñandú', plantilla: pl, hashPlantilla: await N.sha256Hex(N.canonico(pl)), ahora });
    const [a, b, c, d] = plan.planes;
    N.setCampo(plan, a.id, 'observaciones', 'Validado con el cliente');
    N.setDecision(plan, a.id, 'aprobado', ahora);
    N.setAplicado(plan, a.id, true, ahora);
    N.setDecision(plan, b.id, 'rechazado', ahora);
    N.setCampo(plan, b.id, 'cur', 'Actualizado por el técnico en la consola'); // ADR-0027
    N.setNoAplica(plan, c.id, true, 'El cliente no tiene equipos con este sistema operativo.');
    N.eliminarPlan(plan, d.id, ahora);
    N.agregarPlan(plan, { title: 'Plan adicional de prueba', rec: 'Recomendación adicional', sev: 'high', sec: 'Consola' }, ahora);
    const paquete = await N.firmar(N.armarPaquete(plan, ahora));
    const nombre = N.nombreBase(plan.meta, ahora) + '.json';
    fs.writeFileSync(path.join(salida, nombre), JSON.stringify(paquete, null, 2) + '\n', 'utf8');
    console.log(nombre);
  }
})().catch(e => { console.error(e); process.exit(1); });
