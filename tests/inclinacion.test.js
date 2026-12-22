import test from 'node:test';
import assert from 'node:assert/strict';
import { seguirInclinacion } from '../src/lib/inclinacion.js';

// Un "celular" falso: sin mouse, con giroscopio y cuadros de animación que se corren a mano.
test('la inclinación del celular mueve --mx/--my, con tope en 1, y se limpia', () => {
  const oyentes = {}, cuadros = [], vars = {};
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: false }),
    addEventListener: (n, f) => { oyentes[n] = f; },
    removeEventListener: (n) => { delete oyentes[n]; },
    requestAnimationFrame: (f) => cuadros.push(f),
    cancelAnimationFrame: () => {},
    DeviceOrientationEvent: function DeviceOrientationEvent() {},
  });
  const el = { style: { setProperty: (k, v) => { vars[k] = Number(v); } }, addEventListener() {}, removeEventListener() {} };
  const limpiar = seguirInclinacion(el);

  oyentes.deviceorientation({ beta: 40, gamma: 0 });          // así lo sostiene: el centro
  oyentes.deviceorientation({ beta: 40, gamma: 90 });         // muy girado a la derecha
  for (let i = 0; i < 300 && cuadros.length; i++) cuadros.shift()();
  assert.ok(vars['--mx'] > 0.95 && vars['--mx'] <= 1, `--mx ${vars['--mx']}`);
  assert.ok(Math.abs(vars['--my']) < 0.01, `--my ${vars['--my']}`);

  limpiar();
  assert.equal(oyentes.deviceorientation, undefined);
});
