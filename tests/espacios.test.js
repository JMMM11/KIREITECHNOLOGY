// Escala de espacios de 8 en 8 (ver src/styles/tokens.css): todo padding, margin y gap en px es múltiplo de 8,
// o 4 (medio paso), o 1-2px (ajuste óptico).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const css = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? css(join(d, e.name)) : e.name.endsWith('.css') ? [join(d, e.name)] : []));

test('padding, margin y gap siguen la escala de 8', () => {
  const fuera = [];
  for (const a of css('src')) {
    for (const [, prop, val] of readFileSync(a, 'utf8').matchAll(/((?:padding|margin|gap|row-gap|column-gap)(?:-[a-z-]+)?)\s*:([^;}]*)/g)) {
      for (const [m, n] of val.matchAll(/(\d+(?:\.\d+)?)px/g)) if (+n > 2 && +n % 8 && +n !== 4) fuera.push(`${a}: ${prop} ${m}`);
    }
  }
  assert.deepEqual(fuera, []);
});
