// Prueba firestore.rules contra el emulador de Firestore. Correr con: npm run test:reglas (necesita Java).
import { after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, serverTimestamp, setDoc, terminate, updateDoc, where, writeBatch } from 'firebase/firestore';
import { armarPedido } from '../../src/lib/pedidos.js';
import { cambiarPedido, guardarPedido, listarPedidos } from '../../src/services/pedidos.js';
import { guardarConfiguracion } from '../../src/services/configuracion.js';
import { configInicial } from '../../src/lib/configuracion.js';

const PROYECTO = 'demo-kirei';
const [HOST, PUERTO] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':');
const ADMIN = 'SiAnST1DF5RATL2pq75ehocMwD73';

const apps = [];
function base(uid) {
  const app = initializeApp({ projectId: PROYECTO }, `prueba-${apps.length}`);
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, HOST, Number(PUERTO), uid ? { mockUserToken: { user_id: uid, sub: uid } } : undefined);
  return db;
}

const rechaza = (promesa) => assert.rejects(promesa, (e) => e.code === 'permission-denied');

const ENTRADA = {
  cliente: { nombre: 'Ana Pérez', telefono: '6123 4567', correo: '', direccion: '' },
  entrega: 'retiro', pago: 'linea', nota: '',
  items: [{ productoId: 'lenovo-gm2-pro', variante: 'unica', vi: -1, nombre: 'Lenovo GM2 Pro', varianteNombre: '', precioCentavos: 2000, cantidad: 2 }],
  totales: { subtotal: 4000, envio: 0, cargoContraEntrega: 0 },
};
const datos = (cambios = {}) => ({ ...armarPedido(ENTRADA), ...cambios });

let cliente, admin;
beforeEach(async () => {
  await fetch(`http://${HOST}:${PUERTO}/emulator/v1/projects/${PROYECTO}/databases/(default)/documents`, { method: 'DELETE' });
  cliente = base(null);
  admin = base(ADMIN);
  // Productos reales para que las reglas comparen precio y stock.
  await setDoc(doc(admin, 'productos', 'lenovo-gm2-pro'), { nombre: 'Lenovo GM2 Pro', estado: 'publicado', precioCentavos: 2000, stock: 10 });
  await setDoc(doc(admin, 'productos', 'heart-buds'), {
    nombre: 'Heart Buds', estado: 'publicado', precioCentavos: 2500, stock: 2,
    variantes: [{ id: 'rojo', nombre: 'Rojo', stock: 1 }, { id: 'rosa', nombre: 'Rosado', precioCentavos: 3000, stock: 1 }],
  });
  await setDoc(doc(admin, 'productos', 'borrador'), { nombre: 'Borrador', estado: 'borrador', precioCentavos: 100, stock: null });
});

// Pedido con una línea de color (vi = posición del color en el producto).
const linea = (cambios = {}) => ({ productoId: 'heart-buds', variante: 'rosa', vi: 1, nombre: 'Heart Buds', varianteNombre: 'Rosado', precioCentavos: 3000, cantidad: 1, foto: null, ...cambios });
const conLineas = (items, extra = {}) => {
  const subtotal = items.reduce((n, i) => n + i.precioCentavos * i.cantidad, 0);
  return datos({ items, subtotalCentavos: subtotal, totalCentavos: subtotal, ...extra });
};
const cambio = (db, pedido, cambios, uid = ADMIN) => cambiarPedido(db, pedido, { estado: pedido.estado, pagoEstado: 'pendiente', ...cambios }, uid);
after(async () => {
  await Promise.all(apps.map(async (a) => { await terminate(getFirestore(a)); await deleteApp(a); }));
});

test('el cliente crea pedidos con número consecutivo que empieza en KT-1001', async () => {
  const p1 = await guardarPedido(cliente, datos());
  const p2 = await guardarPedido(cliente, datos());
  assert.equal(p1.id, 'KT-1001');
  assert.equal(p2.id, 'KT-1002');
  const guardado = (await getDoc(doc(admin, 'pedidos', 'KT-1002'))).data();
  assert.equal(guardado.numero, 1002);
  assert.equal(guardado.totalCentavos, 4000);
  assert.equal((await getDoc(doc(cliente, 'contadores', 'pedidos'))).data().ultimo, 1002);
});

test('se puede pedir con PayPal; un pago inventado se rechaza', async () => {
  const p = await guardarPedido(cliente, datos({ pago: 'paypal' }));
  assert.equal((await getDoc(doc(admin, 'pedidos', p.id))).data().pago, 'paypal');
  await assert.rejects(guardarPedido(cliente, datos({ pago: 'bitcoin' })));
});

test('dos compras a la vez no repiten número', async () => {
  const otro = base(null);
  await guardarPedido(cliente, datos());
  const ids = (await Promise.all([guardarPedido(cliente, datos()), guardarPedido(otro, datos())])).map((p) => p.id).sort();
  assert.deepEqual(ids, ['KT-1002', 'KT-1003']);
});

test('el cliente no puede leer, cambiar ni borrar pedidos', async () => {
  await guardarPedido(cliente, datos());
  await rechaza(getDoc(doc(cliente, 'pedidos', 'KT-1001')));
  await rechaza(listarPedidos(cliente));
  await rechaza(cambio(cliente, { id: 'KT-1001', estado: 'recibido', items: [] }, { estado: 'entregado' }, ''));
  await rechaza(setDoc(doc(cliente, 'pedidos', 'KT-1001'), { ...datos(), numero: 1001, creadoEn: serverTimestamp() }));
});

test('no se puede crear un pedido sin subir el contador, ni saltar o bajar números', async () => {
  await guardarPedido(cliente, datos());
  await rechaza(setDoc(doc(cliente, 'pedidos', 'KT-1002'), { ...datos(), numero: 1002, creadoEn: serverTimestamp() }));
  await rechaza(setDoc(doc(cliente, 'contadores', 'pedidos'), { ultimo: 1 }));
  const salto = writeBatch(cliente);
  salto.set(doc(cliente, 'pedidos', 'KT-1003'), { ...datos(), numero: 1003, creadoEn: serverTimestamp() });
  salto.set(doc(cliente, 'contadores', 'pedidos'), { ultimo: 1003 });
  await rechaza(salto.commit());
});

test('se rechazan pedidos con datos inválidos', async () => {
  const malos = [
    datos({ totalCentavos: 1 }),
    datos({ estado: 'entregado' }),
    datos({ items: [] }),
    datos({ pago: 'regalo' }),
    datos({ extra: true }),
    datos({ cliente: { ...datos().cliente, nombre: 'A' } }),
    datos({ entrega: 'domicilio', envioCentavos: 500, totalCentavos: 4500 }),
  ];
  for (const malo of malos) await rechaza(guardarPedido(cliente, malo, 1));
  assert.equal((await getDoc(doc(cliente, 'contadores', 'pedidos'))).exists(), false);
});

test('el administrador lista pedidos y cambia solo estado y seguimiento', async () => {
  await guardarPedido(cliente, datos());
  await guardarPedido(cliente, datos());
  assert.deepEqual((await listarPedidos(admin)).map((p) => p.id), ['KT-1002', 'KT-1001']);
  const p = (await getDoc(doc(admin, 'pedidos', 'KT-1001'))).data();
  await cambio(admin, { id: 'KT-1001', ...p }, { estado: 'confirmado', seguimiento: ' Sale hoy ' });
  const guardado = (await getDoc(doc(admin, 'pedidos', 'KT-1001'))).data();
  assert.equal(guardado.estado, 'confirmado');
  assert.equal(guardado.seguimiento, 'Sale hoy');
  assert.equal(guardado.historial.length, 1);
  await rechaza(cambio(admin, { id: 'KT-1001', ...guardado }, { estado: 'perdido' }));
  await rechaza(updateDoc(doc(admin, 'pedidos', 'KT-1001'), { totalCentavos: 0 }));
});

test('cinco compras a la vez reciben cinco números distintos', async () => {
  const clientes = [cliente, ...Array.from({ length: 4 }, () => base(null))];
  const ids = (await Promise.all(clientes.map((c) => guardarPedido(c, datos())))).map((p) => p.id).sort();
  assert.deepEqual(ids, ['KT-1001', 'KT-1002', 'KT-1003', 'KT-1004', 'KT-1005']);
});

test('el cliente con cuenta ve solo sus pedidos; nadie firma pedidos a nombre de otro', async () => {
  const ana = base('ana');
  const beto = base('beto');
  await guardarPedido(ana, datos({ uid: 'ana' }));
  await guardarPedido(cliente, datos());
  const mios = (u, uid) => getDocs(query(collection(u, 'pedidos'), where('uid', '==', uid)));
  assert.deepEqual((await mios(ana, 'ana')).docs.map((d) => d.id), ['KT-1001']);
  await rechaza(getDoc(doc(beto, 'pedidos', 'KT-1001')));
  await rechaza(mios(beto, 'ana'));
  await rechaza(guardarPedido(beto, datos({ uid: 'ana' }), 1));
  await rechaza(guardarPedido(cliente, datos({ uid: 'ana' }), 1));
  await rechaza(cambio(ana, { id: 'KT-1001', estado: 'recibido', items: [] }, { estado: 'entregado' }, 'ana'));
});

test('un pedido sin la versión de privacidad aceptada se rechaza', async () => {
  const { consentimiento, ...sinConsentimiento } = datos();
  assert.ok(consentimiento);
  await rechaza(guardarPedido(cliente, sinConsentimiento, 1));
  await rechaza(guardarPedido(cliente, datos({ consentimiento: '' }), 1));
});

test('el pedido nace con pago pendiente, términos aceptados y la hora de aceptación', async () => {
  await guardarPedido(cliente, datos({ pago: 'transferencia', factura: { nombre: 'Ana Pérez', documento: '8-123-456' } }));
  const g = (await getDoc(doc(admin, 'pedidos', 'KT-1001'))).data();
  assert.deepEqual([g.pago, g.pagoEstado, g.terminos.length > 0, g.factura.documento], ['transferencia', 'pendiente', true, '8-123-456']);
  assert.ok(g.aceptadoEn);
  await rechaza(guardarPedido(cliente, datos({ pagoEstado: 'pagado' }), 1));
  await rechaza(guardarPedido(cliente, datos({ terminos: '' }), 1));
  await rechaza(guardarPedido(cliente, datos({ factura: { nombre: 'A', documento: '1' } }), 1));
});

test('un pedido con tarjeta nace pendiente y el cliente no puede marcarlo pagado', async () => {
  await guardarPedido(cliente, datos({ pago: 'tarjeta' }));
  const g = (await getDoc(doc(admin, 'pedidos', 'KT-1001'))).data();
  assert.deepEqual([g.pago, g.pagoEstado], ['tarjeta', 'pendiente']);
  await rechaza(updateDoc(doc(cliente, 'pedidos', 'KT-1001'), { pagoEstado: 'pagado' }));
  await rechaza(guardarPedido(cliente, datos({ pago: 'tarjeta', pagoEstado: 'pagado' }), 1));
});

test('precios y stock: el navegador no puede cambiarlos', async () => {
  const malos = [
    conLineas([linea({ precioCentavos: 100 })]),
    conLineas([linea({ vi: 0 })]),
    conLineas([linea({ variante: 'rojo', vi: 0, precioCentavos: 3000 })]),
    conLineas([linea({ cantidad: 2 })]),
    conLineas([{ ...ENTRADA.items[0], cantidad: 11 }]),
    conLineas([{ ...ENTRADA.items[0], productoId: 'borrador', precioCentavos: 100 }]),
    conLineas([{ ...ENTRADA.items[0], productoId: 'no-existe' }]),
    conLineas([linea()], { subtotalCentavos: 100, totalCentavos: 100 }),
    conLineas(Array.from({ length: 11 }, () => ({ ...ENTRADA.items[0], cantidad: 1 }))),
  ];
  for (const malo of malos) await rechaza(guardarPedido(cliente, malo, 1));
  await guardarPedido(cliente, conLineas([linea(), linea({ variante: 'rojo', vi: 0, precioCentavos: 2500, varianteNombre: 'Rojo' })]));
});

test('envío y contra entrega salen de la configuración, no del navegador', async () => {
  const domicilio = (envio) => datos({ entrega: 'domicilio', cliente: { ...datos().cliente, direccion: 'Calle 1' }, envioCentavos: envio, totalCentavos: 4000 + envio });
  await rechaza(guardarPedido(cliente, domicilio(0), 1));
  await guardarPedido(cliente, domicilio(500));
  await guardarConfiguracion(admin, { ...configInicial(), tarifas: { ...configInicial().tarifas, envioDomicilio: 700, contraEntregaMinimo: 5000 } });
  await rechaza(guardarPedido(cliente, domicilio(500), 1));
  await guardarPedido(cliente, domicilio(700));
  await rechaza(guardarPedido(cliente, datos({ pago: 'contra_entrega', cargoContraEntregaCentavos: 500, totalCentavos: 4500 }), 1));
});

test('al confirmar se descuenta el stock del color; si no alcanza no cambia nada; al cancelar vuelve', async () => {
  await guardarPedido(cliente, conLineas([linea()]));
  await guardarPedido(cliente, conLineas([linea()]));
  const leer = async (id) => ({ id, ...(await getDoc(doc(admin, 'pedidos', id))).data() });
  const stock = async () => (await getDoc(doc(admin, 'productos', 'heart-buds'))).data();

  await cambio(admin, await leer('KT-1001'), { estado: 'confirmado', pagoEstado: 'pagado' });
  let h = await stock();
  assert.deepEqual([h.stock, h.variantes[1].stock, h.variantes[0].stock], [1, 0, 1]);
  await assert.rejects(cambio(admin, await leer('KT-1002'), { estado: 'confirmado' }), /No hay unidades suficientes/);
  assert.equal((await leer('KT-1002')).estado, 'recibido');

  await cambio(admin, await leer('KT-1001'), { estado: 'cancelado', pagoEstado: 'rechazado' });
  h = await stock();
  assert.deepEqual([h.stock, h.variantes[1].stock], [2, 1]);
  const g = await leer('KT-1001');
  assert.deepEqual(g.historial.map((x) => [x.estado, x.pagoEstado]), [['confirmado', 'pagado'], ['cancelado', 'rechazado']]);
});

test('el historial no se puede borrar ni reescribir, y el pago solo toma estados conocidos', async () => {
  await guardarPedido(cliente, datos());
  const p = { id: 'KT-1001', ...(await getDoc(doc(admin, 'pedidos', 'KT-1001'))).data() };
  await cambio(admin, p, { pagoEstado: 'pagado' });
  await rechaza(updateDoc(doc(admin, 'pedidos', 'KT-1001'), { historial: [], actualizadoEn: serverTimestamp() }));
  await rechaza(cambio(admin, p, { pagoEstado: 'regalado' }));
  await rechaza(cambio(admin, p, { pagoEstado: 'pagado' }, 'otro-uid'));
});
