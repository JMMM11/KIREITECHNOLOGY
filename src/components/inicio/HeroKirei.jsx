import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { useReducedMotion } from 'motion/react';
import { INICIO } from '../../data/textos.js';
import { PRODUCTOS } from '../../data/productos.js';
import PIEZAS from '../../data/heroPiezas.json';
import { useDatos } from '../../context/DatosContext.jsx';
import { formatoPrecio } from '../../lib/formatoPrecio.js';
import s from './HeroKirei.module.css';

const RUTA = import.meta.env.BASE_URL;
const DIAPOS = INICIO.hero.map((d) => ({ ...d, ...PIEZAS[d.piezas] }));
const ESPERA = 7000;   // ms entre diapositivas (igual que la barra de progreso del CSS)
const dos = (n) => String(n).padStart(2, '0');
// Chispas que suben detrás del producto: posición x (%), retraso y duración (s) fijos para que no cambien en cada render.
const CHISPAS = [[8, 0, 9], [18, 3.2, 11], [27, 6.1, 8], [36, 1.4, 12], [44, 4.8, 10], [52, 7.5, 9], [60, 2.3, 11], [68, 5.6, 8], [76, 0.8, 12], [85, 3.9, 10], [92, 6.8, 9], [48, 9, 13]];

// Portada: carrusel de productos sobre un podio que brilla, con una palabra gigante detrás.
// Cada producto está recortado en piezas (scripts/hero-piezas.py) que flotan por separado y siguen al mouse
// según qué tan cerca están (cerca). Precio y colores a la izquierda; nombre, contador y flechas a la derecha.
// Todas las diapositivas quedan montadas una encima de otra y cambian con CSS. Pasa sola cada 7 s;
// se detiene con el mouse encima o con el foco dentro.
export default function HeroKirei() {
  const reducir = useReducedMotion();
  const { productos } = useDatos();
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const seccion = useRef(null);
  const ir = (n) => setI((n + DIAPOS.length) % DIAPOS.length);

  // Paralaje: el mouse en toda la ventana mueve --mx/--my (-1 a 1) con un seguimiento suave; cada pieza lo multiplica por su cercanía.
  useEffect(() => {
    if (reducir || !matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const el = seccion.current;
    const meta = { x: 0, y: 0 }, act = { x: 0, y: 0 };
    let cuadro = 0;
    const paso = () => {
      act.x += (meta.x - act.x) * 0.07; act.y += (meta.y - act.y) * 0.07;
      el.style.setProperty('--mx', act.x.toFixed(4)); el.style.setProperty('--my', act.y.toFixed(4));
      cuadro = Math.abs(meta.x - act.x) + Math.abs(meta.y - act.y) > 0.001 ? requestAnimationFrame(paso) : 0;
    };
    const mover = (e) => {
      meta.x = (e.clientX / innerWidth - 0.5) * 2; meta.y = (e.clientY / innerHeight - 0.5) * 2;
      if (!cuadro) cuadro = requestAnimationFrame(paso);
    };
    addEventListener('pointermove', mover, { passive: true });
    return () => { removeEventListener('pointermove', mover); cancelAnimationFrame(cuadro); };
  }, [reducir]);

  useEffect(() => {
    if (pausa || reducir) return undefined;
    const t = setTimeout(() => ir(i + 1), ESPERA);
    return () => clearTimeout(t);
  }, [i, pausa, reducir]);

  return (
    <section
      ref={seccion}
      className={s.hero}
      style={{ '--tono': DIAPOS[i].tono }}
      aria-roledescription="carrusel"
      aria-label="Productos destacados"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPausa(true)}
      onPointerLeave={() => setPausa(false)}
      onFocus={() => setPausa(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPausa(false)}
    >
      <div className={s.fondo} aria-hidden="true">
        {CHISPAS.map(([x, retraso, dur]) => (
          <span key={x} className={s.chispa} style={{ left: `${x}%`, animationDelay: `${retraso}s`, animationDuration: `${dur}s` }} />
        ))}
      </div>

      {DIAPOS.map((d, n) => (
        <p key={d.palabra} className={s.palabra} data-activa={n === i || undefined} aria-hidden="true">
          {[...d.palabra].map((letra, k) => <span key={k} style={{ '--k': k }}>{letra}</span>)}
        </p>
      ))}

      <div className={`contenedor ${s.marco}`}>
        <h1 className={s.marca}>Kirei Technology <span>· Tecnología sin complicarte en Panamá</span></h1>

        <div className={s.pila}>
          <div className={s.podio} aria-hidden="true"><span /></div>

          {DIAPOS.map((d, n) => {
            const producto = productos.find((p) => p.id === d.productoId) ?? PRODUCTOS.find((p) => p.id === d.productoId);
            const activa = n === i;
            const colores = producto?.variantes?.filter((v) => v.muestra) ?? [];
            return (
              <div
                key={d.productoId} className={s.diapo} data-activa={activa || undefined} inert={!activa}
                role="group" aria-roledescription="diapositiva" aria-label={`${n + 1} de ${DIAPOS.length}`} aria-hidden={!activa || undefined}
              >
                <div className={s.lado}>
                  <p className={s.etiqueta}>{d.etiqueta}</p>
                  {producto && <p className={s.nombre}>{producto.nombre}</p>}
                </div>

                <div className={s.escena} aria-hidden="true">
                  <div className={s.producto} style={{ aspectRatio: d.proporcion }}>
                    {d.piezas.map((p, k) => (
                      <span
                        key={p.src} className={s.pieza}
                        style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, '--c': p.cerca, '--k': k, '--dur': `${5.2 + k * 1.3}s`, '--fase': `${-k * 1.7}s` }}
                      >
                        <span className={s.flota}>
                          <img src={`${RUTA}${p.src}`} alt="" width={p.ancho} height={p.alto} decoding="async" fetchPriority={n === 0 ? 'high' : undefined} />
                          <span className={s.brillo} style={{ maskImage: `url(${RUTA}${p.src})`, WebkitMaskImage: `url(${RUTA}${p.src})` }} />
                        </span>
                      </span>
                    ))}
                    <span className={s.sombra} />
                  </div>
                </div>

                <div className={s.info}>
                  {producto?.precioCentavos ? <p className={s.precio}>{formatoPrecio(producto.precioCentavos)}</p> : null}
                  {colores.length > 1 && (
                    <div className={s.colores}>
                      <span className="sr-only">Colores: {colores.map((v) => v.nombre).join(', ')}</span>
                      {colores.map((v) => <span key={v.id} className={s.color} style={{ background: v.muestra }} title={v.nombre} aria-hidden="true" />)}
                    </div>
                  )}
                  <p className={s.frase}>{d.frase}</p>
                  <dl className={s.datos}>
                    {d.datos.map((x) => (
                      <div key={x.valor}><dt>{x.valor}</dt><dd>{x.etiqueta}</dd></div>
                    ))}
                  </dl>
                  {producto && <Link href={`/producto/${producto.slug ?? producto.id}`} className={s.boton}>Ver producto</Link>}
                </div>
              </div>
            );
          })}

          <div className={s.controles}>
            <p className={s.contador} aria-hidden="true">
              <span className={s.actual}>
                {DIAPOS.map((d, n) => <span key={d.palabra} data-activa={n === i || undefined}>{dos(n + 1)}</span>)}
              </span>
              <span className={s.total}>/ {dos(DIAPOS.length)}</span>
            </p>
            <div className={s.botones}>
              <button type="button" className={s.flecha} onClick={() => ir(i - 1)} aria-label="Producto anterior">‹</button>
              <button type="button" className={s.flecha} onClick={() => ir(i + 1)} aria-label="Producto siguiente">›</button>
            </div>
            <div className={s.puntos}>
              {DIAPOS.map((d, n) => (
                <button
                  key={d.palabra} type="button" className={s.punto} onClick={() => ir(n)}
                  aria-label={`Ver producto ${n + 1} de ${DIAPOS.length}`} aria-current={n === i || undefined}
                >
                  <span key={n === i ? `${i}-${pausa}` : undefined} data-corre={n === i && !pausa && !reducir ? '' : undefined} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
