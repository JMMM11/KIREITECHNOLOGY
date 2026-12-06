import { Link } from 'wouter';
import Aparece from '../ui/Aparece.jsx';
import Foto from '../ui/Foto.jsx';
import { PRODUCTOS } from '../../data/productos.js';
import { FOTOS_REPARACION } from '../../data/servicios.js';
import s from './QueHacemos.module.css';

const fotoDe = (id, pista) => { const f = PRODUCTOS.find((p) => p.id === id)?.fotos ?? []; return (pista && f.find((x) => x.src.includes(pista))) || f[0]; };

// Las cuatro secciones, cada una con una foto real de lo que vende. Toda la tarjeta lleva a su sección.
const SECCIONES = [
  { id: 'tecno', nombre: 'Tecnología', texto: 'Audífonos, relojes y accesorios con garantía.', href: '/tecnologia', ver: 'Ver tecnología',
    foto: fotoDe('lenovo-gm2-pro', 'iluminación cian'), sizes: '(min-width: 900px) 52vw, 92vw' },
  { id: 'taller', nombre: 'Reparaciones', texto: 'Diagnóstico, pantalla, batería, teclado y Windows.', href: '/reparaciones', ver: 'Ver reparaciones',
    foto: FOTOS_REPARACION.portada, sizes: '(min-width: 900px) 40vw, 92vw' },
  { id: 'aroma', nombre: 'Aroma', texto: 'Perfumes y fragancias.', href: '/aroma', ver: 'Ver perfumes',
    foto: fotoDe('lattafa-mayar'), sizes: '(min-width: 900px) 20vw, 46vw' },
  { id: 'anime', nombre: 'Anime', texto: 'Accesorios de tus series favoritas.', href: '/anime', ver: 'Ver anime',
    foto: fotoDe('reloj-bolsillo-luffy'), sizes: '(min-width: 900px) 20vw, 46vw' },
];

function Tarjeta({ sec, i }) {
  return (
    <Aparece alVer como="article" i={i} className={`${s.tarjeta} ${s[sec.id]}`} aria-labelledby={`t-${sec.id}`}>
      <div className={s.fotoFondo}>{sec.foto && <Foto foto={sec.foto} alt="" sizes={sec.sizes} />}</div>
      <div className={s.velo} />
      <div className={s.contenido}>
        <h3 id={`t-${sec.id}`} className={s.nombre}>{sec.nombre}</h3>
        <p className={s.texto}>{sec.texto}</p>
        {/* El enlace se estira sobre toda la tarjeta (::after): un solo destino, un solo foco. */}
        <Link href={sec.href} className={s.enlace}>{sec.ver} <span aria-hidden="true">›</span></Link>
      </div>
    </Aparece>
  );
}

// Introducción de la portada: qué hace y qué vende Kirei. La compra ocurre en cada sección, no aquí.
export default function QueHacemos() {
  const [tecno, taller, aroma, anime] = SECCIONES;
  return (
    <section className={`seccion ${s.seccion}`} aria-labelledby="que-hacemos">
      <div className="contenedor">
        <div className={s.encabezado}>
          <Aparece alVer como="h2" id="que-hacemos" className={s.titulo}>Lo que hacemos.</Aparece>
          <Aparece alVer como="p" i={1} className={s.bajada}>Vendemos tecnología, reparamos tu computadora y ahora también perfumes.</Aparece>
        </div>

        <div className={s.rejilla}>
          <Tarjeta sec={tecno} i={0} />
          <div className={s.columna}>
            <Tarjeta sec={taller} i={1} />
            <div className={s.par}>
              <Tarjeta sec={aroma} i={2} />
              <Tarjeta sec={anime} i={3} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
