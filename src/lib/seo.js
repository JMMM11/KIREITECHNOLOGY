// Datos estructurados de un producto (schema.org/Product): Google puede mostrar precio y disponibilidad en los resultados.
import { SITIO } from '../data/sitio.js';
import { rutaFoto } from './fotos.js';
import { descripcionPlana, precioDe } from './catalogo.js';

const dinero = (centavos) => (centavos / 100).toFixed(2);
// Dirección completa de una foto: las de Cloudinary ya la traen; las locales, en su copia de 1280 px.
export const urlFoto = (src) => (/^https?:/.test(src) ? src : `${SITIO.url}/${encodeURI(rutaFoto(src, 1280))}`);
// Rutas que vienen de Firestore y tocan el disco al compilar: sin "..", para no salir de su carpeta (CWE-22).
export const fotoLocal = (src) => typeof src === 'string' && src.startsWith('Productos/') && !src.split(/[\\/]/).includes('..');
export const slugSeguro = (slug) => /^[\w-]+$/.test(slug);

export const urlProducto = (p) => `${SITIO.url}/producto/${p.slug ?? p.id}`;
const preciosDe = (p) => (p.variantes?.length ? p.variantes.map((v) => precioDe(p, v)) : [p.precioCentavos]).filter((x) => x != null);

export function datosProducto(p) {
  const url = urlProducto(p);
  const imagenes = (p.fotos ?? []).map((f) => urlFoto(f.src));
  const precios = preciosDe(p);
  // Agotado; por pedido (sin unidades contadas: se trae y llega en días); o en existencia.
  const disponibilidad = p.stock === 0 ? 'OutOfStock' : p.stock == null ? 'BackOrder' : 'InStock';
  const oferta = { priceCurrency: 'USD', availability: `https://schema.org/${disponibilidad}`, url, seller: { '@type': 'Organization', name: SITIO.nombre } };
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nombre,
    description: descripcionPlana(p.descripcion),
    sku: p.id,
    ...(imagenes.length && { image: imagenes }),
    ...(p.marca && { brand: { '@type': 'Brand', name: p.marca } }),
    ...(precios.length && {
      offers: new Set(precios).size > 1
        ? { '@type': 'AggregateOffer', lowPrice: dinero(Math.min(...precios)), highPrice: dinero(Math.max(...precios)), offerCount: precios.length, ...oferta }
        : { '@type': 'Offer', price: dinero(precios[0]), ...oferta },
    }),
  };
}

// Vista previa al compartir un producto (WhatsApp, Facebook, X) y datos para Google. Esos servicios no ejecutan
// JavaScript: scripts/compilar.mjs escribe producto/<id>/index.html con estas etiquetas ya puestas.
const atributo = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function metaProducto(p) {
  const precios = preciosDe(p);
  const precio = precios.length ? `B/. ${dinero(Math.min(...precios))}${new Set(precios).size > 1 ? ' en adelante' : ''}` : '';
  const plana = descripcionPlana(p.descripcion);
  const resumen = plana.length > 150 ? `${plana.slice(0, 150).replace(/\s+\S*$/, '')}…` : plana;
  const foto = p.fotos?.[0];
  return {
    titulo: `${p.nombre} | ${SITIO.nombre}`,
    descripcion: [precio, resumen].filter(Boolean).join(' · ') || `${p.nombre} en ${SITIO.nombre}, Panamá.`,
    url: urlProducto(p),
    imagen: foto ? urlFoto(foto.src) : null,
    ancho: foto?.ancho, alto: foto?.alto,
  };
}

// Cambia las etiquetas de la página general (src/index.html ya compilado) por las de una página concreta.
// m: { titulo, descripcion, url, tipo?, imagen?, alt?, ancho?, alto? }; datos: objetos JSON-LD extra para Google.
export function htmlPagina(html, m, datos = []) {
  const meta = (atr, nombre, valor) => {
    const re = new RegExp(`(<meta ${atr}="${nombre}" content=")[^"]*(")`);
    // Funciones de reemplazo: un "$" dentro del texto no se toma como patrón.
    html = html.replace(re, (_, antes, despues) => `${antes}${atributo(valor)}${despues}`);
  };
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${atributo(m.titulo)}</title>`);
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, (_, antes, despues) => `${antes}${atributo(m.url)}${despues}`);
  meta('name', 'description', m.descripcion);
  if (m.tipo) meta('property', 'og:type', m.tipo);
  meta('property', 'og:url', m.url);
  meta('property', 'og:title', m.titulo);
  meta('property', 'og:description', m.descripcion);
  meta('name', 'twitter:title', m.titulo);
  meta('name', 'twitter:description', m.descripcion);
  if (m.imagen) {
    meta('property', 'og:image', m.imagen);
    meta('name', 'twitter:image', m.imagen);
    meta('property', 'og:image:alt', m.alt ?? m.titulo);
    if (m.ancho && m.alto) { meta('property', 'og:image:width', m.ancho); meta('property', 'og:image:height', m.alto); }
  }
  // "<" escapado: un texto del producto no puede cerrar la etiqueta <script>.
  const ld = datos.map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>\n`).join('');
  return html.replace('</head>', () => `${ld}</head>`);
}

// Además, la ficha del producto (nombre, texto y fotos con su nombre) va en el HTML, debajo de la pantalla de carga:
// Google y Google Imágenes la leen sin JavaScript. React la reemplaza al arrancar (createRoot vacía #root).
export function htmlProducto(html, p) {
  const m = metaProducto(p);
  const fotos = (p.fotos ?? []).map((f, i) => `<img src="${atributo(urlFoto(f.src))}" alt="${atributo(i ? `${p.nombre}, foto ${i + 1}` : p.nombre)}" width="${f.ancho}" height="${f.alto}" loading="lazy" style="max-width:100%;height:auto">`).join('');
  const ficha = `<article style="max-width:960px;margin:0 auto;padding:24px"><h1>${atributo(p.nombre)}</h1><p>${atributo(m.descripcion)}</p>${fotos}</article>`;
  html = html.replace(/(<div id="root">[\s\S]*?<\/svg>\s*<\/div>)/, (_, raiz) => raiz + ficha);
  return htmlPagina(html, { ...m, tipo: 'product', alt: p.nombre }, [datosProducto(p)]);
}

// Lista de productos de una categoría o sección (Google entiende qué vende la página).
export function datosLista(nombre, url, productos) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: nombre,
    url,
    isPartOf: { '@id': `${SITIO.url}/#sitio` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: productos.length,
      itemListElement: productos.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: urlProducto(p), name: p.nombre })),
    },
  };
}

// Servicio de reparación (para búsquedas como "reparación de laptops Panamá"). Sin dirección: no hay local público.
export function datosReparaciones(servicios, imagen) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Reparación de computadoras y laptops',
    serviceType: 'Reparación de computadoras',
    description: 'Diagnóstico, cambio de pantalla, batería y teclado, instalación de Windows, eliminación de virus y mantenimiento de laptops y PCs en Panamá.',
    url: `${SITIO.url}/reparaciones`,
    ...(imagen && { image: imagen }),
    provider: { '@id': `${SITIO.url}/#negocio` },
    areaServed: [{ '@type': 'AdministrativeArea', name: 'Panamá Oeste' }, { '@type': 'Country', name: 'Panama' }],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Servicios de reparación',
      itemListElement: servicios.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.nombre, description: s.detalle } })),
    },
  };
}

const xml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Sitemap con fotos: Google Imágenes las asocia a la página. entradas: [{ loc, lastmod?, imagenes?: [url] }].
export function sitemapXml(entradas) {
  const url = (e) => [
    '  <url>',
    `    <loc>${xml(e.loc)}</loc>`,
    e.lastmod && `    <lastmod>${xml(e.lastmod)}</lastmod>`,
    ...(e.imagenes ?? []).slice(0, 1000).map((i) => `    <image:image><image:loc>${xml(i)}</image:loc></image:image>`),
    '  </url>',
  ].filter(Boolean).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entradas.map(url).join('\n')}
</urlset>
`;
}

// Lista de productos para Google Merchant Center (fichas gratis en Google Shopping e Imágenes).
// Solo productos con precio y foto: Google rechaza los que no los tienen. hoy: fecha de compilación (para "por pedido").
export function feedGoogle(productos, hoy = new Date()) {
  const llegada = new Date(hoy.getTime() + 21 * 864e5).toISOString().slice(0, 10);
  const item = (p) => {
    const precios = preciosDe(p);
    const fotos = (p.fotos ?? []).map((f) => urlFoto(f.src));
    const disponibilidad = p.stock === 0 ? 'out_of_stock' : p.stock == null ? 'backorder' : 'in_stock';
    return [
      '    <item>',
      `      <g:id>${xml(p.id)}</g:id>`,
      `      <title>${xml(p.nombre)}</title>`,
      `      <description>${xml(descripcionPlana(p.descripcion).slice(0, 5000))}</description>`,
      `      <link>${xml(urlProducto(p))}</link>`,
      `      <g:image_link>${xml(fotos[0])}</g:image_link>`,
      ...fotos.slice(1, 11).map((f) => `      <g:additional_image_link>${xml(f)}</g:additional_image_link>`),
      `      <g:price>${dinero(Math.min(...precios))} USD</g:price>`,
      `      <g:availability>${disponibilidad}</g:availability>`,
      disponibilidad === 'backorder' && `      <g:availability_date>${llegada}</g:availability_date>`,
      '      <g:condition>new</g:condition>',
      p.marca && `      <g:brand>${xml(p.marca)}</g:brand>`,
      // Ningún producto tiene GTIN ni MPN: sin esto Google marca error en los que tienen marca.
      '      <g:identifier_exists>no</g:identifier_exists>',
      p.categoriaId && `      <g:product_type>${xml(p.categoriaId)}</g:product_type>`,
      '    </item>',
    ].filter(Boolean).join('\n');
  };
  const validos = productos.filter((p) => preciosDe(p).length && p.fotos?.length);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${xml(SITIO.nombre)}</title>
    <link>${xml(SITIO.url)}/</link>
    <description>Tecnología, perfumes y accesorios en Panamá</description>
${validos.map(item).join('\n')}
  </channel>
</rss>
`;
}

// Documento de la API REST de Firestore ({ fields, updateTime }) a objeto normal.
export function desdeFirestore(doc) {
  const valor = (v) => {
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('nullValue' in v) return null;
    if ('timestampValue' in v) return v.timestampValue;
    if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(valor);
    if ('mapValue' in v) return campos(v.mapValue.fields ?? {});
    return null;
  };
  const campos = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, valor(v)]));
  return { id: doc.name.split('/').pop(), ...campos(doc.fields ?? {}), actualizado: doc.updateTime ?? null };
}
