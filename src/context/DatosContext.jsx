import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cargarConfiguracion, datosIniciales, listarCategorias, listarProductos } from '../services/tienda.js';
import { normalizarConfiguracion } from '../lib/configuracion.js';

const DatosContext = createContext(null);

export function DatosProvider({ children }) {
  const [estado, setEstado] = useState(() => {
    const { productos, categorias } = datosIniciales();
    return { productos: productos ?? [], categorias, cargando: productos == null, error: null };
  });

  const cargar = useCallback(async () => {
    setEstado((e) => ({ ...e, cargando: e.productos.length === 0, error: null }));
    try {
      const [productos, categorias] = await Promise.all([listarProductos(), listarCategorias()]);
      setEstado({ productos, categorias, cargando: false, error: null });
    } catch {
      setEstado((e) => ({ ...e, cargando: false, error: 'No pudimos cargar los productos. Revisa tu conexión y vuelve a intentarlo.' }));
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  // La configuración llega aparte: si falla, la tienda sigue con la última guardada. Al llegar, los que usan
  // useDatos se vuelven a dibujar con el teléfono, las tarifas y los datos legales al día.
  const [configuracion, setConfiguracion] = useState(() => normalizarConfiguracion({}));
  useEffect(() => { cargarConfiguracion().then(setConfiguracion).catch(() => {}); }, []);

  const valor = useMemo(() => ({
    ...estado,
    configuracion,
    reintentar: cargar,
    productoPorId: (id) => estado.productos.find((p) => p.id === id),
    categoriaPorId: (id) => estado.categorias.find((c) => c.id === id),
  }), [estado, cargar, configuracion]);

  return <DatosContext.Provider value={valor}>{children}</DatosContext.Provider>;
}

export const useDatos = () => useContext(DatosContext);
