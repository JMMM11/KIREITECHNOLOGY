// Categorías de la tienda (lógica pura, probada en tests/configuracion.test.js). Las reglas exigen la misma forma.
import { SECCIONES } from '../data/catalogos.js';

export const SECCIONES_ID = SECCIONES.map((s) => s.id);
// Aroma y Anime son secciones enteras de la tienda: se editan, pero no se borran ni se ocultan desde el panel.
export const CATEGORIAS_FIJAS = ['aroma', 'anime'];

export function normalizarCategoria({ seccion, nombre, frase, orden, visible }) {
  return {
    seccion: SECCIONES_ID.includes(seccion) ? seccion : 'tecnologia',
    nombre: String(nombre ?? '').trim().slice(0, 40),
    frase: String(frase ?? '').trim().slice(0, 120),
    orden: Number.isInteger(orden) && orden >= 0 && orden <= 999 ? orden : 99,
    visible: visible !== false,
  };
}

// Problemas de una categoría antes de guardarla; vacío = se puede guardar.
export function erroresCategoria(c, { ids = [], nueva = false } = {}) {
  const e = {};
  if (!c.nombre?.trim()) e.nombre = 'Escribe el nombre.';
  if (nueva && !/^[a-z0-9-]{2,40}$/.test(c.id ?? '')) e.id = 'Solo letras minúsculas, números y guiones (2 a 40).';
  else if (nueva && ids.includes(c.id)) e.id = 'Ya existe una categoría con ese código.';
  return e;
}

// No se borra una categoría con productos (quedarían sin categoría) ni una sección fija.
export function puedeBorrar(id, productos) {
  if (CATEGORIAS_FIJAS.includes(id)) return 'Es una sección de la tienda: se puede editar, no borrar.';
  const n = productos.filter((p) => p.categoriaId === id).length;
  return n ? `Tiene ${n} producto${n === 1 ? '' : 's'}. Muévelos a otra categoría primero.` : '';
}
