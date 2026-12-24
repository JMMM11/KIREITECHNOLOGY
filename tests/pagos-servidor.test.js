// Recorrido del servidor de pagos (pagos/src/index.js) con Google y Firestore simulados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import servidor from '../pagos/src/index.js';
import { firmar } from '../pagos/src/firma.js';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  SITIO_URL: 'https://tienda.ejemplo', PROYECTO: 'demo', ENTORNO: 'pruebas', LOCALE: 'es', PERFIL_ID: 'PERFIL',
  CLAVE_ACCESO: 'ACCESO', CLAVE_SECRETA: 'secreta',
  CUENTA_SERVICIO: JSON.stringify({ client_email: 'pagos@demo.iam', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }),
};

let pedido;
const escrituras = [];
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.includes('oauth2')) return Response.json({ access_token: 'tok', expires_in: 3600 });
  if (url.endsWith(':commit')) { escrituras.push(JSON.parse(init.body)); return Response.json({}); }
  if (url.includes('/pedidos/')) {
    if (!pedido || !url.endsWith(pedido.id)) return new Response('', { status: 404 });
    return Response.json({ fields: {
      pago: { stringValue: pedido.pago }, pagoEstado: { stringValue: pedido.pagoEstado },
      estado: { stringValue: 'recibido' }, totalCentavos: { integerValue: String(pedido.totalCentavos) },
    } });
  }
  throw new Error(`fetch inesperado ${url}`);
};

const post = (ruta, cuerpo, tipo = 'json') => servidor.fetch(new Request(`https://pagos.ejemplo${ruta}`, {
  method: 'POST',
  headers: { origin: env.SITIO_URL, ...(tipo === 'json' ? { 'content-type': 'application/json' } : {}) },
  body: tipo === 'json' ? JSON.stringify(cuerpo) : new URLSearchParams(cuerpo),
}), env);

async function respuestaBanco(extra) {
  const r = { decision: 'ACCEPT', reason_code: '100', transaction_id: 'T1', req_reference_number: 'KT-1001', req_amount: '25.50', req_currency: 'USD', ...extra };
  r.signed_field_names = [...Object.keys(r), 'signed_field_names'].join(',');
  r.signature = await firmar(r, env.CLAVE_SECRETA);
  return r;
}

test('firmar usa el total guardado, no el del navegador', async () => {
  pedido = { id: 'KT-1001', pago: 'tarjeta', pagoEstado: 'pendiente', totalCentavos: 2550 };
  const r = await post('/firmar', { pedidoId: 'KT-1001', amount: '0.01' });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('access-control-allow-origin'), env.SITIO_URL);
  const { url, campos } = await r.json();
  assert.equal(url, 'https://testsecureacceptance.cybersource.com/pay');
  assert.equal(campos.amount, '25.50');
  assert.equal(campos.override_custom_receipt_page, 'https://pagos.ejemplo/respuesta');
  assert.equal(campos.signature, await firmar(campos, env.CLAVE_SECRETA));
  assert.equal((await post('/firmar', { pedidoId: 'KT-9' })).status, 404);
  pedido.pago = 'linea';
  assert.equal((await post('/firmar', { pedidoId: 'KT-1001' })).status, 404);
});

test('un pago aprobado marca el pedido pagado y deja constancia', async () => {
  pedido = { id: 'KT-1001', pago: 'tarjeta', pagoEstado: 'pendiente', totalCentavos: 2550 };
  escrituras.length = 0;
  const r = await post('/respuesta', await respuestaBanco(), 'form');
  assert.equal(r.status, 303);
  assert.equal(r.headers.get('location'), 'https://tienda.ejemplo/pago?pedido=KT-1001&resultado=pagado');
  const w = escrituras[0].writes[0];
  assert.equal(w.update.name, 'projects/demo/databases/(default)/documents/pedidos/KT-1001');
  assert.equal(w.update.fields.pagoEstado.stringValue, 'pagado');
  assert.deepEqual(w.updateMask.fieldPaths, ['pagoEstado', 'pagoTarjeta']);
  assert.equal(w.updateTransforms[1].appendMissingElements.values[0].mapValue.fields.por.stringValue, 'banco');
});

test('el aviso repetido de un pedido ya pagado no vuelve a escribir', async () => {
  pedido = { id: 'KT-1001', pago: 'tarjeta', pagoEstado: 'pagado', totalCentavos: 2550 };
  escrituras.length = 0;
  assert.equal((await post('/aviso', await respuestaBanco(), 'form')).status, 200);
  assert.equal(escrituras.length, 0);
});

test('una respuesta falsificada no toca el pedido', async () => {
  pedido = { id: 'KT-1001', pago: 'tarjeta', pagoEstado: 'pendiente', totalCentavos: 2550 };
  escrituras.length = 0;
  const falsa = { ...(await respuestaBanco({ decision: 'DECLINE' })), decision: 'ACCEPT' };
  const r = await post('/respuesta', falsa, 'form');
  assert.match(r.headers.get('location'), /resultado=error/);
  assert.equal(escrituras.length, 0);
});

test('un rechazo del banco queda como rechazado', async () => {
  pedido = { id: 'KT-1001', pago: 'tarjeta', pagoEstado: 'pendiente', totalCentavos: 2550 };
  escrituras.length = 0;
  const r = await post('/respuesta', await respuestaBanco({ decision: 'DECLINE', reason_code: '203' }), 'form');
  assert.match(r.headers.get('location'), /resultado=rechazado/);
  assert.equal(escrituras[0].writes[0].update.fields.pagoEstado.stringValue, 'rechazado');
});

test('reenviar los datos de /firmar con una aprobación inventada no marca nada', async () => {
  pedido = { id: 'KT-1001', pago: 'tarjeta', pagoEstado: 'pendiente', totalCentavos: 2550 };
  const { campos } = await (await post('/firmar', { pedidoId: 'KT-1001' })).json();
  const antes = escrituras.length;
  const falso = { ...campos, decision: 'ACCEPT', req_reference_number: 'KT-1001', req_amount: '25.50', req_currency: 'USD' };
  await post('/aviso', falso, 'form');
  const r = await post('/respuesta', falso, 'form');
  assert.equal(escrituras.length, antes);
  assert.doesNotMatch(r.headers.get('location'), /pagado/);
});
