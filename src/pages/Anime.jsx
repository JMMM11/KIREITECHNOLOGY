import SeccionTienda from './SeccionTienda.jsx';
import { PAGINAS } from '../data/paginas.js';

const DATOS = {
  categoriaId: 'anime',
  ...PAGINAS.anime,
  vacio: {
    titulo: 'Zona Anime: próximamente.',
    texto: 'Llaveros, peluches, pines y más de tus series favoritas. Estamos preparando la sección.',
    mensaje: 'Hola Kirei, avísenme cuando abran la Zona Anime.',
  },
  cabecera: { titulo: 'Zona Anime.', texto: 'Tecnología de tus series favoritas: también la ves en Tecnología.' },
};

export default function Anime() {
  return <SeccionTienda datos={DATOS} />;
}
