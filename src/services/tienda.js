// Única puerta a los datos. Con Firebase configurado (.env.local) lee Firestore; si no, los archivos de data/.
// Los componentes no se enteran de la diferencia.
import { PRODUCTOS } from '../data/productos.js';
import { CATEGORIAS } from '../data/catalogos.js';
import { SITIO, TARIFAS } from '../data/sitio.js';
import { ESTADOS_EJEMPLO, PEDIDOS_EJEMPLO } from '../data/productosEjemplo.js';
import { armarPedido, idPedido, lineasInvalidas, siguienteNumero } from '../lib/pedidos.js';
import { calcularTotales } from '../lib/totales.js';
import { datosCita } from '../lib/cita.js';
import { quedanPocas } from '../lib/catalogo.js';
import { aplicarConfiguracion, configInicial, guardarLocal } from '../lib/configuracion.js';

// El estado lo decide la capa de datos, no el componente.
export function estadoProducto(p) {
  if (p.stock === 0) return 'agotado';
  if (p.precioAntesCentavos != null && p.precioCentavos != null && p.precioAntesCentavos > p.precioCentavos) return 'oferta';
  if (quedanPocas(p.stock)) return 'ultimas';
  if (p.nuevo) return 'nuevo';
  return null;
}

function preparar(p, vistaPrevia) {
  const ejemplo = vistaPrevia ? ESTADOS_EJEMPLO[p.id] : null;
  const base = ejemplo ? { ...p, ...ejemplo, ejemplo: true } : p;
  return { ...base, slug: base.slug ?? base.id, estadoVenta: estadoProducto(base) };
}

export const conFirebase = Boolean(import.meta.env?.VITE_FIREBASE_PROJECT_ID);

// Firebase se descarga solo si está configurado. Una consulta por visita; si falla, se puede reintentar.
// FromServer: sin conexión, getDocs devuelve la caché vacía sin error y la tienda diría "no hay productos".
let enNube = null;
function publicadosNube() {
  enNube ??= Promise.all([import('./firebase.js'), import('firebase/firestore')])
    .then(([{ db }, { collection, getDocsFromServer, query, where }]) => getDocsFromServer(query(collection(db, 'productos'), where('estado', '==', 'publicado'))))
    .then((snap) => snap.docs.map((d) => preparar({ id: d.id, ...d.data() }, false)))
    .catch((e) => { enNube = null; throw e; });
  return enNube;
}

const publicados = (vistaPrevia) => PRODUCTOS.filter((p) => p.estado === 'publicado').map((p) => preparar(p, vistaPrevia));
const visibles = (lista) => lista.filter((c) => c.visible).sort((a, b) => a.orden - b.orden);
const categoriasVisibles = () => visibles(CATEGORIAS);

// Configuración comercial (teléfono, tarifas, banco, RUC...) de configuracion/tienda. Se aplica sobre SITIO y TARIFAS
// y se guarda en el navegador para la próxima visita. Sin documento o sin conexión quedan los valores de sitio.js.
let enConfig = null;
export function cargarConfiguracion() {
  if (!conFirebase) return Promise.resolve(aplicarConfiguracion(configInicial()));
  enConfig ??= Promise.all([import('./firebase.js'), import('./configuracion.js')])
    .then(([{ db }, { leerConfiguracion }]) => leerConfiguracion(db))
    .then((datos) => { const c = aplicarConfiguracion(datos ?? configInicial()); guardarLocal(c); return c; })
    .catch((e) => { enConfig = null; throw e; });
  return enConfig;
}

// Lo que se puede mostrar al instante. Las categorías son locales; los productos de Firebase llegan después
// (productos: null) y mientras tanto la interfaz muestra esqueletos.
export function datosIniciales() {
  return { productos: conFirebase ? null : publicados(SITIO.vistaPrevia), categorias: categoriasVisibles() };
}

export async function listarProductos() {
  return conFirebase ? publicadosNube() : publicados(SITIO.vistaPrevia);
}

// Las del panel (colección categorias); mientras el dueño no las haya publicado, las del proyecto.
export async function listarCategorias() {
  if (!conFirebase) return categoriasVisibles();
  try {
    const [{ db }, { leerCategorias }] = await Promise.all([import('./firebase.js'), import('./configuracion.js')]);
    const lista = await leerCategorias(db);
    return lista.length ? visibles(lista) : categoriasVisibles();
  } catch {
    return categoriasVisibles(); // sin conexión o reglas sin publicar: la tienda sigue con las del proyecto
  }
}

export async function obtenerProducto(slug) {
  return (await listarProductos()).find((p) => p.slug === slug) ?? null;
}

export async function listarPedidosEjemplo() {
  return SITIO.vistaPrevia ? PEDIDOS_EJEMPLO : [];
}

let consecutivo = 1000;

// Con Firebase todo pedido queda en la colección "pedidos" con un número que no se repite (services/pedidos.js).
// Con sesión lleva el uid del cliente y aparece en Mis pedidos.
// Los totales vienen del navegador: las reglas solo revisan que cuadren y la tienda los confirma por WhatsApp.
// Antes de guardar: configuración al día, totales recalculados aquí (no los que mostró la pantalla) y cada línea
// revisada contra el producto leído del servidor. firestore.rules vuelve a exigir todo eso al guardar.
// Lanza un Error con codigo 'cambio' si algún precio o stock cambió, para que el checkout lo explique.
export async function crearPedido(entrada) {
  await cargarConfiguracion().catch(() => {});
  const totales = calcularTotales(entrada.items.map((i) => ({ precio: i.precioCentavos, cantidad: i.cantidad })), entrada.entrega, entrada.pago, TARIFAS);
  const datos = armarPedido({ ...entrada, totales });
  if (!conFirebase) {
    revisarLineas(datos.items, PRODUCTOS);
    consecutivo = siguienteNumero(consecutivo);
    return { ...datos, id: idPedido(consecutivo), numero: consecutivo, creadoEn: new Date().toISOString(), local: true };
  }
  const [{ db }, { guardarPedido, productosActuales }] = await Promise.all([import('./firebase.js'), import('./pedidos.js')]);
  revisarLineas(datos.items, await productosActuales(db, datos.items.map((i) => i.productoId)));
  return guardarPedido(db, datos);
}

function revisarLineas(items, productos) {
  const malas = lineasInvalidas(items, productos);
  if (malas.length) throw Object.assign(new Error(`Cambió el precio o ya no quedan unidades de: ${malas.join(', ')}.`), { codigo: 'cambio', productos: malas });
}

// Con Firebase se guarda en "citas" (las reglas validan los campos y solo el administrador las lee).
// Sin Firebase queda en la sesión.
export async function crearCita(f) {
  const datos = datosCita(f);
  if (!conFirebase) return { ...datos, id: `CT-${Date.now().toString(36).toUpperCase()}`, creadoEn: new Date().toISOString(), local: true };
  const [{ db }, { guardarCita }] = await Promise.all([import('./firebase.js'), import('./citas.js')]);
  return guardarCita(db, datos);
}
