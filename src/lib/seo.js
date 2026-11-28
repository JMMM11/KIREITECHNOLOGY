// Datos estructurados de un producto (schema.org/Product): Google puede mostrar precio y disponibilidad en los resultados.
import { SITIO } from '../data/sitio.js';
import { rutaFoto } from './fotos.js';
import { descripcionPlana, precioDe } from './catalogo.js';

const dinero = (centavos) => (centavos / 100).toFixed(2);

export function datosProducto(p) {
  const url = `${SITIO.url}/producto/${p.slug ?? p.id}`;
  const imagenes = (p.fotos ?? []).map((f) => (/^https?:/.test(f.src) ? f.src : `${SITIO.url}/${encodeURI(rutaFoto(f.src, 1280))}`));
  const precios = (p.variantes?.length ? p.variantes.map((v) => precioDe(p, v)) : [p.precioCentavos]).filter((x) => x != null);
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
  const precios = (p.variantes?.length ? p.variantes.map((v) => precioDe(p, v)) : [p.precioCentavos]).filter((x) => x != null);
  const precio = precios.length ? `B/. ${dinero(Math.min(...precios))}${new Set(precios).size > 1 ? ' en adelante' : ''}` : '';
  const plana = descripcionPlana(p.descripcion);
  const resumen = plana.length > 150 ? `${plana.slice(0, 150).replace(/\s+\S*$/, '')}…` : plana;
  const foto = p.fotos?.[0];
  return {
    titulo: `${p.nombre} | ${SITIO.nombre}`,
    descripcion: [precio, resumen].filter(Boolean).join(' · ') || `${p.nombre} en ${SITIO.nombre}, Panamá.`,
    url: `${SITIO.url}/producto/${p.slug ?? p.id}`,
    imagen: foto ? (/^https?:/.test(foto.src) ? foto.src : `${SITIO.url}/${encodeURI(rutaFoto(foto.src, 1280))}`) : null,
    ancho: foto?.ancho, alto: foto?.alto,
  };
}

// Cambia las etiquetas de la página general (src/index.html ya compilado) por las del producto.
export function htmlProducto(html, p) {
  const m = metaProducto(p);
  const meta = (atr, nombre, valor) => {
    const re = new RegExp(`(<meta ${atr}="${nombre}" content=")[^"]*(")`);
    // Funciones de reemplazo: un "$" dentro del texto no se toma como patrón.
    html = html.replace(re, (_, antes, despues) => `${antes}${atributo(valor)}${despues}`);
  };
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${atributo(m.titulo)}</title>`);
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, (_, antes, despues) => `${antes}${atributo(m.url)}${despues}`);
  meta('name', 'description', m.descripcion);
  meta('property', 'og:type', 'product');
  meta('property', 'og:url', m.url);
  meta('property', 'og:title', m.titulo);
  meta('property', 'og:description', m.descripcion);
  meta('name', 'twitter:title', m.titulo);
  meta('name', 'twitter:description', m.descripcion);
  if (m.imagen) {
    meta('property', 'og:image', m.imagen);
    meta('name', 'twitter:image', m.imagen);
    meta('property', 'og:image:alt', p.nombre);
    if (m.ancho && m.alto) { meta('property', 'og:image:width', m.ancho); meta('property', 'og:image:height', m.alto); }
  }
  // "<" escapado: un texto del producto no puede cerrar la etiqueta <script>.
  const ld = JSON.stringify(datosProducto(p)).replace(/</g, '\\u003c');
  return html.replace('</head>', () => `<script type="application/ld+json">${ld}</script>\n</head>`);
}
