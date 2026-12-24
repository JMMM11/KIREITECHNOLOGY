// Compila la tienda en dist/, lo que publica Firebase Hosting (único destino: .github/workflows/deploy.yml).
// BASE_PATH y SALIDA cambian la base y la carpeta (las pruebas E2E compilan en _e2e/).
import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build, loadEnv } from 'vite';
import { CATEGORIAS } from '../src/data/catalogos.js';
import { PRODUCTOS } from '../src/data/productos.js';
import { datosLista, datosReparaciones, desdeFirestore, feedGoogle, fotoLocal, htmlPagina, htmlProducto, sitemapXml, slugSeguro, urlFoto, urlProducto } from '../src/lib/seo.js';
import { rutaOptimizada } from '../src/lib/fotos.js';
import { enCategoria } from '../src/lib/catalogo.js';
import { SITIO } from '../src/data/sitio.js';
import { LEGAL, rutaLegal } from '../src/data/textos.js';
import { PAGINAS, metaCategoria, tituloCompleto } from '../src/data/paginas.js';
import { FOTOS_REPARACION, GRUPOS_SERVICIO, SERVICIOS } from '../src/data/servicios.js';

process.env.BASE_PATH ??= '/';
const salida = process.env.SALIDA ?? 'dist';
await build({ build: { outDir: `../${salida}`, emptyOutDir: true } });

// Productos y categorías tal como los ve la tienda publicada: con Firebase, los de Firestore (lo que el dueño
// edita en /admin); sin Firebase o si Firestore no responde, los de src/data. Lectura pública por la API REST,
// sin claves: firestore.rules ya deja leer los productos publicados y las categorías.
// Así el sitemap y las páginas para Google se rehacen con cada publicación (y una vez al día: deploy.yml).
const proyecto = process.env.VITE_FIREBASE_PROJECT_ID || loadEnv('production', process.cwd(), 'VITE_').VITE_FIREBASE_PROJECT_ID;
async function leerNube(coleccion, filtro) {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${proyecto}/databases/(default)/documents:runQuery`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coleccion }], ...(filtro && { where: filtro }) } }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`${coleccion}: HTTP ${r.status}`);
  return (await r.json()).filter((x) => x.document).map((x) => desdeFirestore(x.document));
}
let productos = PRODUCTOS.filter((p) => p.estado === 'publicado');
let categorias = CATEGORIAS;
if (proyecto) {
  try {
    productos = await leerNube('productos', { fieldFilter: { field: { fieldPath: 'estado' }, op: 'EQUAL', value: { stringValue: 'publicado' } } });
    const nube = await leerNube('categorias');
    if (nube.length) categorias = nube;
    console.log(`Para Google: ${productos.length} productos y ${categorias.length} categorías de Firestore.`);
  } catch (e) {
    console.warn(`::warning::No se pudo leer Firestore (${e.message}); el sitemap usa los productos de src/data.`);
  }
}
productos = productos.map((p) => ({ ...p, slug: p.slug ?? p.id })).filter((p) => slugSeguro(p.slug) || console.warn(`::warning::Dirección no válida: ${p.id}`));
const tecno = categorias.filter((c) => c.visible && c.seccion === 'tecnologia').sort((a, b) => a.orden - b.orden);

// Copias livianas (web/) de reparaciones y perfumes, y los originales de Productos/ que usa algún producto
// (la tienda los muestra tal cual; el resto de la carpeta, como capturas de proveedores, no se publica).
for (const carpeta of ['reparaciones', 'perfumes']) cpSync(`${carpeta}/web`, `${salida}/${carpeta}/web`, { recursive: true });
mkdirSync(`${salida}/Productos`, { recursive: true });
mkdirSync(`${salida}/Productos/optimizadas`, { recursive: true });
for (const src of new Set([...PRODUCTOS, ...productos].flatMap((p) => p.fotos ?? []).map((f) => f.src).filter(fotoLocal))) {
  if (!existsSync(src)) { console.warn(`::warning::Falta la foto ${src}`); continue; }
  copyFileSync(src, `${salida}/${src}`);
  const webp = rutaOptimizada(src);
  if (webp && existsSync(webp)) copyFileSync(webp, `${salida}/${webp}`);   // si falta: python scripts/fotos-web.py
}

// Cada página pública con su propio index.html: título, descripción, dirección canónica y datos para Google ya
// puestos (WhatsApp, Facebook y a veces Google no ejecutan JavaScript). Hosting sirve /<ruta>/index.html en /<ruta>
// y la tienda arranca igual encima.
const plantilla = readFileSync(`${salida}/index.html`, 'utf8');
const escribir = (ruta, html) => {
  mkdirSync(`${salida}${ruta}`, { recursive: true });
  writeFileSync(`${salida}${ruta}/index.html`, html);
};
const pagina = (ruta, { titulo, descripcion }, datos = [], extra = {}) =>
  escribir(ruta, htmlPagina(plantilla, { titulo: tituloCompleto(titulo), descripcion, url: `${SITIO.url}${ruta}`, ...extra }, datos));
const lista = (ruta, meta, items) => pagina(ruta, meta, [datosLista(meta.titulo, `${SITIO.url}${ruta}`, items)]);

const deTecno = productos.filter((p) => tecno.some((c) => c.id === p.categoriaId));
lista('/tecnologia', PAGINAS.tecnologia, deTecno);
for (const c of tecno) lista(`/tecnologia/${c.id}`, metaCategoria(c), productos.filter((p) => enCategoria(p, c.id)));
lista('/aroma', PAGINAS.aroma, productos.filter((p) => enCategoria(p, 'aroma')));
lista('/anime', PAGINAS.anime, productos.filter((p) => enCategoria(p, 'anime')));
const fotoTaller = urlFoto(FOTOS_REPARACION.portada.src);
pagina('/reparaciones', PAGINAS.reparaciones, [datosReparaciones(SERVICIOS, fotoTaller)], { imagen: fotoTaller, ancho: FOTOS_REPARACION.portada.ancho, alto: FOTOS_REPARACION.portada.alto });
pagina('/ayuda', PAGINAS.ayuda);
pagina('/contacto', PAGINAS.contacto);
for (const d of LEGAL) pagina(rutaLegal(d), { titulo: d.tituloLargo, descripcion: d.descripcion });
for (const p of productos) escribir(`/producto/${p.slug}`, htmlProducto(plantilla, p));

// Sitemap con fotos (Google Imágenes) y fecha de último cambio de cada producto. Siempre con la dirección principal.
const fecha = (p) => p.actualizado?.slice(0, 10);
const fotosTaller = [FOTOS_REPARACION.portada, ...GRUPOS_SERVICIO.map((g) => g.foto), ...SERVICIOS.map((s) => s.foto)].filter(Boolean).map((f) => urlFoto(f.src));
const entradas = [
  { loc: `${SITIO.url}/` },
  { loc: `${SITIO.url}/tecnologia` },
  ...tecno.map((c) => ({ loc: `${SITIO.url}/tecnologia/${c.id}` })),
  { loc: `${SITIO.url}/aroma` },
  { loc: `${SITIO.url}/anime` },
  { loc: `${SITIO.url}/reparaciones`, imagenes: [...new Set(fotosTaller)] },
  { loc: `${SITIO.url}/ayuda` },
  { loc: `${SITIO.url}/contacto` },
  ...LEGAL.map((d) => ({ loc: `${SITIO.url}${rutaLegal(d)}` })),
  ...productos.map((p) => ({ loc: urlProducto(p), lastmod: fecha(p), imagenes: (p.fotos ?? []).map((f) => urlFoto(f.src)) })),
];
writeFileSync(`${salida}/sitemap.xml`, sitemapXml(entradas));
// Para Google Merchant Center > Productos > Fuentes de datos: ${SITIO.url}/feed-google.xml (ver docs/OPERACION.md).
writeFileSync(`${salida}/feed-google.xml`, feedGoogle(productos));
writeFileSync(`${salida}/robots.txt`, `User-agent: *
Allow: /
Disallow: /admin
Disallow: /cuenta
Disallow: /checkout
Disallow: /pago
Disallow: /carrito
Disallow: /buscar

Sitemap: ${SITIO.url}/sitemap.xml
`);
