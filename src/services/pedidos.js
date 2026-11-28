// Pedidos en Firestore. Recibe la base de datos como parámetro para que tests/reglas/ la pruebe contra el emulador.
import { Timestamp, arrayUnion, collection, doc, documentId, getDocsFromServer, limit, orderBy, query, runTransaction, serverTimestamp, where } from 'firebase/firestore';
import { cambioStock, idPedido, moverStock, siguienteNumero } from '../lib/pedidos.js';

// Una transacción sube el contador (contadores/pedidos) y crea pedidos/KT-<número>: el número nunca se repite
// aunque dos clientes compren a la vez. firestore.rules exige los dos pasos juntos.
// Si otro cliente tomó el mismo número, Firestore responde permission-denied (las reglas ven el contador ya subido)
// en vez de reintentar solo; por eso se reintenta aquí con el número siguiente.
// Espera creciente y al azar entre intentos: si muchos compran a la vez, no chocan otra vez al mismo tiempo.
// Medido en tests/carga/pedidos-concurrentes.mjs.
export async function guardarPedido(db, datos, intentos = 14) {
  const contador = doc(db, 'contadores', 'pedidos');
  for (let i = 1; ; i += 1) {
    try {
      return await runTransaction(db, async (tx) => {
        const actual = await tx.get(contador);
        const numero = siguienteNumero(actual.exists() ? actual.data().ultimo : null);
        const id = idPedido(numero);
        tx.set(doc(db, 'pedidos', id), { ...datos, numero, creadoEn: serverTimestamp(), aceptadoEn: serverTimestamp() });
        tx.set(contador, { ultimo: numero });
        return { ...datos, id, numero, creadoEn: new Date().toISOString() };
      });
    } catch (e) {
      if (e.code !== 'permission-denied' || i >= intentos) throw e;
      await new Promise((listo) => setTimeout(listo, Math.random() * Math.min(2000, 100 * 2 ** i)));
    }
  }
}

// Solo el administrador: las reglas rechazan la lectura a cualquier otro.
export async function listarPedidos(db, maximo = 200) {
  const snap = await getDocsFromServer(query(collection(db, 'pedidos'), orderBy('numero', 'desc'), limit(maximo)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Productos publicados del carrito, leídos del servidor (no de la caché) para revisar precio y stock antes de pedir.
export async function productosActuales(db, ids) {
  const unicos = [...new Set(ids)].slice(0, 10);
  if (!unicos.length) return [];
  const snap = await getDocsFromServer(query(collection(db, 'productos'), where('estado', '==', 'publicado'), where(documentId(), 'in', unicos)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// El administrador cambia el estado del pedido y/o del pago. Todo en una transacción: si el pedido pasa a confirmado
// se descuentan las unidades del producto y del color (y vuelven si se cancela); si no alcanzan, no cambia nada.
// Cada cambio queda en el historial con quién y cuándo. El cliente ve estado, pago y nota en Mis pedidos.
export function cambiarPedido(db, pedido, { estado, pagoEstado, seguimiento = '' }, uid) {
  const ref = doc(db, 'pedidos', pedido.id);
  const signo = cambioStock(pedido.estado, estado);
  return runTransaction(db, async (tx) => {
    const ids = signo ? [...new Set((pedido.items ?? []).map((i) => i.productoId))] : [];
    const refs = ids.map((id) => doc(db, 'productos', id));
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));
    snaps.forEach((snap, n) => {
      if (!snap.exists()) return;   // producto borrado: no hay stock que mover
      tx.update(refs[n], moverStock({ id: snap.id, ...snap.data() }, pedido.items, signo));
    });
    tx.update(ref, {
      estado, pagoEstado, seguimiento: seguimiento.trim(), actualizadoEn: serverTimestamp(),
      historial: arrayUnion({ estado, pagoEstado, en: Timestamp.now(), por: uid }),
    });
    return { movioStock: signo };
  });
}
