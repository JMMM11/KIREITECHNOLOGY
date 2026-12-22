import { Link } from 'wouter';
import { motion } from 'motion/react';
import Foto from '../ui/Foto.jsx';
import Precio from './Precio.jsx';
import BotonFavorito from './BotonFavorito.jsx';
import { useDatos } from '../../context/DatosContext.jsx';
import { variosPrecios } from '../../lib/catalogo.js';
import { marcarFoto } from '../../lib/transicion.js';
import s from './TarjetaProducto.module.css';

// El enlace cubre la tarjeta: se agrega al carrito desde la página del producto, igual para todos.
export default function TarjetaProducto({ producto: p, prioridad = false }) {
  const { categoriaPorId } = useDatos();

  return (
    <motion.article layout className={s.tarjeta} data-tarjeta initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
      <div className={`${s.media} ${s[p.tono] ?? ''}`} data-foto-tarjeta>
        <Foto foto={p.fotos[0]} alt="" prioridad={prioridad} sizes="(min-width: 1100px) 22vw, (min-width: 700px) 30vw, 45vw" />
        {/* Sin avisos de estado (últimas unidades, agotado...) en la grilla: solo en la página del producto. */}
        <BotonFavorito producto={p} />
      </div>
      <div className={s.cuerpo}>
        <p className={s.categoria}>{categoriaPorId(p.categoriaId)?.nombre}</p>
        <h3 className={s.nombre}>
          <Link href={`/producto/${p.slug}`} className={s.enlace} transition onClick={(e) => marcarFoto(e.currentTarget.closest('[data-tarjeta]')?.querySelector('[data-foto-tarjeta]'))}>{p.nombre}</Link>
        </h3>
        <div className={s.pie}>
          <Precio producto={p} desde={variosPrecios(p)} />
        </div>
      </div>
    </motion.article>
  );
}
