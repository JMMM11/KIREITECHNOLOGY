import SeccionTienda from './SeccionTienda.jsx';

const DATOS = {
  categoriaId: 'anime',
  titulo: 'Anime',
  descripcion: 'Audífonos de clip y fundas para AirPods 4 de Pokémon en Panamá. Envío a domicilio o retiro gratis.',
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
