import { anchosWeb, rutaOptimizada, rutaWeb } from '../../lib/fotos.js';
import s from './Foto.module.css';

const RUTA = import.meta.env.BASE_URL;

// Foto con ancho y alto definidos para que no salte el diseño.
// foto.src: archivo de Productos/ (se sirve el original, a pedido del dueño: las copias JPG perdían calidad; si es PNG,
// el navegador baja antes su WebP sin pérdida, con los mismos píxeles y ~45% menos peso),
// de reparaciones/ o perfumes/ (su copia liviana de web/, los originales pesan ~2 MB) o URL de Cloudinary (ya optimizada).
export default function Foto({ foto, alt = '', sizes = '(min-width: 900px) 40vw, 90vw', prioridad = false, className = '' }) {
  if (!foto?.src) {
    return (
      <span className={`${s.vacia} ${className}`}>
        <img className={s.icono} src={`${RUTA}marca/kirei-icono.svg`} alt="" width="20" height="38" />
        <span>Foto pendiente</span>
      </span>
    );
  }
  const externa = /^https?:/.test(foto.src);
  const directa = externa || foto.src.startsWith('Productos/');
  const anchos = anchosWeb(foto.src);
  const url = (src) => `${RUTA}${encodeURI(src)}`;
  const imagen = (
    <img
      className={className}
      src={externa ? foto.src : directa ? url(foto.src) : url(rutaWeb(foto.src, anchos[1]))}
      srcSet={directa ? undefined : anchos.map((w) => `${url(rutaWeb(foto.src, w))} ${w}w`).join(', ')}
      sizes={directa ? undefined : sizes}
      width={foto.ancho}
      height={foto.alto}
      alt={alt}
      loading={prioridad ? 'eager' : 'lazy'}
      fetchPriority={prioridad ? 'high' : undefined}
      decoding="async"
      draggable="false"
    />
  );
  const optimizada = !externa && rutaOptimizada(foto.src);
  // display: contents: el <picture> no ocupa lugar, así los estilos de cada componente siguen aplicando al <img>.
  return optimizada
    ? <picture style={{ display: 'contents' }}><source type="image/webp" srcSet={url(optimizada)} />{imagen}</picture>
    : imagen;
}
