import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { seguirInclinacion } from '../../lib/inclinacion.js';
import s from './PortadaAroma.module.css';

// Portada de Aroma: fondo ámbar, "PERFUMES" enorme detrás y dos frascos sobre un tronco de madera de deriva.
// Al pasar el mouse por el tronco le brota musgo, que se desvanece solo. El tronco (sin y con musgo, mismo encuadre)
// viene del proyecto PLanta del dueño; los frascos son renders de Blender (scripts/modelo3d/portada-aroma.py).
// Las capas las prepara scripts/modelo3d/aroma-capas.py.
// Con mouse el musgo brota al pasar por encima; en el celular (sin mouse) el tronco ya trae el musgo.
// En el celular la escena se mueve al inclinarlo (giroscopio) y el título un poco al revés: da profundidad.
// Con movimiento reducido no hay musgo animado ni paralaje. Los frascos son decorativos, no productos en venta.
const RUTA = `${import.meta.env.BASE_URL}aroma/`;
const ANCHO = 2200, ALTO = 789;   // tamaño del tronco (lo imprime aroma-capas.py)
const FRASCOS = { rosa: [305, 732], kirei: [362, 610] };   // tamaños (los imprime aroma-capas.py)
const LETRAS = 'PERFUMES'.split('');
const TACTIL = '(hover: none)';   // sin mouse: el musgo va puesto

const PINCEL = 0.11;     // radio del pincel, en fracción del ancho de la escena
const VIDA = 1.1;        // s: el musgo se apaga con esta constante
const PASO = 0.12;       // distancia entre toques, en radios
const ESCALA_MASCARA = 0.5;

// Dibuja el musgo solo donde pasó el puntero, con una estela que se apaga. Devuelve una función para limpiar.
// copia: el lienzo del borde de madera que va delante de los frascos; recibe el mismo musgo.
function pintarMusgo(lienzo, copia, foto) {
  const cctx = copia.getContext('2d');
  const ctx = lienzo.getContext('2d');
  const mascara = document.createElement('canvas'), mctx = mascara.getContext('2d');
  const pincel = document.createElement('canvas'), pctx = pincel.getContext('2d');
  let toques = [], ancho = 0, alto = 0, dpr = 1, r = 1, cuadro = 0;
  let dentro = false, px = 0, py = 0, ultX = 0, ultY = 0, recorrido = 0, quieto = 0;

  const medir = () => {
    const b = lienzo.getBoundingClientRect();
    ancho = b.width; alto = b.height; dpr = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = copia.width = Math.round(ancho * dpr); lienzo.height = copia.height = Math.round(alto * dpr);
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
    cctx.clearRect(0, 0, copia.width, copia.height); cctx.drawImage(lienzo, 0, 0);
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
  const lienzo = useRef(null), copia = useRef(null), portada = useRef(null);

  // Paralaje solo en el celular (giroscopio): en la computadora el mouse ya hace brotar el musgo
  useEffect(() => (reducir || !matchMedia(TACTIL).matches ? undefined : seguirInclinacion(portada.current)), [reducir]);
  useEffect(() => {
    if (reducir || matchMedia(TACTIL).matches) return undefined;
    let limpiar = null, vivo = true;
    const foto = new Image(); foto.src = `${RUTA}tronco-musgo.webp`;
    foto.decode().then(() => { if (vivo) limpiar = pintarMusgo(lienzo.current, copia.current, foto); }).catch(() => {});   // si falla, queda el tronco solo
    return () => { vivo = false; limpiar?.(); };
  }, [reducir]);

  const ir = () => document.getElementById(destino)?.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
  const capa = (nombre, extra) => (
    <picture>
      <source media={TACTIL} srcSet={`${RUTA}${nombre}-musgo.webp`} />
      <img className={extra} src={`${RUTA}${nombre}.webp`} alt="" width={ANCHO} height={ALTO} fetchPriority="high" />
    </picture>
  );
  const silueta = (nombre) => ({ WebkitMaskImage: `url(${RUTA}${nombre}.webp)`, maskImage: `url(${RUTA}${nombre}.webp)` });
  const frasco = (nombre) => (
    <div className={`${s.frasco} ${s[nombre]}`}>
      <img src={`${RUTA}frasco-${nombre}.webp`} alt="" width={FRASCOS[nombre][0]} height={FRASCOS[nombre][1]} fetchPriority="high" />
      <span className={s.reflejo} style={silueta(`frasco-${nombre}`)} aria-hidden="true" />
    </div>
  );

  return (
    <section ref={portada} className={s.portada} aria-labelledby="aroma-titulo">
      <h1 id="aroma-titulo" className={s.titulo} aria-label="Aroma: perfumes">
        {LETRAS.map((l, i) => <span key={i} aria-hidden="true" style={{ animationDelay: `${0.15 + i * 0.07}s` }}>{l}</span>)}
      </h1>

      <div className={s.escena} role="img" aria-label="Dos frascos de perfume, uno ámbar y otro rosado con tapa dorada, los dos con la etiqueta AROMA de Kirei, sobre un tronco de madera.">
        <span className={s.halo} aria-hidden="true" />
        {capa('tronco', s.capa)}
        <canvas ref={lienzo} className={s.capa} aria-hidden="true" />
        {frasco('rosa')}
        {frasco('kirei')}
        {/* El borde del tronco que queda delante de la base de cada frasco */}
        <div className={s.frente} aria-hidden="true">
          {capa('tronco', s.capa)}
          <canvas ref={copia} className={s.capa} />
        </div>
        {/* Sombras y luz que atraviesa el perfume, recortadas a la silueta del tronco */}
        {[s.sombras, s.luz].map((c) => (
          <div key={c} className={c} style={silueta('tronco')} aria-hidden="true">
            <span className={`${s.pie} ${s.rosa}`} /><span className={`${s.pie} ${s.kirei}`} />
          </div>
        ))}
        <div className={s.polvo} aria-hidden="true">
          {[18, 27, 35, 44, 52, 60, 69, 77].map((x, i) => <span key={x} style={{ left: `${x}%`, animationDelay: `${(i * 1.7) % 6}s`, animationDuration: `${6 + (i % 3) * 1.5}s` }} />)}
        </div>
      </div>

      {/* El frasco Kirei va delante del título y el rosa detrás: una copia de la parte de arriba del Kirei,
          en una capa igual a la escena, por encima de "PERFUMES" (la escena entera no puede partirse en dos capas). */}
      <div className={`${s.escena} ${s.escenaFrente}`} aria-hidden="true">{frasco('kirei')}</div>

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
