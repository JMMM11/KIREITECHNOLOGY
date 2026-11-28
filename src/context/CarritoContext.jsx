import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useDatos } from './DatosContext.jsx';
import { contarArticulos } from '../lib/totales.js';
import { precioDe } from '../lib/catalogo.js';

const CarritoContext = createContext(null);
const CLAVE = 'kirei-carrito';

const leer = () => {
  try { return JSON.parse(localStorage.getItem(CLAVE)) ?? []; } catch { return []; }
};

export const variantesDe = (p) => p.variantes ?? [{ id: 'unica', nombre: '', stock: p.stock ?? null }];
// Máximo 10 por línea: así el selector de cantidad no revela cuántas unidades hay.
export const topeCantidad = (stock) => (stock == null ? 10 : Math.min(stock, 10));
// Unidades que se pueden vender de un color: el menor entre su stock y el del producto (null = sin contar).
export const stockDe = (p, v) => { const n = [v?.stock, p?.stock].filter((x) => x != null); return n.length ? Math.min(...n) : null; };

export function CarritoProvider({ children }) {
  const { productos } = useDatos();
  const [lineas, setLineas] = useState(leer);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(CLAVE, JSON.stringify(lineas)); } catch { /* modo privado: el carrito dura mientras la pestaña esté abierta */ }
  }, [lineas]);

  // Detalle con precio actual del catálogo; se ignoran productos que ya no se venden o sin precio.
  const detalle = useMemo(() => lineas.flatMap((l) => {
    const p = productos.find((x) => x.id === l.productoId);
    if (!p) return [];
    const v = variantesDe(p).find((x) => x.id === l.variante);
    const precio = v && precioDe(p, v);
    if (precio == null) return [];
    // Sin unidades del producto o del color no se vende (las reglas lo rechazarían igual).
    const tope = topeCantidad(stockDe(p, v));
    if (tope === 0) return [];
    const foto = p.fotos[v.foto ?? 0] ?? null;
    return [{
      clave: `${p.id}:${v.id}`, productoId: p.id, variante: v.id, varianteNombre: v.nombre,
      // Posición del color en el producto (-1 = sin colores): la piden las reglas para revisar precio y stock.
      vi: p.variantes ? p.variantes.findIndex((x) => x.id === v.id) : -1,
      nombre: p.nombre, precio, cantidad: Math.min(l.cantidad, tope), foto, tono: p.tono,
      tope, ejemplo: !!p.ejemplo, porPedido: stockDe(p, v) == null,
    }];
  }), [lineas, productos]);

  const agregar = useCallback((productoId, variante, cantidad = 1) => {
    setLineas((ls) => {
      const p = productos.find((x) => x.id === productoId);
      const v = variantesDe(p).find((x) => x.id === variante);
      const tope = topeCantidad(stockDe(p, v));
      const existente = ls.find((l) => l.productoId === productoId && l.variante === variante);
      if (existente) return ls.map((l) => (l === existente ? { ...l, cantidad: Math.min(tope, l.cantidad + cantidad) } : l));
      return [...ls, { productoId, variante, cantidad: Math.min(tope, cantidad) }];
    });
  }, [productos]);

  const cambiarCantidad = useCallback((clave, cantidad) => {
    setLineas((ls) => ls
      .map((l) => (`${l.productoId}:${l.variante}` === clave ? { ...l, cantidad } : l))
      .filter((l) => l.cantidad > 0));
  }, []);

  const quitar = useCallback((clave) => cambiarCantidad(clave, 0), [cambiarCantidad]);
  const vaciar = useCallback(() => setLineas([]), []);

  const valor = useMemo(() => ({
    lineas: detalle,
    // Sin productos cargados, detalle queda vacío aunque haya líneas guardadas: así no decimos "vacío".
    guardadas: lineas.length,
    articulos: contarArticulos(detalle),
    subtotal: detalle.reduce((s, l) => s + l.precio * l.cantidad, 0),
    agregar, cambiarCantidad, quitar, vaciar,
    abierto, abrir: () => setAbierto(true), cerrar: () => setAbierto(false),
  }), [detalle, lineas.length, agregar, cambiarCantidad, quitar, vaciar, abierto]);

  return <CarritoContext.Provider value={valor}>{children}</CarritoContext.Provider>;
}

export const useCarrito = () => useContext(CarritoContext);
