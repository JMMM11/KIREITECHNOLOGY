import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { useReducedMotion } from 'motion/react';
import { INICIO } from '../../data/textos.js';
import { PRODUCTOS } from '../../data/productos.js';
import PIEZAS from '../../data/heroPiezas.json';
import PODIO from '../../data/heroPodio.json';
import { useDatos } from '../../context/DatosContext.jsx';
import { seguirInclinacion } from '../../lib/inclinacion.js';
import s from './HeroKirei.module.css';

const RUTA = import.meta.env.BASE_URL;
const DIAPOS = INICIO.hero.map((d) => ({ ...d, ...PIEZAS[d.piezas] }));
const ESPERA = 4000;   // ms entre diapositivas: la entrada dura ~1 s y quedan ~3 s para verla
const dos = (n) => String(n).padStart(2, '0');
// Chispas que suben detrás del producto: posición x (%), retraso y duración (s) fijos para que no cambien en cada render.
const CHISPAS = [[8, 0, 9], [18, 3.2, 11], [27, 6.1, 8], [36, 1.4, 12], [44, 4.8, 10], [52, 7.5, 9], [60, 2.3, 11], [68, 5.6, 8], [76, 0.8, 12], [85, 3.9, 10], [92, 6.8, 9], [48, 9, 13]];

// Portada: carrusel de productos sobre un podio 3D (render de Blender), con una palabra gigante detrás.
// Cada producto está recortado en piezas (scripts/hero-piezas.py) que flotan por separado y siguen al mouse
// según qué tan cerca están (cerca). Frase, cifras y botón a la izquierda; nombre y contador a la derecha.
// Todas las diapositivas quedan montadas una encima de otra y cambian con CSS. Pasa sola cada 7 s;
// se detiene con el mouse encima o con el foco dentro.
export default function HeroKirei() {
  const reducir = useReducedMotion();
  const { productos } = useDatos();
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const seccion = useRef(null);
  const ir = (n) => setI((n + DIAPOS.length) % DIAPOS.length);

  // Paralaje: el mouse (o la inclinación del celular) mueve --mx/--my (-1 a 1); cada pieza lo multiplica por su cercanía.
  useEffect(() => (reducir ? undefined : seguirInclinacion(seccion.current)), [reducir]);

  useEffect(() => {
    if (pausa) return undefined;   // sin flechas, pasa sola también con movimiento reducido (ahí solo hay fundidos)
    const t = setTimeout(() => ir(i + 1), ESPERA);
    return () => clearTimeout(t);
  }, [i, pausa]);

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
        <h1 className="sr-only">Kirei Technology · Tecnología sin complicarte en Panamá</h1>

        <div className={s.pila} style={{ '--podio-prop': PODIO.proporcion, '--tapa-y': PODIO.tapaY, '--tapa-ancho': PODIO.tapaAncho }}>
          <div className={s.podio} aria-hidden="true">
            <img src={`${RUTA}hero/podio.webp`} alt="" width="1840" height="680" decoding="async" />
            <span />
          </div>

          {DIAPOS.map((d, n) => {
            const producto = productos.find((p) => p.id === d.productoId) ?? PRODUCTOS.find((p) => p.id === d.productoId);
            const activa = n === i;
            return (
              <div
                key={d.productoId} className={s.diapo} data-activa={activa || undefined} inert={!activa}
                role="group" aria-roledescription="diapositiva" aria-label={`${n + 1} de ${DIAPOS.length}`} aria-hidden={!activa || undefined}
              >
                <div className={s.lado}>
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
          </div>
        </div>
      </div>
    </section>
  );
}
