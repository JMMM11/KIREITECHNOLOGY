import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datosLista, datosReparaciones, desdeFirestore, feedGoogle, htmlPagina, sitemapXml } from '../src/lib/seo.js';
import { SITIO } from '../src/data/sitio.js';
import { tituloCompleto } from '../src/data/paginas.js';

const plantilla = `<html><head><title>X</title><link rel="canonical" href="/"><meta name="description" content="general">
<meta property="og:url" content="/"><meta property="og:title" content="X"><meta property="og:description" content="general"></head><body></body></html>`;

test('cada página lleva su título, descripción y canonical propios', () => {
  const html = htmlPagina(plantilla, { titulo: 'Relojes | Kirei', descripcion: 'Relojes "en" Panamá', url: `${SITIO.url}/tecnologia/relojes` }, [{ a: '</script>' }]);
  assert.match(html, /<title>Relojes \| Kirei<\/title>/);
  assert.match(html, /canonical" href="https:\/\/[^"]+\/tecnologia\/relojes"/);
  assert.match(html, /name="description" content="Relojes &quot;en&quot; Panamá"/);
  assert.match(html, /og:url" content="[^"]+\/tecnologia\/relojes"/);
  assert.ok(!html.includes('</script>"'));   // un texto no puede cerrar el <script> de datos
});

test('títulos con la marca salvo que sean muy largos', () => {
  assert.equal(tituloCompleto('Aroma'), 'Aroma | Kirei Technology');
  assert.equal(tituloCompleto(null), 'Kirei Technology | Tecnología en Panamá');
  const largo = 'x'.repeat(50);
  assert.equal(tituloCompleto(largo), largo);
});

test('sitemap con fotos y fecha, y XML escapado', () => {
  const s = sitemapXml([{ loc: 'https://a.com/p?a=1&b=2', lastmod: '2026-12-01', imagenes: ['https://a.com/f.png'] }, { loc: 'https://a.com/' }]);
  assert.match(s, /xmlns:image=/);
  assert.match(s, /<loc>https:\/\/a.com\/p\?a=1&amp;b=2<\/loc>/);
  assert.match(s, /<lastmod>2026-12-01<\/lastmod>/);
  assert.match(s, /<image:loc>https:\/\/a.com\/f.png<\/image:loc>/);
  assert.equal(s.match(/<url>/g).length, 2);
});

test('feed de Merchant Center: solo productos con precio y foto', () => {
  const foto = [{ src: 'https://res.cloudinary.com/x/a.jpg' }];
  const feed = feedGoogle([
    { id: 'a', nombre: 'Reloj & más', descripcion: 'Bonito', precioCentavos: 2750, stock: 3, marca: 'LIGE', fotos: foto },
    { id: 'b', nombre: 'Perfume', descripcion: 'x', precioCentavos: null, stock: null, fotos: foto },
    { id: 'c', nombre: 'Sin foto', descripcion: 'x', precioCentavos: 100, fotos: [] },
    { id: 'd', nombre: 'Por pedido', descripcion: 'x', precioCentavos: 500, stock: null, fotos: foto },
  ], new Date('2026-12-01T00:00:00Z'));
  assert.equal(feed.match(/<item>/g).length, 2);
  assert.match(feed, /<title>Reloj &amp; más<\/title>/);
  assert.match(feed, /<g:price>27.50 USD<\/g:price>/);
  assert.match(feed, /<g:brand>LIGE<\/g:brand>/);
  assert.match(feed, /<g:availability>backorder<\/g:availability>\s*<g:availability_date>2026-12-22<\/g:availability_date>/);
  assert.equal(feed.match(/<g:identifier_exists>no<\/g:identifier_exists>/g).length, 2, 'todos, con o sin marca');
});

test('documentos de Firestore (API REST) a objetos', () => {
  const p = desdeFirestore({
    name: 'projects/x/databases/(default)/documents/productos/reloj-1',
    updateTime: '2026-11-21T05:04:38Z',
    fields: {
      nombre: { stringValue: 'Reloj' }, precioCentavos: { integerValue: '2750' }, stock: { nullValue: null }, destacado: { booleanValue: true },
      fotos: { arrayValue: { values: [{ mapValue: { fields: { src: { stringValue: 'perfumes/1.png' }, ancho: { integerValue: '1080' } } } }] } },
      tambienEn: { arrayValue: {} },
    },
  });
  assert.deepEqual(p, { id: 'reloj-1', nombre: 'Reloj', precioCentavos: 2750, stock: null, destacado: true, fotos: [{ src: 'perfumes/1.png', ancho: 1080 }], tambienEn: [], actualizado: '2026-11-21T05:04:38Z' });
});

test('datos de lista y de reparación para Google', () => {
  const l = datosLista('Relojes', `${SITIO.url}/tecnologia/relojes`, [{ id: 'r', nombre: 'Reloj' }]);
  assert.equal(l.mainEntity.itemListElement[0].url, `${SITIO.url}/producto/r`);
  const r = datosReparaciones([{ nombre: 'Cambio de pantalla', detalle: 'Rotas' }]);
  assert.equal(r['@type'], 'Service');
  assert.equal(r.provider['@id'], `${SITIO.url}/#negocio`);
  assert.equal(r.hasOfferCatalog.itemListElement[0].itemOffered.name, 'Cambio de pantalla');
});
