// Compila la tienda.
//   node scripts/compilar.mjs         -> dist/   para Firebase Hosting (base "/")
//   node scripts/compilar.mjs pages   -> _pages/ para GitHub Pages (base "/KIREITECHNOLOGY/")
// BASE_PATH y SALIDA cambian la base y la carpeta (las pruebas E2E compilan en _e2e/).
import { cpSync, copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
import { CATEGORIAS } from '../src/data/catalogos.js';
import { FOTOS_PORTADA, PRODUCTOS } from '../src/data/productos.js';
import { SITIO } from '../src/data/sitio.js';
import { LEGAL } from '../src/data/textos.js';

const pages = process.argv[2] === 'pages';
process.env.BASE_PATH ??= pages ? '/KIREITECHNOLOGY/' : '/';
const salida = process.env.SALIDA ?? (pages ? '_pages' : 'dist');
await build({ build: { outDir: `../${salida}`, emptyOutDir: true } });

// Copias livianas (web/) de reparaciones y perfumes, y los originales de Productos/ que usa algún producto
// (la tienda los muestra tal cual; el resto de la carpeta, como capturas de proveedores, no se publica).
for (const carpeta of ['reparaciones', 'perfumes']) cpSync(`${carpeta}/web`, `${salida}/${carpeta}/web`, { recursive: true });
mkdirSync(`${salida}/Productos`, { recursive: true });
for (const src of new Set([...PRODUCTOS.flatMap((p) => p.fotos ?? []), ...FOTOS_PORTADA].map((f) => f.src).filter((s) => s.startsWith('Productos/')))) copyFileSync(src, `${salida}/${src}`);
// GitHub Pages responde 404.html a las rutas que no son archivos: así /producto/x abre la tienda.
copyFileSync(`${salida}/index.html`, `${salida}/404.html`);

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
