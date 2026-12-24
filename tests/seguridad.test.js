// Controles de docs/DESARROLLO-SEGURO.md que ESLint no ve. Si fallan, el CI no deja publicar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fotoLocal, slugSeguro } from '../src/lib/seo.js';

const SECRETOS = /-----BEGIN [A-Z ]*PRIVATE KEY-----\s*(\\n)?[A-Za-z0-9+/]{20}|gh[pousr]_[A-Za-z0-9]{36}|github_pat_\w{40}|AKIA[0-9A-Z]{16}|sk_live_\w{16}|cloudinary:\/\/\d+:/;

test('ningún archivo del repositorio lleva claves privadas ni tokens', () => {
  const archivos = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
  assert.deepEqual(archivos.filter((a) => /(^|\/)\.env(\.(?!example$)|$)|\.(pem|p12|key)$|cuenta-servicio.*\.json$|firebase-adminsdk.*\.json$|(^|\/)llave\.json$/.test(a)), []);
  const texto = archivos.filter((a) => /\.(m?js|cjs|jsx|json|md|ya?ml|toml|html|css|py|txt|rules|example)$/.test(a));
  assert.deepEqual(texto.filter((a) => { try { return SECRETOS.test(readFileSync(a, 'utf8')); } catch { return false; } }), []);
});

test('el detector de secretos reconoce una clave', () => {
  assert.match(`ghp_${'a'.repeat(36)}`, SECRETOS);
  assert.match(`-----BEGIN PRIVATE KEY-----\\n${'M'.repeat(30)}`, SECRETOS);
});

test('las acciones de GitHub van fijadas por commit', () => {
  for (const f of readdirSync('.github/workflows')) {
    for (const [, uso] of readFileSync(`.github/workflows/${f}`, 'utf8').matchAll(/uses:\s*(\S+)/g)) assert.match(uso, /@[0-9a-f]{40}$/, `${f}: ${uso}`);
  }
});

test('la CSP no permite scripts en línea ni eval', () => {
  const csp = readFileSync('firebase.json', 'utf8').match(/default-src[^"]+/)[0];
  assert.doesNotMatch(csp.match(/script-src[^;]*/)[0], /unsafe-|\*/);
  for (const d of ["object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'"]) assert.ok(csp.includes(d), d);
});

test('las rutas que vienen de la base de datos no salen de su carpeta al compilar', () => {
  assert.ok(fotoLocal('Productos/reloj (1).png'));
  for (const s of ['Productos/../.env.local', 'Productos\\..\\x', 'Productos/a/../../x', '/etc/passwd', null]) assert.equal(fotoLocal(s), false);
  assert.ok(slugSeguro('heart-buds'));
  for (const s of ['../admin', 'a/b', '..', '']) assert.equal(slugSeguro(s), false);
});
