import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { cadenaFirmada, camposPago, fechaFirma, firmaValida, firmar, leerRespuesta, resultadoPago } from '../pagos/src/firma.js';

const base = {
  pedidoId: 'KT-1001', totalCentavos: 2550, perfil: 'PERFIL', claveAcceso: 'ACCESO', locale: 'es',
  urlRespuesta: 'https://pagos.ejemplo/respuesta', urlAviso: 'https://pagos.ejemplo/aviso',
  uuid: 'uuid-1', fecha: '2026-12-20T15:04:05Z',
};

test('los campos del pago llevan el monto con dos decimales y se firman todos', () => {
  const c = camposPago(base);
  assert.equal(c.amount, '25.50');
  assert.equal(c.currency, 'USD');
  assert.equal(c.reference_number, 'KT-1001');
  assert.equal(c.transaction_type, 'sale');
  const firmados = c.signed_field_names.split(',');
  assert.ok(firmados.includes('signed_field_names'));
  for (const k of Object.keys(c)) assert.ok(firmados.includes(k), `${k} sin firmar`);
  assert.throws(() => camposPago({ ...base, totalCentavos: 0 }));
  assert.throws(() => camposPago({ ...base, totalCentavos: 12.5 }));
});

test('la firma es HMAC-SHA256 en Base64 de campo=valor en el orden firmado', async () => {
  const c = camposPago(base);
  assert.equal(cadenaFirmada({ signed_field_names: 'b,a', a: '1', b: '2' }), 'b=2,a=1');
  const esperada = createHmac('sha256', 'secreta').update(cadenaFirmada(c)).digest('base64');
  assert.equal(await firmar(c, 'secreta'), esperada);
});

test('una respuesta alterada o firmada con otra clave no vale', async () => {
  const r = { signed_field_names: 'decision,req_amount,req_reference_number,signed_field_names', decision: 'ACCEPT', req_amount: '25.50', req_reference_number: 'KT-1001' };
  r.signature = await firmar(r, 'secreta');
  assert.equal(await firmaValida(r, 'secreta'), true);
  assert.equal(await firmaValida({ ...r, req_amount: '0.01' }, 'secreta'), false);
  assert.equal(await firmaValida(r, 'otra'), false);
  assert.equal(await firmaValida({ ...r, signature: undefined }, 'secreta'), false);
});

test('la fecha firmada va en UTC sin milisegundos', () => {
  assert.equal(fechaFirma(new Date('2026-12-20T15:04:05.678Z')), '2026-12-20T15:04:05Z');
});

test('solo un ACCEPT por el monto exacto marca el pedido como pagado', () => {
  const pedido = { pago: 'tarjeta', pagoEstado: 'pendiente', totalCentavos: 2550 };
  const ok = { decision: 'ACCEPT', req_amount: '25.50', req_currency: 'USD' };
  assert.equal(resultadoPago(ok, pedido), 'pagado');
  assert.equal(resultadoPago({ ...ok, req_amount: '1.00' }, pedido), null);
  assert.equal(resultadoPago({ ...ok, req_currency: 'EUR' }, pedido), null);
  assert.equal(resultadoPago({ decision: 'DECLINE' }, pedido), 'rechazado');
  assert.equal(resultadoPago({ decision: 'CANCEL' }, pedido), null);
  assert.equal(resultadoPago({ decision: 'ERROR' }, pedido), null);
  assert.equal(resultadoPago(ok, { ...pedido, pagoEstado: 'pagado' }), null);   // no se repite
  assert.equal(resultadoPago({ decision: 'DECLINE' }, { ...pedido, pagoEstado: 'pagado' }), null);   // no se baja
  assert.equal(resultadoPago(ok, { ...pedido, pago: 'linea' }), null);
  assert.equal(resultadoPago(ok, null), null);
});

test('no se aceptan datos agregados fuera de la firma (pago falsificado)', async () => {
  // /firmar entrega datos con firma válida: nadie puede añadirles la decisión del banco y pasarlos por respuesta.
  const c = camposPago(base);
  c.signature = await firmar(c, 'secreta');
  const falso = { ...c, decision: 'ACCEPT', req_reference_number: 'KT-1001', req_amount: '25.50', req_currency: 'USD' };
  const r = await leerRespuesta(falso, 'secreta');
  assert.equal(r.decision, undefined);
  assert.equal(r.req_reference_number, undefined);
  assert.equal(resultadoPago(r, { pago: 'tarjeta', pagoEstado: 'pendiente', totalCentavos: 2550 }), null);
  assert.equal(await leerRespuesta({ ...falso, amount: '0.01' }, 'secreta'), null);
});
