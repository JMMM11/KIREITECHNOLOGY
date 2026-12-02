// Título y descripción de cada página fija. Los usan las páginas (useTituloPagina) y scripts/compilar.mjs, que
// escribe un index.html propio por página: así Google ve el título correcto aunque no ejecute JavaScript.
import { SITIO } from './sitio.js';

export const PAGINAS = {
  tecnologia: { titulo: 'Tecnología', descripcion: 'Audífonos inalámbricos, relojes inteligentes y accesorios en Panamá con garantía. Lenovo, LIGE, OLEVS y más.' },
  aroma: { titulo: 'Aroma', descripcion: 'Perfumes de mujer y hombre en Panamá con Kirei Technology: Lattafa, Ariana Grande, Armaf y más. Envío a domicilio o retiro gratis.' },
  anime: { titulo: 'Anime', descripcion: 'Bocinas, audífonos de clip y fundas para AirPods 4 de Pokémon en Panamá. Envío a domicilio o retiro gratis.' },
  reparaciones: { titulo: 'Reparación de computadoras', descripcion: 'Reparación de computadoras y laptops en Panamá Oeste: diagnóstico, pantalla, batería, teclado, Windows y mantenimiento. Agenda por WhatsApp.' },
  ayuda: { titulo: 'Ayuda', descripcion: 'Cómo comprar en Kirei Technology: pedidos por WhatsApp, pago con Yappy, entregas en Panamá y garantía.' },
  // Función: el teléfono puede cambiar en /admin > Configuración.
  get contacto() { return { titulo: 'Contacto', descripcion: `Escríbenos por WhatsApp al ${SITIO.telefono} o por Instagram. Tienda en línea desde Panamá Oeste, pagos con Yappy o efectivo.` }; },
};

export const metaCategoria = (c) => ({ titulo: c.nombre, descripcion: `${c.nombre} en Panamá: ${c.frase.toLowerCase()}. Retiro gratis o envío a domicilio.` });

// "Nombre | Kirei Technology", salvo que pase de 60 letras (Google lo cortaría).
export function tituloCompleto(titulo) {
  if (!titulo) return `${SITIO.nombre} | Tecnología en Panamá`;
  const completo = `${titulo} | ${SITIO.nombre}`;
  return completo.length > 60 ? titulo : completo;
}
