import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { INICIO } from '../../data/textos.js';
import { PRODUCTOS } from '../../data/productos.js';
import { useDatos } from '../../context/DatosContext.jsx';
import { formatoPrecio } from '../../lib/formatoPrecio.js';
import s from './HeroKirei.module.css';

const RUTA = import.meta.env.BASE_URL;
const DIAPOS = INICIO.hero.map((d) => ({ ...d, foto: `${RUTA}${d.foto}`, prof: `${RUTA}${d.prof}` }));
const ESPERA = 7000;   // ms entre diapositivas
const MOVIL = '(max-width: 899px)';   // igual que el corte del CSS: ahí la foto se encuadra a la derecha

// Portada: carrusel de productos. Info a la izquierda, foto en 2.5D a la derecha (escenaProfundidad.js).
// Mientras carga, o sin WebGL, se ve la foto fija. Pasa solo cada 7 s; se detiene con el mouse encima o con el foco dentro.
export default function HeroKirei() {
  const reducir = useReducedMotion();
  const { productos } = useDatos();
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [listo, setListo] = useState(false);
  const seccion = useRef(null), lienzo = useRef(null), api = useRef(null);

  const d = DIAPOS[i];
  const producto = productos.find((p) => p.id === d.productoId) ?? PRODUCTOS.find((p) => p.id === d.productoId);
  const ir = (n) => setI((n + DIAPOS.length) % DIAPOS.length);

  // Escena 2.5D: se arma una vez y se pausa fuera de pantalla o con la pestaña oculta.
  useEffect(() => {
    let vivo = true, visible = true;
    const seguir = () => (visible && !document.hidden ? api.current?.arrancar() : api.current?.parar());
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); });
    const movil = () => matchMedia(MOVIL).matches;
    import('./escenaProfundidad.js')
      .then((m) => m.crearProfundidad(lienzo.current, DIAPOS, { quieto: !!reducir, movil }))
      .then((a) => {
        if (!vivo) return a.destruir();
        api.current = a; setListo(true);
        io.observe(seccion.current); document.addEventListener('visibilitychange', seguir);
        seguir();
      })
      .catch(() => {});   // sin WebGL queda la foto fija
    return () => {
      vivo = false; io.disconnect(); document.removeEventListener('visibilitychange', seguir);
      api.current?.destruir(); api.current = null; setListo(false);
    };
  }, [reducir]);

  useEffect(() => { api.current?.mostrar(i); }, [i, listo]);

  useEffect(() => {
    if (pausa || reducir) return undefined;
    const t = setTimeout(() => ir(i + 1), ESPERA);
    return () => clearTimeout(t);
  }, [i, pausa, reducir]);

  const apuntar = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = lienzo.current.getBoundingClientRect();
    api.current?.apuntar(((e.clientX - r.left) / r.width - 0.5) * 2, -((e.clientY - r.top) / r.height - 0.5) * 2);
  };

  const entra = reducir ? { opacity: 0 } : { opacity: 0, y: 16 };
  const sale = reducir ? { opacity: 0 } : { opacity: 0, y: -12 };

  return (
    <section
      ref={seccion}
      className={s.hero}
      aria-roledescription="carrusel"
      aria-label="Productos destacados"
      onPointerMove={apuntar}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPausa(true)}
      onPointerLeave={() => { setPausa(false); api.current?.apuntar(null); }}
      onFocus={() => setPausa(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPausa(false)}
    >
      <div className={s.escena} data-listo={listo || undefined} aria-hidden="true">
        {DIAPOS.map((x, n) => (
          <img
            key={x.foto} className={s.foto} src={x.foto} alt="" width="1376" height="768"
            data-activa={n === i || undefined} fetchPriority={n === 0 ? 'high' : undefined} decoding="async"
          />
        ))}
        <canvas ref={lienzo} className={s.lienzo} />
        <span className={s.velo} />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={d.marcaAgua} className={s.marcaAgua} aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
          {d.marcaAgua}
        </motion.span>
      </AnimatePresence>

      <div className={`contenedor ${s.contenido}`}>
        <h1 className={s.marca}>Kirei Technology <span>· Tecnología sin complicarte en Panamá</span></h1>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={i} className={s.diapo} role="group" aria-roledescription="diapositiva" aria-label={`${i + 1} de ${DIAPOS.length}`}
            initial={entra} animate={{ opacity: 1, y: 0 }} exit={sale} transition={{ duration: reducir ? 0.2 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className={s.etiqueta}>{d.etiqueta}</p>
            <p className={s.titulo}><span>{d.titulo[0]}</span> <strong>{d.titulo[1]}</strong></p>
            <p className={s.frase}>{d.frase}</p>

            <dl className={s.datos}>
              {d.datos.map((x) => (
                <div key={x.valor}><dt>{x.valor}</dt><dd>{x.etiqueta}</dd></div>
              ))}
            </dl>

            {producto && (
              <div className={s.compra}>
                {producto.precioCentavos ? <p className={s.precio}>{formatoPrecio(producto.precioCentavos)}</p> : null}
                <Link href={`/producto/${producto.slug ?? producto.id}`} className={s.boton}>Ver producto</Link>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className={s.controles}>
          <button type="button" className={s.flecha} onClick={() => ir(i - 1)} aria-label="Producto anterior">‹</button>
          <div className={s.puntos}>
            {DIAPOS.map((x, n) => (
              <button
                key={x.foto} type="button" className={s.punto} onClick={() => ir(n)}
                aria-label={`Ver producto ${n + 1} de ${DIAPOS.length}`} aria-current={n === i || undefined}
              >
                <span key={n === i ? `${i}-${pausa}` : undefined} data-corre={n === i && !pausa && !reducir ? '' : undefined} />
              </button>
            ))}
          </div>
          <button type="button" className={s.flecha} onClick={() => ir(i + 1)} aria-label="Producto siguiente">›</button>
        </div>
      </div>
    </section>
  );
}
