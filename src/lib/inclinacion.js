// Escribe --mx y --my (de -1 a 1) en un elemento, con un seguimiento suave, para paralajes en CSS.
// Con mouse sigue al puntero en toda la ventana; en el celular sigue la inclinación del teléfono (giroscopio).
// El centro es la forma en que la persona sostiene el teléfono, y se reajusta despacio si cambia de postura.
// iOS pide permiso para el giroscopio y solo deja pedirlo dentro de un toque: se pide al primer toque en el elemento
// (addEventListener no duplica la misma función, así que escuchar dos veces no pasa nada).
// shortcut: no corrige el teléfono en horizontal (beta y gamma se cruzan); cámbialo si la portada se usa así.
const GRADOS = 18;   // inclinación que lleva el paralaje al tope

export const limitar = (v) => Math.max(-1, Math.min(1, v));

export function seguirInclinacion(el) {
  const meta = { x: 0, y: 0 }, act = { x: 0, y: 0 };
  let cuadro = 0, centro = null;
  const paso = () => {
    act.x += (meta.x - act.x) * 0.08; act.y += (meta.y - act.y) * 0.08;
    el.style.setProperty('--mx', act.x.toFixed(4)); el.style.setProperty('--my', act.y.toFixed(4));
    cuadro = Math.abs(meta.x - act.x) + Math.abs(meta.y - act.y) > 0.001 ? requestAnimationFrame(paso) : 0;
  };
  const apuntar = (x, y) => {
    meta.x = limitar(x); meta.y = limitar(y);
    if (!cuadro) cuadro = requestAnimationFrame(paso);
  };

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const mover = (e) => apuntar((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2);
    addEventListener('pointermove', mover, { passive: true });
    return () => { removeEventListener('pointermove', mover); cancelAnimationFrame(cuadro); };
  }
  if (typeof DeviceOrientationEvent === 'undefined') return () => {};

  const girar = (e) => {
    if (e.beta == null || e.gamma == null) return;
    if (!centro) centro = { b: e.beta, g: e.gamma };
    centro.b += (e.beta - centro.b) * 0.01; centro.g += (e.gamma - centro.g) * 0.01;
    apuntar((e.gamma - centro.g) / GRADOS, (e.beta - centro.b) / GRADOS);
  };
  const escuchar = () => addEventListener('deviceorientation', girar);
  const pedir = DeviceOrientationEvent.requestPermission;
  const tocar = () => pedir.call(DeviceOrientationEvent).then((r) => r === 'granted' && escuchar()).catch(() => {});
  escuchar();   // Android manda los datos sin pedir permiso; iOS no manda nada hasta que se concede
  if (typeof pedir === 'function') el.addEventListener('click', tocar, { once: true });
  return () => {
    removeEventListener('deviceorientation', girar); el.removeEventListener('click', tocar); cancelAnimationFrame(cuadro);
  };
}
