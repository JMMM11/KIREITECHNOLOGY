// Compila la tienda en dist/, lo que publica Firebase Hosting (único destino: .github/workflows/deploy.yml).
// BASE_PATH y SALIDA cambian la base y la carpeta (las pruebas E2E compilan en _e2e/).
import { cpSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
import { CATEGORIAS } from '../src/data/catalogos.js';
import { PRODUCTOS } from '../src/data/productos.js';
import { htmlProducto } from '../src/lib/seo.js';
import { rutaOptimizada } from '../src/lib/fotos.js';
import { SITIO } from '../src/data/sitio.js';
import { LEGAL } from '../src/data/textos.js';

process.env.BASE_PATH ??= '/';
const salida = process.env.SALIDA ?? 'dist';
await build({ build: { outDir: `../${salida}`, emptyOutDir: true } });

// Copias livianas (web/) de reparaciones y perfumes, y los originales de Productos/ que usa algún producto
// (la tienda los muestra tal cual; el resto de la carpeta, como capturas de proveedores, no se publica).
for (const carpeta of ['reparaciones', 'perfumes']) cpSync(`${carpeta}/web`, `${salida}/${carpeta}/web`, { recursive: true });
mkdirSync(`${salida}/Productos`, { recursive: true });
mkdirSync(`${salida}/Productos/optimizadas`, { recursive: true });
for (const src of new Set(PRODUCTOS.flatMap((p) => p.fotos ?? []).map((f) => f.src).filter((s) => s.startsWith('Productos/')))) {
  copyFileSync(src, `${salida}/${src}`);
  const webp = rutaOptimizada(src);
  if (webp) copyFileSync(webp, `${salida}/${webp}`);   // si falta: python scripts/fotos-web.py
}

// Vista previa al compartir cada producto (WhatsApp, Facebook, X no ejecutan JavaScript): producto/<id>/index.html
// con su nombre, precio, foto y datos para Google. Hosting sirve ese archivo en /producto/<id> y la tienda arranca igual.
const plantilla = readFileSync(`${salida}/index.html`, 'utf8');
for (const p of PRODUCTOS.filter((x) => x.estado === 'publicado')) {
  mkdirSync(`${salida}/producto/${p.slug ?? p.id}`, { recursive: true });
  writeFileSync(`${salida}/producto/${p.slug ?? p.id}/index.html`, htmlProducto(plantilla, p));
}

// Para Google: todas las páginas públicas, incluido cada producto publicado. Siempre con la dirección principal.
const rutas = [
  ['/', '1.0'], ['/tecnologia', '0.9'], ['/aroma', '0.8'], ['/anime', '0.8'], ['/reparaciones', '0.8'], ['/ayuda', '0.6'], ['/contacto', '0.6'],
  ...LEGAL.map((d) => [`/legal/${d.id}`, d.id === 'envios' || d.id === 'devoluciones' ? '0.5' : '0.3']),
  ...CATEGORIAS.filter((c) => c.visible && c.seccion === 'tecnologia').map((c) => [`/tecnologia/${c.id}`, '0.8']),
  ...PRODUCTOS.filter((p) => p.estado === 'publicado').map((p) => [`/producto/${p.slug ?? p.id}`, '0.8']),
];
writeFileSync(`${salida}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rutas.map(([ruta, prioridad]) => `  <url><loc>${SITIO.url}${ruta}</loc><priority>${prioridad}</priority></url>`).join('\n')}
</urlset>
`);
writeFileSync(`${salida}/robots.txt`, `User-agent: *
Allow: /
Disallow: /admin
Disallow: /cuenta
Disallow: /checkout
Disallow: /carrito
Disallow: /buscar

Sitemap: ${SITIO.url}/sitemap.xml
`);
