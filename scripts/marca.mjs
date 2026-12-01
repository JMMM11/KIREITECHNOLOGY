// Genera el juego de logos de Kirei en tamaños fijos, a partir de los originales de public/marca/
// (kirei-logo-fondo-claro.svg y kirei-icono-naranja.svg). Correr si cambian los originales:
//   node scripts/marca.mjs
// Crea en public/marca/: kirei-logo-64x64.svg (ícono), kirei-logo-120x40.svg, -200x67.svg, -300x100.svg
// (logo completo) y kirei-logo-1024x1024.png (ícono, para redes o una app). El PNG se dibuja con Chrome (Playwright).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const MARCA = new URL('../public/marca/', import.meta.url);
const interior = (archivo) => readFileSync(new URL(archivo, MARCA), 'utf8')
  .replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
const logo = interior('kirei-logo-fondo-claro.svg');
const icono = interior('kirei-icono-naranja.svg');

// Dibujo del logo completo, recortado igual que en src/components/layout/Logo.jsx: x 18, y 9, 394 x 78.
const DIBUJO = { x: 18, y: 9, ancho: 394, alto: 78 };

// Encaja el dibujo en ancho x alto sin deformarlo: se agranda el viewBox en el lado que sobra y el dibujo queda centrado.
export function viewBoxCentrado(ancho, alto, d = DIBUJO) {
  const escala = Math.min(ancho / d.ancho, alto / d.alto);
  const w = ancho / escala, h = alto / escala;
  const r = (n) => Number(n.toFixed(2));
  return `${r(d.x - (w - d.ancho) / 2)} ${r(d.y - (h - d.alto) / 2)} ${r(w)} ${r(h)}`;
}

const svg = (ancho, alto, viewBox, titulo, contenido) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${ancho}" height="${alto}"><title>${titulo}</title>${contenido}</svg>\n`;

// El ícono mide 120 x 230: con margen, en un cuadrado de 280.
const ICONO_CUADRADO = '-80 -25 280 280';

if (process.argv[1]?.endsWith('marca.mjs')) {
  for (const [ancho, alto] of [[120, 40], [200, 67], [300, 100]]) {
    writeFileSync(new URL(`kirei-logo-${ancho}x${alto}.svg`, MARCA), svg(ancho, alto, viewBoxCentrado(ancho, alto), `Kirei Technology ${ancho}x${alto}`, logo));
  }
  writeFileSync(new URL('kirei-logo-64x64.svg', MARCA), svg(64, 64, ICONO_CUADRADO, 'Kirei Technology 64x64', icono));

  // PNG 1024: el ícono sobre blanco, como el ícono de la tienda en el celular.
  const navegador = await chromium.launch({ channel: 'chrome' });
  const pagina = await navegador.newPage({ viewport: { width: 1024, height: 1024 } });
  await pagina.setContent(`<body style="margin:0;background:#FFFFFF">${svg(1024, 1024, ICONO_CUADRADO, 'Kirei', icono)}</body>`);
  writeFileSync(new URL('kirei-logo-1024x1024.png', MARCA), await pagina.screenshot({ omitBackground: false }));
  await navegador.close();
  console.log('Listo: public/marca/kirei-logo-{64x64,120x40,200x67,300x100}.svg y kirei-logo-1024x1024.png');
}
