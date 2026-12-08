import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import s from './PortadaAroma.module.css';

// Portada de Aroma: fondo ámbar, "PERFUMES" enorme detrás y dos frascos sobre un tronco de madera de deriva.
// Al pasar el mouse por el tronco le brota musgo, que se desvanece solo. El tronco (sin y con musgo, mismo encuadre)
// viene del proyecto PLanta del dueño; los frascos son renders de Blender (scripts/modelo3d/portada-aroma.py).
// Las capas las prepara scripts/modelo3d/aroma-capas.py.
// Sin pasar el mouse (o el dedo) no hay musgo; con movimiento reducido tampoco. Los frascos son decorativos, no productos en venta.
const RUTA = `${import.meta.env.BASE_URL}aroma/`;
const ANCHO = 2200, ALTO = 789;   // tamaño del tronco (lo imprime aroma-capas.py)
const FRASCOS = { rosa: [305, 732], kirei: [362, 610] };   // tamaños (los imprime aroma-capas.py)
const LETRAS = 'PERFUMES'.split('');

const PINCEL = 0.11;     // radio del pincel, en fracción del ancho de la escena
const VIDA = 1.1;        // s: el musgo se apaga con esta constante
const PASO = 0.12;       // distancia entre toques, en radios
const ESCALA_MASCARA = 0.5;

// Dibuja el musgo solo donde pasó el puntero, con una estela que se apaga. Devuelve una función para limpiar.
function pintarMusgo(lienzo, foto) {
  const ctx = lienzo.getContext('2d');
  const mascara = document.createElement('canvas'), mctx = mascara.getContext('2d');
  const pincel = document.createElement('canvas'), pctx = pincel.getContext('2d');
  let toques = [], ancho = 0, alto = 0, dpr = 1, r = 1, cuadro = 0;
  let dentro = false, px = 0, py = 0, ultX = 0, ultY = 0, recorrido = 0, quieto = 0;

  const medir = () => {
    const b = lienzo.getBoundingClientRect();
    ancho = b.width; alto = b.height; dpr = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = Math.round(ancho * dpr); lienzo.height = Math.round(alto * dpr);
    mascara.width = Math.round(ancho * ESCALA_MASCARA); mascara.height = Math.round(alto * ESCALA_MASCARA);
    r = Math.max(1, Math.round(PINCEL * ancho * ESCALA_MASCARA));
    pincel.width = pincel.height = 2 * r;
    const g = pctx.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    pctx.fillStyle = g; pctx.fillRect(0, 0, 2 * r, 2 * r);
  };

  const tocar = (x, y, fuerza, ahora) => toques.push({ x, y, fuerza, nace: ahora });
  const trazar = (x, y, ahora) => {
    const paso = PINCEL * ancho * PASO, dx = x - ultX, dy = y - ultY, d = Math.hypot(dx, dy);
    for (let t = paso - recorrido; t <= d; t += paso) tocar(ultX + (dx * t) / d, ultY + (dy * t) / d, 0.5, ahora);
    recorrido = d ? (recorrido + d) % paso : recorrido; ultX = x; ultY = y;
  };

  const dibujar = () => {
    const ahora = performance.now() / 1000;
    if (dentro && ahora - quieto > 0.05) { tocar(px, py, 0.25, ahora); quieto = ahora; }   // quieto encima: el musgo sigue
    mctx.clearRect(0, 0, mascara.width, mascara.height);
    toques = toques.filter((t) => {
      const a = t.fuerza * Math.exp(-(ahora - t.nace) / VIDA);
      if (a < 0.004) return false;
      mctx.globalAlpha = a; mctx.drawImage(pincel, t.x * ESCALA_MASCARA - r, t.y * ESCALA_MASCARA - r);
      return true;
    });
    mctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mascara, 0, 0, lienzo.width, lienzo.height);
    cuadro = toques.length || dentro ? requestAnimationFrame(dibujar) : 0;
  };
  const despertar = () => { if (!cuadro) cuadro = requestAnimationFrame(dibujar); };

  const mover = (e) => {
    const b = lienzo.getBoundingClientRect();
    px = e.clientX - b.left; py = e.clientY - b.top;
    const ahora = performance.now() / 1000;
    const sobre = px >= 0 && py >= 0 && px <= ancho && py <= alto;
    if (sobre && !dentro) { ultX = px; ultY = py; recorrido = 0; }
    dentro = sobre; quieto = ahora;
    if (sobre) { trazar(px, py, ahora); despertar(); }
  };

  const ro = new ResizeObserver(medir); ro.observe(lienzo); medir();
  const salir = (e) => { if (e.pointerType !== 'mouse' || !e.relatedTarget) dentro = false; };   // dedo que se levanta o mouse fuera de la ventana: el musgo se apaga
  addEventListener('pointermove', mover, { passive: true });
  ['pointerup', 'pointercancel', 'pointerout'].forEach((n) => addEventListener(n, salir));
  return () => {
    ro.disconnect(); removeEventListener('pointermove', mover); cancelAnimationFrame(cuadro);
    ['pointerup', 'pointercancel', 'pointerout'].forEach((n) => removeEventListener(n, salir));
  };
}

export default function PortadaAroma({ destino }) {
  const reducir = useReducedMotion();
  const lienzo = useRef(null);

  useEffect(() => {
    if (reducir) return undefined;
    let limpiar = null, vivo = true;
    const foto = new Image(); foto.src = `${RUTA}tronco-musgo.webp`;
    foto.decode().then(() => { if (vivo) limpiar = pintarMusgo(lienzo.current, foto); }).catch(() => {});   // si falla, queda el tronco solo
    return () => { vivo = false; limpiar?.(); };
  }, [reducir]);

  const ir = () => document.getElementById(destino)?.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
  const capa = (nombre, extra) => (
    <img className={extra} src={`${RUTA}${nombre}.webp`} alt="" width={ANCHO} height={ALTO} fetchPriority="high" />
  );

  return (
    <section className={s.portada} aria-labelledby="aroma-titulo">
      <h1 id="aroma-titulo" className={s.titulo} aria-label="Aroma: perfumes">
        {LETRAS.map((l, i) => <span key={i} aria-hidden="true" style={{ animationDelay: `${0.15 + i * 0.07}s` }}>{l}</span>)}
      </h1>

      <div className={s.escena} role="img" aria-label="Dos frascos de perfume, uno ámbar y otro rosado con tapa dorada, los dos con la etiqueta AROMA de Kirei, sobre un tronco de madera.">
        <span className={s.halo} aria-hidden="true" />
        {capa('tronco', s.capa)}
        <canvas ref={lienzo} className={s.capa} aria-hidden="true" />
        <span className={`${s.sombra} ${s.sombraRosa}`} aria-hidden="true" />
        <span className={`${s.sombra} ${s.sombraKirei}`} aria-hidden="true" />
        <img className={`${s.frasco} ${s.rosa}`} src={`${RUTA}frasco-rosa.webp`} alt="" width={FRASCOS.rosa[0]} height={FRASCOS.rosa[1]} fetchPriority="high" />
        <img className={`${s.frasco} ${s.kirei}`} src={`${RUTA}frasco-kirei.webp`} alt="" width={FRASCOS.kirei[0]} height={FRASCOS.kirei[1]} fetchPriority="high" />
        <div className={s.polvo} aria-hidden="true">
          {[18, 27, 35, 44, 52, 60, 69, 77].map((x, i) => <span key={x} style={{ left: `${x}%`, animationDelay: `${(i * 1.7) % 6}s`, animationDuration: `${6 + (i % 3) * 1.5}s` }} />)}
        </div>
      </div>

      <div className={s.tarjeta}>
        <p className={s.texto}>Perfumes de mujer y hombre de Lattafa, Ariana Grande, Armaf y más.</p>
        <div className={s.acciones}>
          <button type="button" className={`btn btn-accion ${s.boton}`} onClick={ir}>Ver los perfumes <span aria-hidden="true">↓</span></button>
        </div>
      </div>

      <h2 className={s.lema}>Descubre <span>tu esencia.</span></h2>
    </section>
  );
}
