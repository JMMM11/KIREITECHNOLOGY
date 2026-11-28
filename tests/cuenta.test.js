import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fechaCorta, mensajeAuth, pasoPedido, validarClave } from '../src/lib/cuenta.js';
import { crearPedido } from '../src/services/tienda.js';

test('errores de Firebase en español y sin revelar si el correo existe', () => {
  assert.equal(mensajeAuth({ code: 'auth/user-not-found' }), mensajeAuth({ code: 'auth/wrong-password' }));
  assert.match(mensajeAuth({ code: 'auth/otro' }), /Vuelve a intentarlo/);
  assert.match(mensajeAuth(undefined), /Vuelve a intentarlo/);
});

test('contraseña de al menos 8 caracteres', () => {
  assert.notEqual(validarClave('1234567'), '');
  assert.equal(validarClave('12345678'), '');
});

test('estados en orden', () => {
  assert.equal(pasoPedido('recibido'), 0);
  assert.equal(pasoPedido('entregado'), 3);
  assert.equal(pasoPedido('cancelado'), -1);
});

test('fecha de pedido recién creado sin hora del servidor', () => {
  assert.equal(fechaCorta(null), 'Hace un momento');
  assert.match(fechaCorta({ toDate: () => new Date(2026, 9, 27) }), /2026/);
});

test('sin Firebase el pedido queda local y empieza en recibido', async () => {
  const p = await crearPedido({ cliente: { nombre: 'Ana', telefono: '61234567' }, entrega: 'retiro', pago: 'linea', items: [{ productoId: 'lenovo-gm2-pro', variante: 'unica', vi: -1, nombre: 'Lenovo GM2 Pro', cantidad: 1, precioCentavos: 4250 }] });
  assert.equal(p.pagoEstado, 'pendiente');
  assert.equal(p.totalCentavos, 4250);
  assert.equal(p.estado, 'recibido');
  assert.equal(p.local, true);
  assert.equal(p.uid, null);
  assert.equal(p.id, `KT-${p.numero}`);
  await assert.rejects(crearPedido({ items: [] }));
});
