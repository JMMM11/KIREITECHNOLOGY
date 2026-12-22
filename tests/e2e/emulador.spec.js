// Aislamiento entre cuentas desde la interfaz, con Firebase Auth y Firestore emulados (reglas reales).
// npm run test:e2e:emulador (necesita Java). No toca la base de datos real.
import { expect, test } from '@playwright/test';

const FIRESTORE = 'http://127.0.0.1:8080/v1/projects/demo-kirei/databases/(default)/documents';
const AUTH = 'http://127.0.0.1:9099/emulator/v1/projects/demo-kirei';
// "Bearer owner" solo existe en el emulador: deja preparar datos saltándose las reglas.
const DUENO_EMULADOR = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

test.beforeAll(async ({ request }) => {
  await request.delete(`${FIRESTORE.replace('/v1/', '/emulator/v1/')}`);
  await request.delete(`${AUTH}/accounts`);
  await request.post(`${FIRESTORE}/productos?documentId=audifonos-prueba`, {
    headers: DUENO_EMULADOR,
    data: { fields: {
      nombre: { stringValue: 'Audífonos de prueba' }, categoriaId: { stringValue: 'audifonos' }, precioCentavos: { integerValue: '2000' },
      estado: { stringValue: 'publicado' }, descripcion: { stringValue: 'Producto de prueba.' }, fotos: { arrayValue: {} },
    } },
  });
});

async function crearCuenta(page, nombre, correo) {
  await page.goto('/cuenta');
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill(nombre);
  await page.getByRole('textbox', { name: 'Correo', exact: true }).fill(correo);
  await page.locator('input[type="password"]').fill('clave-segura-123');
  await page.getByRole('checkbox', { name: /acepto la política de privacidad/ }).check();
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page.getByText(`Hola, ${nombre}`).first()).toBeVisible({ timeout: 15000 });
}

test('una cuenta no ve el pedido de otra ni entra al panel', async ({ browser }) => {
  // Ana compra con su cuenta.
  const ana = await (await browser.newContext()).newPage();
  await ana.context().route(/wa\.me|whatsapp\.com/, (r) => r.fulfill({ status: 200, body: 'ok' }));
  await crearCuenta(ana, 'Ana', 'ana@ejemplo.com');
  await ana.goto('/producto/audifonos-prueba');
  await ana.getByRole('button', { name: 'Agregar al carrito' }).click();
  await ana.goto('/checkout');
  await ana.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Ana Pérez');
  await ana.locator('input[type="tel"]').fill('6123 4567');
  await ana.getByRole('button', { name: /Continuar a entrega/ }).click();
  await ana.getByRole('button', { name: /Continuar a pago/ }).click();
  await ana.getByRole('checkbox', { name: /acepto que Kirei Technology/i }).check();
  await ana.getByRole('checkbox', { name: /Acepto los términos y condiciones/i }).check();
  const ventana = ana.context().waitForEvent('page');
  await ana.getByRole('button', { name: /Enviar pedido/ }).click();
  await (await ventana).close();
  await expect(ana.getByRole('heading', { name: 'Pedido KT-1001 recibido.' })).toBeVisible();
  await ana.goto('/cuenta/pedidos/KT-1001');
  await expect(ana.getByText('Audífonos de prueba').first()).toBeVisible();

  // Beto, con otra cuenta, prueba la misma dirección y el panel.
  const beto = await (await browser.newContext()).newPage();
  await crearCuenta(beto, 'Beto', 'beto@ejemplo.com');
  await beto.goto('/cuenta/pedidos/KT-1001');
  await expect(beto.getByText('No encontramos ese pedido.')).toBeVisible();
  await expect(beto.getByText('Audífonos de prueba')).toHaveCount(0);
  await expect(beto.getByText('Ir al panel de administración')).toHaveCount(0);
  await beto.goto('/admin');
  await expect(beto.getByRole('heading', { name: 'Sin acceso al panel' })).toBeVisible();

  // Y lo que la interfaz no muestra tampoco se puede pedir directo a la base de datos con la sesión de Beto.
  const { token, uid } = await beto.evaluate(async () => {
    const db = await new Promise((listo) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => listo(r.result); });
    const todo = await new Promise((listo) => { const q = db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); q.onsuccess = () => listo(q.result); });
    const sesion = todo.find((x) => x.value?.stsTokenManager)?.value;
    return { token: sesion?.stsTokenManager.accessToken, uid: sesion?.uid };
  });
  expect(token).toBeTruthy();
  const conBeto = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const leer = await beto.request.get(`${FIRESTORE}/pedidos/KT-1001`, { headers: conBeto });
  expect(leer.status()).toBe(403);
  const hacerseAdmin = await beto.request.patch(`${FIRESTORE}/admins/${uid}`, { headers: conBeto, data: { fields: { nombre: { stringValue: 'Beto' }, correo: { stringValue: '' } } } });
  const subirPrecio = await beto.request.patch(`${FIRESTORE}/productos/audifonos-prueba?updateMask.fieldPaths=precioCentavos`, { headers: conBeto, data: { fields: { precioCentavos: { integerValue: '1' } } } });
  expect(subirPrecio.status()).toBe(403);
  expect(hacerseAdmin.status()).toBe(403);
});

test('un admin ve el resumen y cambia unidades en inventario', async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  await crearCuenta(admin, 'Carla', 'carla@prueba.test');
  const uid = await admin.evaluate(async () => {
    const db = await new Promise((listo) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => listo(r.result); });
    const todo = await new Promise((listo) => { const q = db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); q.onsuccess = () => listo(q.result); });
    return todo.find((x) => x.value?.stsTokenManager)?.value.uid;
  });
  await admin.request.patch(`${FIRESTORE}/admins/${uid}`, { headers: DUENO_EMULADOR, data: { fields: { nombre: { stringValue: 'Carla' } } } });

  await admin.goto('/admin');
  await expect(admin.getByRole('heading', { name: 'Resumen' })).toBeVisible({ timeout: 15000 });
  await expect(admin.getByRole('heading', { name: 'Ventas por mes' })).toBeVisible();
  if (process.env.CAPTURAS) await admin.screenshot({ path: 'test-results/panel-resumen.png', fullPage: true });

  await admin.getByRole('button', { name: 'Inventario', exact: true }).click();
  const campo = admin.getByLabel('Unidades de Audífonos de prueba');
  await campo.fill('2');
  await admin.getByRole('button', { name: 'Guardar' }).first().click();
  await expect(admin.getByText('Guardado.')).toBeVisible();
  if (process.env.CAPTURAS) await admin.screenshot({ path: 'test-results/panel-inventario.png', fullPage: true });
  const doc = await admin.request.get(`${FIRESTORE}/productos/audifonos-prueba`, { headers: DUENO_EMULADOR });
  expect((await doc.json()).fields.stock.integerValue).toBe('2');
});

test('el admin llena las especificaciones como tabla y la tienda las muestra', async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  await crearCuenta(admin, 'Dani', 'dani@prueba.test');
  const uid = await admin.evaluate(async () => {
    const db = await new Promise((listo) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => listo(r.result); });
    const todo = await new Promise((listo) => { const q = db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); q.onsuccess = () => listo(q.result); });
    return todo.find((x) => x.value?.stsTokenManager)?.value.uid;
  });
  await admin.request.patch(`${FIRESTORE}/admins/${uid}`, { headers: DUENO_EMULADOR, data: { fields: { nombre: { stringValue: 'Dani' } } } });

  await admin.goto('/admin');
  await admin.getByRole('button', { name: 'Productos', exact: true }).click();
  await admin.getByRole('button', { name: 'Editar' }).first().click();
  await admin.getByRole('button', { name: 'Agregar fila' }).click();
  await admin.getByLabel('Dato 1', { exact: true }).fill('Batería');
  await admin.getByLabel('Valor de Batería').fill('6 horas por carga');
  await admin.getByRole('button', { name: 'Agregar fila' }).click();
  await admin.getByLabel('Dato 2', { exact: true }).fill('Bluetooth');
  await admin.getByLabel('Valor de Bluetooth').fill('5.3');
  await admin.getByRole('button', { name: 'Subir Bluetooth' }).click();
  if (process.env.CAPTURAS) await admin.screenshot({ path: 'test-results/panel-editor.png', fullPage: true });
  await admin.getByRole('button', { name: /^Guardar/ }).click();
  await expect(admin.getByRole('heading', { name: 'Productos' })).toBeVisible();

  const doc = await admin.request.get(`${FIRESTORE}/productos/audifonos-prueba`, { headers: DUENO_EMULADOR });
  expect((await doc.json()).fields.descripcion.stringValue).toBe('Producto de prueba.\n\n- Bluetooth: 5.3\n- Batería: 6 horas por carga');
  await admin.goto('/producto/audifonos-prueba');
  await expect(admin.getByRole('row', { name: /Bluetooth\s*5\.3/ })).toBeVisible();
});

async function uidDe(page) {
  return page.evaluate(async () => {
    const db = await new Promise((listo) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => listo(r.result); });
    const todo = await new Promise((listo) => { const q = db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); q.onsuccess = () => listo(q.result); });
    return todo.find((x) => x.value?.stsTokenManager)?.value.uid;
  });
}

test('transferencia de punta a punta: el admin configura la cuenta, el cliente la ve, el admin marca pagado y se descuenta el stock', async ({ browser }) => {
  // Producto con colores y stock contado.
  await (await browser.newContext()).request.patch(`${FIRESTORE}/productos/bocina-prueba`, {
    headers: DUENO_EMULADOR,
    data: { fields: {
      nombre: { stringValue: 'Bocina de prueba' }, categoriaId: { stringValue: 'bocinas' }, precioCentavos: { integerValue: '6175' },
      estado: { stringValue: 'publicado' }, descripcion: { stringValue: 'Bocina.' }, fotos: { arrayValue: {} }, stock: { integerValue: '2' }, opcion: { stringValue: 'Diseño' },
      variantes: { arrayValue: { values: [
        { mapValue: { fields: { id: { stringValue: 'vulpix' }, nombre: { stringValue: 'Vulpix (blanco)' }, muestra: { stringValue: '#F4F4F4' }, stock: { integerValue: '1' } } } },
        { mapValue: { fields: { id: { stringValue: 'gengar' }, nombre: { stringValue: 'Gengar (morado)' }, muestra: { stringValue: '#6B3FA0' }, stock: { integerValue: '1' } } } },
      ] } },
    } },
  });

  const admin = await (await browser.newContext()).newPage();
  await crearCuenta(admin, 'Eva', 'eva@prueba.test');
  await admin.request.patch(`${FIRESTORE}/admins/${await uidDe(admin)}`, { headers: DUENO_EMULADOR, data: { fields: { nombre: { stringValue: 'Eva' } } } });
  await admin.goto('/admin');
  await admin.getByRole('button', { name: 'Configuración', exact: true }).click();
  await admin.getByRole('textbox', { name: 'Banco (opcional)' }).fill('Banco de Prueba');
  await admin.getByRole('textbox', { name: /^Titular de la cuenta/ }).fill('Kirei Prueba');
  await admin.getByRole('textbox', { name: /^Tipo de cuenta/ }).fill('Ahorros');
  await admin.getByRole('textbox', { name: /^Número de cuenta/ }).fill('04-00-123');
  await admin.getByRole('textbox', { name: /^RUC/ }).fill('8-888-888');
  await admin.getByRole('textbox', { name: /^DV/ }).fill('12');
  await admin.getByRole('button', { name: 'Guardar configuración' }).first().click();
  await expect(admin.getByText('Guardado. La tienda ya usa estos datos.')).toBeVisible();

  // El cliente compra el Gengar por transferencia y ve los datos que puso el admin.
  const cliente = await (await browser.newContext()).newPage();
  await cliente.context().route(/wa\.me|whatsapp\.com/, (r) => r.fulfill({ status: 200, body: 'ok' }));
  await cliente.goto('/producto/bocina-prueba');
  await cliente.getByTitle('Gengar (morado)').click();
  await cliente.getByRole('button', { name: 'Agregar al carrito' }).click();
  await cliente.goto('/checkout');
  await cliente.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Luis Gómez');
  await cliente.locator('input[type="tel"]').fill('6234 5678');
  await cliente.getByRole('button', { name: /Continuar a entrega/ }).click();
  await cliente.getByRole('button', { name: /Continuar a pago/ }).click();
  await cliente.getByRole('radio', { name: /Transferencia bancaria/ }).check();
  await expect(cliente.getByText('04-00-123')).toBeVisible();
  await cliente.getByRole('checkbox', { name: /Quiero factura/ }).check();
  await cliente.getByRole('textbox', { name: 'Nombre o razón social' }).fill('Luis Gómez');
  await cliente.getByRole('textbox', { name: 'RUC o cédula' }).fill('8-765-432');
  await cliente.getByRole('checkbox', { name: /Acepto los términos y condiciones/i }).check();
  await cliente.getByRole('checkbox', { name: /acepto que Kirei Technology/i }).check();
  const ventana = cliente.context().waitForEvent('page');
  await cliente.getByRole('button', { name: /Enviar pedido de \$61\.75/ }).click();
  await (await ventana).close();
  const titulo = await cliente.getByRole('heading', { name: /Pedido KT-\d+ recibido\./ }).textContent();
  const id = titulo.match(/KT-\d+/)[0];
  await expect(cliente.getByText(/Pago por transferencia:/)).toBeVisible();
  await expect(cliente.getByText(/RUC 8-888-888 DV 12/)).toBeVisible();   // pie de página

  // El admin lo ve pendiente de pago, lo marca pagado y confirmado: se descuenta el Gengar.
  await admin.getByRole('button', { name: 'Pedidos', exact: true }).click();
  const fila = admin.getByRole('listitem').filter({ hasText: `Pedido ${id}` });
  await expect(fila.getByText('Pago pendiente')).toBeVisible();
  await expect(fila.getByText('Pide factura:')).toBeVisible();
  await fila.getByLabel('Estado del pedido').selectOption('confirmado');
  await fila.getByRole('combobox', { name: /^Pago/ }).selectOption('pagado');
  admin.once('dialog', (d) => d.accept());   // "¿Ya viste la transferencia...?"
  await fila.getByRole('button', { name: 'Guardar' }).click();
  await expect(fila.getByText('Guardado. Se descontaron las unidades.')).toBeVisible();

  const pedido = (await (await admin.request.get(`${FIRESTORE}/pedidos/${id}`, { headers: DUENO_EMULADOR })).json()).fields;
  expect([pedido.estado.stringValue, pedido.pagoEstado.stringValue, pedido.pago.stringValue]).toEqual(['confirmado', 'pagado', 'transferencia']);
  expect(pedido.historial.arrayValue.values).toHaveLength(1);
  expect(pedido.factura.mapValue.fields.documento.stringValue).toBe('8-765-432');
  const producto = (await (await admin.request.get(`${FIRESTORE}/productos/bocina-prueba`, { headers: DUENO_EMULADOR })).json()).fields;
  expect(producto.stock.integerValue).toBe('1');
  expect(producto.variantes.arrayValue.values.map((v) => v.mapValue.fields.stock.integerValue)).toEqual(['1', '0']);

  // Costos: solo el admin; la ganancia sale en el panel y el cliente no puede leerlos.
  await admin.getByRole('button', { name: 'Costos', exact: true }).click();
  await admin.getByLabel('Costo de Bocina de prueba en dólares').fill('16.52');
  await admin.getByRole('listitem').filter({ hasText: 'Bocina de prueba' }).getByRole('button', { name: 'Guardar' }).click();
  await expect(admin.getByText(/ganas \$45\.23 por unidad/)).toBeVisible();
  const costoPublico = await cliente.request.get(`${FIRESTORE}/costos/bocina-prueba`);
  expect(costoPublico.status()).toBe(403);
});

test('un admin cambia la franja de Inicio y la privacidad sin tocar código', async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  await crearCuenta(admin, 'Dora', 'dora@prueba.test');
  const uid = await admin.evaluate(async () => {
    const db = await new Promise((listo) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => listo(r.result); });
    const todo = await new Promise((listo) => { const q = db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); q.onsuccess = () => listo(q.result); });
    return todo.find((x) => x.value?.stsTokenManager)?.value.uid;
  });
  await admin.request.patch(`${FIRESTORE}/admins/${uid}`, { headers: DUENO_EMULADOR, data: { fields: { nombre: { stringValue: 'Dora' } } } });

  await admin.goto('/admin');
  await admin.getByRole('button', { name: 'Configuración', exact: true }).click();
  await admin.getByLabel('Aviso de Operación N.º').fill('0-000-0000-2023-000000000');
  await admin.getByLabel('Garantía: número').fill('30');
  await admin.getByLabel('Garantía: unidad').fill('días');
  await admin.getByLabel('Garantía: texto').fill('de garantía por defectos de fábrica');
  await admin.getByLabel('Política de privacidad').fill('## Quiénes somos\nTexto de prueba del panel, escrito por {responsable}.');
  if (process.env.CAPTURAS) await admin.screenshot({ path: 'test-results/panel-configuracion.png', fullPage: true });
  await admin.getByRole('button', { name: 'Guardar configuración' }).first().click();
  await expect(admin.getByText('Guardado. La tienda ya usa estos datos.')).toBeVisible();

  await admin.goto('/');
  await expect(admin.getByText('de garantía por defectos de fábrica')).toBeVisible();
  await admin.goto('/legal/privacidad');
  await expect(admin.getByRole('heading', { name: 'Quiénes somos' })).toBeVisible();
  await expect(admin.getByText('Texto de prueba del panel')).toBeVisible();
  await admin.goto('/legal/terminos');
  await expect(admin.getByText(/Aviso de Operación N\.º 0-000-0000-2023-000000000/)).toBeVisible();
});
