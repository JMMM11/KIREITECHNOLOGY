// La tienda tiene tres secciones. Anime va de la mano de Tecnología: sus productos son de tecnología y
// aparecen en las dos (tambienEn: ['anime'] en src/data/productos.js). Cada categoría pertenece a una. El ícono se resuelve en components/iconos.js por id.
export const SECCIONES = [
  { id: 'tecnologia', nombre: 'Tecnología', frase: 'Audífonos, relojes, cargadores y accesorios de PC', ruta: '/tecnologia' },
  { id: 'aroma', nombre: 'Aroma', frase: 'Perfumes y fragancias', ruta: '/aroma' },
  { id: 'anime', nombre: 'Anime', frase: 'Tecnología de Pokémon y tus series favoritas', ruta: '/anime' },
];

export const CATEGORIAS = [
  { id: 'audifonos', seccion: 'tecnologia', nombre: 'Audífonos', frase: 'Inalámbricos, gaming y ediciones especiales', orden: 1, visible: true },
  { id: 'relojes', seccion: 'tecnologia', nombre: 'Relojes', frase: 'Inteligentes y analógicos, para hombre y dama', orden: 2, visible: true },
  { id: 'cargadores', seccion: 'tecnologia', nombre: 'Cargadores y power banks', frase: 'Energía para llevar', orden: 3, visible: false },
  { id: 'accesorios-pc', seccion: 'tecnologia', nombre: 'Accesorios', frase: 'Fundas para tus audífonos y más', orden: 4, visible: true },
  { id: 'gaming', seccion: 'tecnologia', nombre: 'Gaming', frase: 'Controles y accesorios para jugar', orden: 5, visible: true },
  { id: 'bocinas', seccion: 'tecnologia', nombre: 'Bocinas', frase: 'Sonido inalámbrico para llevar', orden: 6, visible: true },
  { id: 'regalos', seccion: 'tecnologia', nombre: 'Regalos', frase: 'Detalles curiosos para sorprender', orden: 7, visible: true },
  { id: 'aroma', seccion: 'aroma', nombre: 'Aroma', frase: 'Perfumes y fragancias', orden: 8, visible: true },
  { id: 'anime', seccion: 'anime', nombre: 'Anime', frase: 'Tecnología de Pokémon y tus series favoritas', orden: 9, visible: true },
];

export const ORDENES = [
  { id: 'relevancia', nombre: 'Destacados primero' },
  { id: 'precio-asc', nombre: 'Precio: menor a mayor' },
  { id: 'precio-desc', nombre: 'Precio: mayor a menor' },
  { id: 'nombre', nombre: 'Nombre: A a Z' },
];

export const DISPOSITIVOS = ['Laptop', 'PC de escritorio', 'Otro'];
