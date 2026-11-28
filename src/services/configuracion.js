// Configuración, categorías y costos en Firestore. Recibe la base de datos como parámetro para que
// tests/reglas/ la pruebe contra el emulador.
import { collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { normalizarConfiguracion } from '../lib/configuracion.js';
import { normalizarCategoria } from '../lib/categorias.js';

export const REF_CONFIG = ['configuracion', 'tienda'];

// Público: la tienda muestra teléfono, banco (para transferencias), RUC y tarifas. Nada aquí es secreto.
export async function leerConfiguracion(db) {
  const snap = await getDocFromServer(doc(db, ...REF_CONFIG));
  if (!snap.exists()) return null;
  const { actualizadoEn, ...datos } = snap.data();
  return datos;
}

// Solo el administrador (firestore.rules > configValida).
export const guardarConfiguracion = (db, datos) =>
  setDoc(doc(db, ...REF_CONFIG), { ...normalizarConfiguracion(datos), actualizadoEn: serverTimestamp() });

export async function leerCategorias(db) {
  const snap = await getDocsFromServer(collection(db, 'categorias'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export const guardarCategoria = (db, { id, ...datos }) => setDoc(doc(db, 'categorias', id), normalizarCategoria(datos));
export const borrarCategoria = (db, id) => deleteDoc(doc(db, 'categorias', id));
// Copia las categorías del proyecto que todavía no están en Firestore (no pisa las que el dueño ya editó).
export async function sembrarCategorias(db, locales, existentes) {
  const lote = writeBatch(db);
  for (const { id, ...datos } of locales.filter((c) => !existentes.includes(c.id))) lote.set(doc(db, 'categorias', id), normalizarCategoria(datos));
  await lote.commit();
}

// Costos: solo los lee y escribe el administrador. Nunca se mezclan con los productos que ve el cliente.
export async function leerCostos(db) {
  const snap = await getDocsFromServer(collection(db, 'costos'));
  return Object.fromEntries(snap.docs.map((d) => [d.id, d.data().costoCentavos]));
}
export const guardarCosto = (db, productoId, costoCentavos) => (costoCentavos == null
  ? deleteDoc(doc(db, 'costos', productoId))
  : setDoc(doc(db, 'costos', productoId), { costoCentavos, actualizadoEn: serverTimestamp() }));
