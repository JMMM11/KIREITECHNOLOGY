// Lógica pura de pedidos (probada en tests/pedidos.test.js). Lo que valida aquí lo vuelve a exigir firestore.rules.

import { SITIO } from '../data/sitio.js';

// Orden del flujo; "cancelado" se puede elegir en cualquier momento desde el panel.
export const ESTADOS_PEDIDO = ['recibido', 'confirmado', 'enviado', 'entregado', 'cancelado'];
export const ENTREGAS_PEDIDO = ['retiro', 'punto_encuentro', 'domicilio'];
// 'linea' es Yappy (el id se mantiene para los pedidos ya guardados). 'tarjeta': Botón de Pago de Banco General
// (solo el servidor de pagos, carpeta pagos/, lo marca como pagado). 'paypal': la tienda envía la solicitud de pago por WhatsApp.
export const PAGOS_PEDIDO = ['linea', 'transferencia', 'contra_entrega', 'tarjeta', 'paypal'];
export const NOMBRE_PAGO = { linea: 'Yappy', transferencia: 'Transferencia bancaria', contra_entrega: 'Contra entrega', tarjeta: 'Tarjeta de crédito o débito', paypal: 'PayPal' };
// Estado del pago, aparte del estado del pedido. Nace "pendiente": ninguna transferencia se da por pagada sola.
export const ESTADOS_PAGO = ['pendiente', 'pagado', 'rechazado'];
// Las reglas revisan cada línea contra su producto (precio, color y stock) y no pueden pasar de 1000 expresiones:
// por eso un pedido lleva hasta 3 productos distintos (con hasta 10 unidades de cada uno). Medido en el emulador.
export const MAX_ITEMS = 3;
export const MAX_CANTIDAD = 10;

// El contador vive en Firestore (contadores/pedidos.ultimo). Sin documento, el primero es KT-1001.
export const siguienteNumero = (ultimo) => (Number.isInteger(ultimo) ? ultimo : 1000) + 1;
export const idPedido = (numero) => `KT-${numero}`;

const texto = (v, max) => String(v ?? '').trim().slice(0, max);

// Deja el pedido con la forma exacta que aceptan las reglas: sin undefined, textos recortados, totales coherentes.
// uid: el del cliente con sesión (aparece en Mis pedidos) o null si compra sin cuenta.
export function armarPedido({ uid, cliente, entrega, pago, items, totales, nota, factura }) {
  if (!items?.length) throw new Error('El pedido no tiene productos.');
  if (items.length > MAX_ITEMS) throw new Error(`Máximo ${MAX_ITEMS} productos distintos por pedido.`);
  if (!ENTREGAS_PEDIDO.includes(entrega)) throw new Error(`Entrega desconocida: ${entrega}`);
  if (!PAGOS_PEDIDO.includes(pago)) throw new Error(`Pago desconocido: ${pago}`);
  const subtotalCentavos = totales.subtotal;
  const envioCentavos = totales.envio ?? null;
  const cargoContraEntregaCentavos = totales.cargoContraEntrega ?? 0;
  return {
    uid: uid ?? null,
    estado: 'recibido',
    cliente: {
      nombre: texto(cliente.nombre, 80),
      telefono: texto(cliente.telefono, 20),
      correo: texto(cliente.correo, 120),
      direccion: entrega === 'domicilio' ? texto(cliente.direccion, 300) : '',
    },
    entrega,
    pago,
    nota: texto(nota, 500),
    items: items.map((i) => ({
      productoId: String(i.productoId),
      variante: texto(i.variante, 60),
      // Posición del color en el producto (-1 = sin colores): las reglas la usan para revisar precio y stock.
      vi: Number.isInteger(i.vi) ? i.vi : -1,
      nombre: texto(i.nombre, 120),
      varianteNombre: texto(i.varianteNombre, 60),
      precioCentavos: i.precioCentavos,
      cantidad: i.cantidad,
      foto: i.foto ?? null,
    })),
    subtotalCentavos,
    envioCentavos,
    cargoContraEntregaCentavos,
    totalCentavos: subtotalCentavos + (envioCentavos ?? 0) + cargoContraEntregaCentavos,
    pagoEstado: 'pendiente',
    // Versiones de la política de privacidad y de los términos aceptados (la hora queda en aceptadoEn).
    consentimiento: SITIO.versionPrivacidad,
    terminos: SITIO.versionTerminos,
    // Datos para que la tienda emita la factura aparte; null = no la pidió.
    factura: factura ? { nombre: texto(factura.nombre, 120), documento: texto(factura.documento, 30) } : null,
  };
}

// Pedidos guardados antes del contador traían el número en el campo "numero" como texto (KT-XXXXXX).
export const etiquetaPedido = (p) => (typeof p.numero === 'string' ? p.numero : p.id);

// Estados en los que las unidades del pedido ya salieron del stock.
const DESCUENTAN = ['confirmado', 'enviado', 'entregado'];
// -1 descuenta, 1 devuelve, 0 no toca el stock.
export const cambioStock = (antes, despues) => Number(DESCUENTAN.includes(antes)) - Number(DESCUENTAN.includes(despues));

// El navegador arma el pedido y las reglas no pueden revisar el precio de cada línea: el admin ve el aviso.
export function lineasConPrecioDistinto(pedido, productos, precioDe) {
  return (pedido.items ?? []).filter((i) => {
    const p = productos.find((x) => x.id === i.productoId);
    if (!p) return true;
    const v = (p.variantes ?? []).find((x) => x.id === i.variante);
    return precioDe(p, v) !== i.precioCentavos;
  });
}

// Revisa las líneas del carrito contra los productos actuales, igual que firestore.rules > lineaValida.
// Devuelve los nombres con problema (precio cambiado, sin stock suficiente, ya no se vende); vacío = todo bien.
export function lineasInvalidas(items, productos) {
  return items.filter((i) => {
    const p = productos.find((x) => x.id === i.productoId);
    if (!p || p.estado !== 'publicado') return true;
    if (!Number.isInteger(i.cantidad) || i.cantidad < 1 || i.cantidad > MAX_CANTIDAD) return true;
    if (p.stock != null && p.stock < i.cantidad) return true;
    const vs = p.variantes ?? [];
    if (i.vi === -1 || i.vi == null) return vs.length > 0 || i.precioCentavos !== p.precioCentavos || !Number.isInteger(p.precioCentavos);
    const v = vs[i.vi];
    if (!v || v.id !== i.variante) return true;
    const precio = v.precioCentavos ?? p.precioCentavos;
    return !Number.isInteger(precio) || i.precioCentavos !== precio || (v.stock != null && v.stock < i.cantidad);
  }).map((i) => i.nombre);
}

// Unidades que mueve un pedido en un producto: signo -1 descuenta (al confirmar), 1 devuelve (al cancelar).
// Ajusta el stock del producto y el del color elegido. Solo toca lo que está contado (no null).
// Lanza un error con los nombres si al descontar no alcanzan las unidades.
export function moverStock(producto, items, signo) {
  const propias = items.filter((i) => i.productoId === producto.id);
  const total = propias.reduce((n, i) => n + i.cantidad, 0);
  const faltan = [];
  let stock = producto.stock ?? null;
  if (stock != null) {
    stock += signo * total;
    if (stock < 0) faltan.push(producto.nombre ?? producto.id);
  }
  const variantes = producto.variantes?.map((v) => {
    if (v.stock == null) return v;
    const n = propias.filter((i) => i.variante === v.id).reduce((m, i) => m + i.cantidad, 0);
    const nuevo = v.stock + signo * n;
    if (nuevo < 0) faltan.push(`${producto.nombre ?? producto.id} (${v.nombre})`);
    return n ? { ...v, stock: nuevo } : v;
  });
  if (signo < 0 && faltan.length) throw new Error(`No hay unidades suficientes de: ${faltan.join(', ')}.`);
  return { stock: stock == null ? null : Math.max(0, stock), ...(variantes && { variantes: variantes.map((v) => (v.stock == null ? v : { ...v, stock: Math.max(0, v.stock) })) }) };
}
