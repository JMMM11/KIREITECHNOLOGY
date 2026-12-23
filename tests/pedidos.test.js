import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESTADOS_PEDIDO, ESTADOS_PAGO, MAX_ITEMS, armarPedido, cambioStock, etiquetaPedido, idPedido, lineasConPrecioDistinto, lineasInvalidas, moverStock, siguienteNumero } from '../src/lib/pedidos.js';
import { precioDe } from '../src/lib/catalogo.js';
import { crearPedido } from '../src/services/tienda.js';

const ENTRADA = {
  cliente: { nombre: '  Ana Pérez ', telefono: '6123 4567', correo: '', direccion: 'no se usa en retiro' },
  entrega: 'retiro', pago: 'linea', nota: ' Llamar antes ',
  items: [{ productoId: 'lenovo-gm2-pro', variante: 'unica', vi: -1, nombre: 'Lenovo GM2 Pro', varianteNombre: undefined, precioCentavos: 2500, cantidad: 2 }],
  totales: { subtotal: 5000, envio: 0, cargoContraEntrega: 0, total: 5000 },
};

test('número de pedido: empieza en KT-1001 y sigue del último guardado', () => {
  assert.equal(siguienteNumero(undefined), 1001);
  assert.equal(siguienteNumero(1041), 1042);
  assert.equal(idPedido(1042), 'KT-1042');
});

test('armarPedido deja la forma que exigen las reglas', () => {
  const p = armarPedido(ENTRADA);
  assert.equal(p.estado, 'recibido');
  assert.equal(p.cliente.nombre, 'Ana Pérez');
  assert.equal(p.cliente.direccion, '', 'la dirección solo se guarda para envío a domicilio');
  assert.equal(p.nota, 'Llamar antes');
  assert.equal(p.items[0].varianteNombre, '');
  assert.equal(p.totalCentavos, 5000);
  assert.ok(!JSON.stringify(p).includes('undefined'));
  assert.deepEqual(Object.keys(p).sort(), ['cargoContraEntregaCentavos', 'cliente', 'consentimiento', 'entrega', 'envioCentavos', 'estado', 'factura', 'items', 'nota', 'pago', 'pagoEstado', 'subtotalCentavos', 'terminos', 'totalCentavos', 'uid']);
  assert.deepEqual([p.pagoEstado, p.factura, p.items[0].vi], ['pendiente', null, -1]);
  assert.equal(Object.keys(p.items[0]).length, 8, 'las reglas exigen exactamente 8 campos por línea');
  assert.equal(p.uid, null);
});

test('armarPedido: envío por confirmar queda en null y el total lo calcula él', () => {
  const p = armarPedido({ ...ENTRADA, entrega: 'punto_encuentro', pago: 'contra_entrega', totales: { subtotal: 5000, envio: null, cargoContraEntrega: 500, total: 1 } });
  assert.equal(p.envioCentavos, null);
  assert.equal(p.totalCentavos, 5500);
});

test('armarPedido rechaza pedidos vacíos u opciones desconocidas', () => {
  assert.throws(() => armarPedido({ ...ENTRADA, items: [] }));
  assert.throws(() => armarPedido({ ...ENTRADA, entrega: 'dron' }));
  assert.throws(() => armarPedido({ ...ENTRADA, pago: 'trueque' }));
  assert.throws(() => armarPedido({ ...ENTRADA, items: Array.from({ length: MAX_ITEMS + 1 }, () => ENTRADA.items[0]) }));
});

test('sin Firebase el pedido queda en la sesión con número creciente', async () => {
  const a = await crearPedido(ENTRADA);
  const b = await crearPedido(ENTRADA);
  assert.match(a.id, /^KT-\d+$/);
  assert.equal(b.numero, a.numero + 1);
  assert.equal(a.local, true);
});

test('etiqueta de pedidos nuevos y de los guardados antes del contador', () => {
  assert.equal(etiquetaPedido({ id: 'KT-1001', numero: 1001 }), 'KT-1001');
  assert.equal(etiquetaPedido({ id: 'aZ9xq', numero: 'KT-MFX2K1' }), 'KT-MFX2K1');
});

test('reglas y panel usan los mismos estados de pedido', () => {
  const reglas = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.ok(reglas.includes(`[${ESTADOS_PEDIDO.map((e) => `'${e}'`).join(', ')}]`));
  const tokens = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
  for (const e of ESTADOS_PEDIDO) assert.ok(tokens.includes(`--e-${e}-fg`), `falta el color de "${e}" en tokens.css`);
});

test('el stock se descuenta al confirmar y vuelve al cancelar', () => {
  assert.equal(cambioStock('recibido', 'confirmado'), -1);
  assert.equal(cambioStock('confirmado', 'enviado'), 0);
  assert.equal(cambioStock('enviado', 'cancelado'), 1);
  assert.equal(cambioStock('recibido', 'cancelado'), 0);
  assert.equal(cambioStock('cancelado', 'entregado'), -1);
});

test('el panel detecta líneas con precio distinto al del catálogo', () => {
  const productos = [{ id: 'gm2', precioCentavos: 2500, variantes: [{ id: 'negro', precioCentavos: 3000 }, { id: 'blanco' }] }];
  const pedido = { items: [
    { productoId: 'gm2', variante: 'negro', precioCentavos: 3000 },
    { productoId: 'gm2', variante: 'blanco', precioCentavos: 100 },
    { productoId: 'no-existe', variante: 'unica', precioCentavos: 500 },
  ] };
  assert.deepEqual(lineasConPrecioDistinto(pedido, productos, precioDe).map((i) => i.precioCentavos), [100, 500]);
});

test('las líneas se revisan contra el producto igual que las reglas', () => {
  const productos = [
    { id: 'gm2', nombre: 'GM2', estado: 'publicado', precioCentavos: 4250, stock: 5 },
    { id: 'hb', nombre: 'Heart Buds', estado: 'publicado', precioCentavos: 2750, stock: 2, variantes: [{ id: 'rojo', nombre: 'Rojo', stock: 1 }, { id: 'rosa', nombre: 'Rosado', precioCentavos: 3000, stock: 0 }] },
    { id: 'bor', nombre: 'Borrador', estado: 'borrador', precioCentavos: 100, stock: null },
  ];
  const l = (cambios) => ({ productoId: 'gm2', variante: 'unica', vi: -1, nombre: 'L', precioCentavos: 4250, cantidad: 1, ...cambios });
  assert.deepEqual(lineasInvalidas([l(), l({ productoId: 'hb', variante: 'rojo', vi: 0, precioCentavos: 2750 })], productos), []);
  const malas = [
    l({ precioCentavos: 100 }), l({ cantidad: 6 }), l({ cantidad: 11 }), l({ productoId: 'bor', precioCentavos: 100 }), l({ productoId: 'no' }),
    l({ productoId: 'hb', variante: 'rosa', vi: 1, precioCentavos: 3000 }),
    l({ productoId: 'hb', variante: 'rojo', vi: 1, precioCentavos: 2750 }),
    l({ productoId: 'hb', variante: 'rojo', vi: -1, precioCentavos: 2750 }),
  ];
  for (const m of malas) assert.equal(lineasInvalidas([m], productos).length, 1, JSON.stringify(m));
});

test('el stock se mueve en el producto y en el color, y no baja de cero', () => {
  const p = { id: 'hb', nombre: 'Heart Buds', stock: 2, variantes: [{ id: 'rojo', nombre: 'Rojo', stock: 1 }, { id: 'rosa', nombre: 'Rosado', stock: 1 }, { id: 'azul', nombre: 'Azul', stock: null }] };
  const items = [{ productoId: 'hb', variante: 'rosa', cantidad: 1 }, { productoId: 'otro', variante: 'x', cantidad: 9 }];
  const r = moverStock(p, items, -1);
  assert.deepEqual([r.stock, r.variantes.map((v) => v.stock)], [1, [1, 0, null]]);
  assert.deepEqual(moverStock({ ...p, ...r }, items, 1).variantes.map((v) => v.stock), [1, 1, null]);
  assert.throws(() => moverStock(p, [{ productoId: 'hb', variante: 'rosa', cantidad: 2 }], -1), /Rosado/);
  assert.deepEqual(moverStock({ id: 'x', stock: null }, [{ productoId: 'x', cantidad: 3 }], -1), { stock: null });
});

test('estados de pago y tope de productos por pedido coinciden con las reglas', () => {
  assert.deepEqual(ESTADOS_PAGO, ['pendiente', 'pagado', 'rechazado']);
  const reglas = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.ok(reglas.includes(`items.size() <= ${MAX_ITEMS}`), 'el tope de líneas de las reglas y el de la tienda deben coincidir');
  assert.ok(reglas.includes("['pendiente', 'pagado', 'rechazado']"));
});

test('armarPedido acepta PayPal y rechaza pagos desconocidos', () => {
  assert.equal(armarPedido({ ...ENTRADA, pago: 'paypal' }).pago, 'paypal');
  assert.throws(() => armarPedido({ ...ENTRADA, pago: 'bitcoin' }), /Pago desconocido/);
});
