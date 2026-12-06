import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoProducto, listarProductos, obtenerProducto } from '../src/services/tienda.js';
import { filtrarCatalogo, precioDe, quedanPocas, variosPrecios } from '../src/lib/catalogo.js';
import { PRODUCTOS } from '../src/data/productos.js';

test('el estado lo decide la capa de datos', () => {
  assert.equal(estadoProducto({ stock: 0 }), 'agotado');
  assert.equal(estadoProducto({ stock: 5, precioCentavos: 800, precioAntesCentavos: 1000 }), 'oferta');
  assert.equal(estadoProducto({ stock: 2 }), 'ultimas');
  assert.equal(estadoProducto({ stock: null, nuevo: true }), 'nuevo');
  assert.equal(estadoProducto({ stock: null }), null);
  // Con 3 o más, el cliente no ve aviso de unidades: el número es para el admin.
  assert.equal(estadoProducto({ stock: 3 }), null);
  assert.equal(estadoProducto({ stock: 15 }), null);
});

test('cada opción usa su precio o el del producto', () => {
  const p = { precioCentavos: 2500, variantes: [{ id: 'negro', precioCentavos: 3000 }, { id: 'blanco' }] };
  assert.equal(precioDe(p, p.variantes[0]), 3000);
  assert.equal(precioDe(p, p.variantes[1]), 2500);
  assert.equal(variosPrecios(p), true);
  assert.equal(variosPrecios({ precioCentavos: 2000, variantes: [{ id: 'a' }, { id: 'b' }] }), false);
  assert.equal(variosPrecios({ precioCentavos: 2000 }), false);
  assert.deepEqual([0, 1, 2, 3, null].map(quedanPocas), [false, true, true, false, false]);
});

test('el precio base de un producto con opciones es el menor de ellas', () => {
  for (const p of PRODUCTOS.filter((x) => x.variantes?.some((v) => v.precioCentavos != null))) {
    assert.equal(p.precioCentavos, Math.min(...p.variantes.map((v) => precioDe(p, v))), p.id);
  }
});

test('solo se listan productos publicados', async () => {
  const lista = await listarProductos();
  assert.ok(lista.length > 0);
  assert.ok(lista.every((p) => p.estado === 'publicado'));
  assert.equal(PRODUCTOS.filter((p) => p.estado !== 'publicado').length + lista.length, PRODUCTOS.length);
  assert.equal(await obtenerProducto('no-existe'), null);
});

test('precios en centavos enteros o pendientes', () => {
  for (const p of PRODUCTOS) assert.ok(p.precioCentavos === null || Number.isInteger(p.precioCentavos), p.id);
});

test('búsqueda sin tildes y orden por precio con pendientes al final', async () => {
  const lista = await listarProductos();
  assert.ok(filtrarCatalogo(lista, { texto: 'audifonos' }).length >= 2);
  const orden = filtrarCatalogo([...lista, { id: 'sin-precio', nombre: 'Sin precio', precioCentavos: null }], { orden: 'precio-asc' });
  const conPrecio = orden.filter((p) => p.precioCentavos != null).map((p) => p.precioCentavos);
  assert.deepEqual(conPrecio, [...conPrecio].sort((a, b) => a - b));
  assert.equal(orden.at(-1).precioCentavos, null);
});

test('la búsqueda encuentra por marca', async () => {
  const lista = await listarProductos();
  assert.deepEqual(filtrarCatalogo(lista, { texto: 'mevaden' }).map((p) => p.id), ['mevaden-132-dorado']);
  assert.equal(filtrarCatalogo(lista, { texto: 'Lenovo' }).length, 2);
});

test('anime va de la mano de tecnología: los Pokémon salen en su categoría y en anime', async () => {
  const lista = await listarProductos();
  const anime = filtrarCatalogo(lista, { categoria: 'anime' }).map((p) => p.id).sort();
  assert.deepEqual(anime, ['audifonos-pokemon-gengar-vulpix', 'bocina-gengar', 'funda-airpods-pro-3-pokebola', 'fundas-airpods-pokemon', 'llavero-kirby', 'reloj-bolsillo-luffy']);
  assert.ok(filtrarCatalogo(lista, { categoria: 'bocinas' }).some((p) => p.id === 'bocina-gengar'));
  assert.ok(filtrarCatalogo(lista, { categoria: 'accesorios-pc' }).some((p) => p.id === 'funda-airpods-pro-3-pokebola'));
  assert.equal(filtrarCatalogo(lista, { categoria: 'relojes' }).length, 15);
});

test('cada foto de producto y de portada existe', async () => {
  const { existsSync } = await import('node:fs');
  const { FOTOS_REPARACION, SERVICIOS, GRUPOS_SERVICIO } = await import('../src/data/servicios.js');
  const fotos = [...PRODUCTOS.flatMap((p) => p.fotos ?? []), ...Object.values(FOTOS_REPARACION), ...[...GRUPOS_SERVICIO, ...SERVICIOS].map((x) => x.foto).filter(Boolean)];
  for (const f of fotos) assert.ok(existsSync(new URL(`../${f.src}`, import.meta.url)), `${f.src} no existe`);
  // Las PNG de Productos/ llevan su WebP sin pérdida; si falta, corre scripts/fotos-web.py (si no, la foto sale rota).
  const { rutaOptimizada } = await import('../src/lib/fotos.js');
  for (const f of fotos.filter((x) => rutaOptimizada(x.src))) assert.ok(existsSync(new URL(`../${rutaOptimizada(f.src)}`, import.meta.url)), `falta ${rutaOptimizada(f.src)}`);
  // Reparaciones y perfumes se sirven en copia liviana: si falta una, corre scripts/fotos-web.py. Productos/ va en original.
  const { anchosWeb, rutaWeb } = await import('../src/lib/fotos.js');
  for (const f of fotos.filter((x) => !x.src.startsWith('Productos/'))) {
    for (const w of anchosWeb(f.src)) assert.ok(existsSync(new URL(`../${rutaWeb(f.src, w)}`, import.meta.url)), `falta ${rutaWeb(f.src, w)}`);
  }
});

test('ruta de la copia liviana de una foto', async () => {
  const { anchosWeb, rutaWeb } = await import('../src/lib/fotos.js');
  assert.equal(rutaWeb('Productos/Lenovo GM2 Pro (1).png', 640), 'Productos/web/Lenovo GM2 Pro (1).png-640.jpg');
  assert.notEqual(rutaWeb('Productos/X (1).png', 640), rutaWeb('Productos/X (1).jpeg', 640));
  assert.deepEqual(anchosWeb('Productos/principal2.png'), [960, 1920]);
  assert.deepEqual(anchosWeb('Productos/Reloj-mavifin.avif'), [640, 1280]);
});

test('el UID del dueño es el mismo en el código y en firestore.rules', async () => {
  const { readFileSync } = await import('node:fs');
  const { SITIO } = await import('../src/data/sitio.js');
  const reglas = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.ok(reglas.includes(`request.auth.uid == '${SITIO.duenoUid}'`));
});

test('datos de producto para Google: precio, rango y disponibilidad', async () => {
  const { datosProducto } = await import('../src/lib/seo.js');
  const porId = (id) => PRODUCTOS.find((p) => p.id === id);
  const gm2 = datosProducto(porId('lenovo-gm2-pro'));
  assert.equal(gm2['@type'], 'Product');
  assert.deepEqual([gm2.offers['@type'], gm2.offers.price], ['Offer', '25.00']);
  const xt62 = datosProducto(porId('lenovo-xt62'));   // colores con el mismo precio: oferta simple
  assert.equal(xt62.offers.price, '25.00');
  assert.ok(gm2.image[0].startsWith('https://') && gm2.image[0].includes('/Productos/') && !gm2.image[0].includes('/web/'));
  const solo = { ...porId('heart-buds'), variantes: undefined };   // sin colores: un solo precio
  assert.equal(datosProducto({ ...solo, stock: null }).offers.availability, 'https://schema.org/BackOrder');   // sin unidades contadas: por pedido
  assert.equal(datosProducto(solo).offers.price, '25.00');
  assert.equal(datosProducto({ ...solo, precioCentavos: null }).offers, undefined);   // precio [pendiente]: sin oferta
  assert.equal(datosProducto({ ...solo, stock: 0 }).offers.availability, 'https://schema.org/OutOfStock');
});

test('descripción: párrafos, listas, resumen y versión plana', async () => {
  const { partirDescripcion, resumenDescripcion, descripcionPlana } = await import('../src/lib/catalogo.js');
  const t = 'Uno dos.\nTres.\n\n- Batería: 6 h\n- IP54\n\nFinal.';
  assert.deepEqual(partirDescripcion(t), [
    { tipo: 'parrafo', texto: 'Uno dos. Tres.' },
    { tipo: 'lista', items: ['Batería: 6 h', 'IP54'] },
    { tipo: 'parrafo', texto: 'Final.' },
  ]);
  assert.equal(resumenDescripcion(t), 'Uno dos. Tres.');
  assert.equal(descripcionPlana(t), 'Uno dos. Tres. Batería: 6 h. IP54 Final.');
  assert.deepEqual(partirDescripcion(''), []);
});

test('editor: la descripción se separa en presentación, tabla y nota, y vuelve igual', async () => {
  const { leerDescripcion, armarDescripcion } = await import('../src/lib/catalogo.js');
  const t = 'Intro.\n\n- Bluetooth: 5.3\n- Colores: negro y blanco\n\nEntrega inmediata.';
  const d = leerDescripcion(t);
  assert.deepEqual(d, { intro: 'Intro.', specs: [{ dato: 'Bluetooth', valor: '5.3' }, { dato: 'Colores', valor: 'negro y blanco' }], nota: 'Entrega inmediata.' });
  assert.equal(armarDescripcion(d), t);
  // Filas vacías fuera, ":" sobrante y saltos de línea no rompen el formato.
  assert.equal(armarDescripcion({ intro: ' A ', specs: [{ dato: 'Peso:', valor: '90 g\n' }, { dato: 'Vacío', valor: ' ' }], nota: '' }), 'A\n\n- Peso: 90 g');
  assert.deepEqual(leerDescripcion('Solo texto corto.'), { intro: 'Solo texto corto.', specs: [], nota: '' });
  for (const p of PRODUCTOS) assert.equal(armarDescripcion(leerDescripcion(p.descripcion)), p.descripcion, p.id);
});

test('cada categoría pertenece a una sección y Aroma existe para los perfumes', async () => {
  const { SECCIONES, CATEGORIAS } = await import('../src/data/catalogos.js');
  const ids = SECCIONES.map((x) => x.id);
  assert.deepEqual(ids, ['tecnologia', 'aroma', 'anime']);
  for (const c of CATEGORIAS) assert.ok(ids.includes(c.seccion), c.id);
  for (const x of SECCIONES) assert.ok(CATEGORIAS.some((c) => c.seccion === x.id), `${x.id} sin categoría`);
});

test('vista previa al compartir: cada producto con su nombre, precio, foto y datos para Google', async () => {
  const { htmlProducto } = await import('../src/lib/seo.js');
  const { readFileSync } = await import('node:fs');
  const plantilla = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8').replaceAll('%VITE_SITIO_URL%', 'https://ejemplo.web.app');
  const p = PRODUCTOS.find((x) => x.id === 'bocina-gengar');
  const html = htmlProducto(plantilla, p);
  assert.match(html, /<title>Bocina Bluetooth Pokémon Gengar y Vulpix \| Kirei Technology<\/title>/);
  assert.match(html, /<meta property="og:type" content="product">/);
  assert.match(html, /<meta property="og:description" content="B\/\. 61\.75 · Mini bocina/);
  assert.match(html, /<meta property="og:image" content="[^"]+\/Productos\/[^"]+\.png">/);
  assert.match(html, /<link rel="canonical" href="[^"]+\/producto\/bocina-gengar">/);
  assert.match(html, /"@type":"Product"/);
  // La ficha queda en el HTML para Google Imágenes: título y cada foto con el nombre del producto.
  assert.match(html, /<div id="root">[\s\S]*<\/svg>\s*<\/div><article[^>]*><h1>Bocina Bluetooth Pokémon Gengar y Vulpix<\/h1>/);
  assert.equal((html.match(/<img [^>]*alt="Bocina Bluetooth Pokémon Gengar y Vulpix[^"]*"/g) ?? []).length, p.fotos.length);
  // Un texto con etiquetas no rompe la página.
  const raro = htmlProducto(plantilla, { id: 'x', nombre: 'A "</script>', descripcion: 'B', precioCentavos: 100, fotos: [] });
  assert.ok(!raro.includes('"</script>'));
  assert.match(raro, /<title>A &quot;&lt;\/script&gt; \| Kirei Technology<\/title>/);
});

test('respaldo: las fechas quedan legibles y se respaldan todas las colecciones que usan las reglas', async () => {
  const { aJson, COLECCIONES } = await import('../scripts/respaldo.mjs');
  const fecha = { toDate: () => new Date('2026-11-28T10:00:00Z') };
  assert.deepEqual(aJson({ a: fecha, b: [fecha, 1], c: { d: 'x' } }), { a: { __fecha: '2026-11-28T10:00:00.000Z' }, b: [{ __fecha: '2026-11-28T10:00:00.000Z' }, 1], c: { d: 'x' } });
  const { readFileSync } = await import('node:fs');
  const reglas = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  for (const m of reglas.matchAll(/match \/(?!databases)([a-z]+)\//g)) assert.ok(COLECCIONES.includes(m[1]), `el respaldo no incluye ${m[1]}`);
});

test('logos de la marca: cada tamaño encaja el dibujo sin deformarlo y existen los archivos', async () => {
  const { viewBoxCentrado } = await import('../scripts/marca.mjs');
  const { existsSync } = await import('node:fs');
  for (const [w, h] of [[120, 40], [200, 67], [300, 100]]) {
    const [, , vw, vh] = viewBoxCentrado(w, h).split(' ').map(Number);
    assert.ok(Math.abs(vw / vh - w / h) < 0.01, `${w}x${h} se deforma`);
    assert.ok(vw >= 394 && vh >= 78, `${w}x${h} recorta el logo`);
    assert.ok(existsSync(new URL(`../public/marca/kirei-logo-${w}x${h}.svg`, import.meta.url)));
  }
  for (const n of ['kirei-logo-64x64.svg', 'kirei-logo-1024x1024.png']) assert.ok(existsSync(new URL(`../public/marca/${n}`, import.meta.url)), n);
});
