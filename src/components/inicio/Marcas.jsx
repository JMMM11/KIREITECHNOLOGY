import { INICIO } from '../../data/textos.js';
import s from './Marcas.module.css';

// Cinta infinita de logos. La lista va dos veces seguidas y se desplaza la mitad: al terminar, empieza igual.
// Siempre en movimiento (pedido del dueño). Quien pide "reducir movimiento" en su equipo la ve quieta.
// Con "reducir movimiento" los logos quedan quietos en filas.
export default function Marcas() {
  const { titulo, lista } = INICIO.marcas;
  const logos = (copia) => lista.map((m) => (
    <li key={`${copia}-${m.nombre}`} className={s.marca} aria-hidden={copia ? 'true' : undefined}>
      <img src={`${import.meta.env.BASE_URL}${m.logo}`} alt={copia ? '' : m.nombre} width={m.ancho} height={m.alto} loading="lazy" decoding="async" />
    </li>
  ));
  return (
    <section className={`seccion ${s.seccion}`} aria-labelledby="marcas-titulo">
      <div className={`contenedor ${s.cabecera}`}>
        <h2 id="marcas-titulo" className="titulo">{titulo}</h2>
      </div>
      <div className={s.ventana}>
        <ul className={s.cinta} aria-label="Marcas">
          {logos(0)}
          {logos(1)}
        </ul>
      </div>
    </section>
  );
}
