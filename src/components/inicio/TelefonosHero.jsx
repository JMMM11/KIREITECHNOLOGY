import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { PRODUCTOS } from '../../data/productos.js';
import { INICIO } from '../../data/textos.js';
import { formatoPrecio } from '../../lib/formatoPrecio.js';
import s from './TelefonosHero.module.css';

const SECCIONES_MENU = ['Tecnología', 'Reparaciones', 'Aroma', 'Anime'];
const RUTA = import.meta.env.BASE_URL;
// Producto destacado en el teléfono derecho (INICIO.destacado): sus fotos livianas pasan solas en la pantalla 3D.
const D = INICIO.destacado;
const producto = PRODUCTOS.find((p) => p.id === D.productoId);
const precio = producto?.precioCentavos ? formatoPrecio(producto.precioCentavos) : '';
const FOTOS = D.fotos.map((f) => `${RUTA}${f}`);

// Un móvil con marco de titanio, isla, botones laterales y brillo. Todo el tamaño interior va en cqw: escala con el ancho del marco.
function Movil({ className, children }) {
  return (
    <div className={s.caja}>
      <div className={`${s.marco} ${className}`}>
        <div className={s.pantalla}>
          <span className={s.isla} />
          {children}
          <span className={s.brillo} />
          <span className={s.barra} />
        </div>
      </div>
    </div>
  );
}

// Decorativo: lo que dice la portada está en el texto. Los teléfonos se dibujan en 3D en vivo (escenaTelefonos.js);
// mientras cargan solo se ve el resplandor; si fallan (sin WebGL) aparecen estos mismos teléfonos hechos en CSS, que flotan a destiempo.
export default function TelefonosHero() {
  const reducir = useReducedMotion();
  const caja = useRef(null), lienzo = useRef(null);
  const [listo, setListo] = useState(false), [fallo, setFallo] = useState(false);
  useEffect(() => {
    let api = null, vivo = true, visible = true;
    const seguir = () => (visible && !document.hidden ? api?.arrancar() : api?.parar());
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); });
    const opciones = { quieto: !!reducir, fotos: FOTOS, textos: { titulo: D.pantalla.titulo, detalle: D.pantalla.detalle, precio } };
    import('./escenaTelefonos.js')
      .then((m) => m.crearTelefonos(lienzo.current, opciones))
      .then((a) => {
        if (!vivo) return a.destruir();
        api = a; setListo(true);
        io.observe(caja.current); document.addEventListener('visibilitychange', seguir);
        seguir();
      })
      .catch(() => { if (vivo) setFallo(true); });   // sin WebGL se muestran los teléfonos de CSS
    return () => { vivo = false; io.disconnect(); document.removeEventListener('visibilitychange', seguir); api?.destruir(); };
  }, [reducir]);
  const flota = (alto, duracion, retraso) => (reducir ? {} : {
    animate: { y: [0, -alto, 0] },
    transition: { duration: duracion, ease: 'easeInOut', repeat: Infinity, delay: retraso },
  });
  return (
    <div ref={caja} className={s.escena} data-listo={listo || undefined} data-fallo={fallo || undefined} aria-hidden="true">
      <span className={s.resplandor} />
      <div ref={lienzo} className={s.tres} />
      <motion.div className={`${s.lado} ${s.izquierdo}`} {...flota(10, 5.2, 1.4)}>
        <Movil className={s.menuMovil}>
          <div className={s.menu}>
            <img className={s.menuLogo} src={`${RUTA}marca/kirei-logo-fondo-oscuro.svg`} alt="" width="428" height="102" />
            <ul className={s.menuLista}>
              {SECCIONES_MENU.map((n, i) => (
                <li key={n} data-activo={i === 0 ? '' : undefined}><span>{n}</span><b>›</b></li>
              ))}
            </ul>
            <span className={s.menuPie}>Retiro gratis · Envío a domicilio</span>
          </div>
        </Movil>
      </motion.div>

      <motion.div className={`${s.lado} ${s.derecho}`} {...flota(14, 4.4, 1.9)}>
        <Movil className={s.inicioMovil}>
          <div className={s.inicio}>
            <div className={s.inicioBarra}>
              <img src={`${RUTA}marca/kirei-logo-fondo-oscuro.svg`} alt="" width="428" height="102" />
            </div>
            <p className={s.inicioTitulo}>{D.pantalla.titulo[0]}<br /><span>{D.pantalla.titulo[1]}</span></p>
            <div className={s.tarjeta}>
              <div className={s.tarjetaFoto}><img src={FOTOS[0]} alt="" width="900" height="900" /></div>
              <p className={s.tarjetaNombre}>{D.pantalla.detalle}</p>
              <p className={s.tarjetaPrecio}>{precio}</p>
            </div>
            <span className={s.boton}>Ver producto</span>
          </div>
        </Movil>
      </motion.div>
    </div>
  );
}
