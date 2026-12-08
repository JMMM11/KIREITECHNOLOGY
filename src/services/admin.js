// Solo lo usa el panel /admin: sesión, productos, pedidos, citas y subida de fotos.
import { collection, deleteDoc, doc, getDocsFromServer, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { db } from './firebase.js';
import { auth } from './auth.js';
import { PRODUCTOS } from '../data/productos.js';
import { cambiarPedido, listarPedidos } from './pedidos.js';
import { cambiarEstadoCita, listarCitas } from './citas.js';
import { borrarComentario, cambiarEstadoComentario, listarComentarios } from './comentarios.js';
import {
  borrarCategoria, guardarCategoria, guardarConfiguracion, guardarCosto, leerCategorias, leerConfiguracion, leerCostos, sembrarCategorias,
} from './configuracion.js';

export const vigilarSesion = (fn) => onAuthStateChanged(auth, fn);
export const entrar = (correo, clave) => signInWithEmailAndPassword(auth, correo, clave);
export const salir = () => signOut(auth);

// Incluye borradores: las reglas solo se los dejan leer al administrador.
export async function todosLosProductos() {
  const snap = await getDocsFromServer(collection(db, 'productos'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

// Firestore rechaza campos undefined; el viaje por JSON los quita.
const limpio = (datos) => JSON.parse(JSON.stringify(datos));
export const guardarProducto = ({ id, ...datos }) => setDoc(doc(db, 'productos', id), limpio(datos));
export const borrarProducto = (id) => deleteDoc(doc(db, 'productos', id));

// Deja la base de datos igual que data/productos.js: escribe esos productos y borra los que no están ahí.
// existentes: ids que hay hoy en Firestore (el panel ya los tiene cargados).
export async function importarLocales(existentes = []) {
  const lote = writeBatch(db);
  for (const { id, ...datos } of PRODUCTOS) lote.set(doc(db, 'productos', id), limpio(datos));
  for (const id of sobrantes(existentes)) lote.delete(doc(db, 'productos', id));
  await lote.commit();
}
export const sobrantes = (existentes) => existentes.filter((id) => !PRODUCTOS.some((p) => p.id === id));

// Subida sin firma: el preset público de Cloudinary limita formato, tamaño y carpeta. La clave secreta nunca va aquí.
export async function subirFoto(archivo) {
  const nube = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (!nube || !preset) throw new Error('Falta configurar Cloudinary en .env.local.');
  // El preset de Cloudinary no deja fijar formatos ni tamaño; el plan gratis rechaza imágenes de más de 10 MB.
  if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) throw new Error('Solo fotos JPG, PNG o WebP.');
  if (archivo.size > 10 * 1024 * 1024) throw new Error(`La foto pesa ${(archivo.size / 1048576).toFixed(1)} MB; el máximo es 10 MB.`);
  const datos = new FormData();
  datos.append('file', archivo);
  datos.append('upload_preset', preset);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${nube}/image/upload`, { method: 'POST', body: datos });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message ?? 'No se pudo subir la foto.');
  // f_auto,q_auto:best: formato liviano según el navegador sin bajar la calidad; c_limit,w_2400: nunca más ancha que 2400px (se guarda la original).
  return { src: j.secure_url.replace('/upload/', '/upload/f_auto,q_auto:best,c_limit,w_2400/'), ancho: j.width, alto: j.height };
}

export const pedidos = () => listarPedidos(db);
// Estado del pedido y del pago, con su historial y el stock por color, en una transacción (services/pedidos.js).
export const cambiar = (pedido, cambios) => cambiarPedido(db, pedido, cambios, auth.currentUser?.uid ?? '');
export const citas = () => listarCitas(db);
export const estadoCita = (id, estado) => cambiarEstadoCita(db, id, estado);

// Solo datos de contacto y fecha: la dirección queda en la cuenta y el admin no la necesita para atender.
export async function clientes() {
  const snap = await getDocsFromServer(collection(db, 'usuarios'));
  return snap.docs.map((d) => ({ uid: d.id, nombre: d.data().nombre, correo: d.data().correo, telefono: d.data().telefono, creadoEn: d.data().creadoEn }))
    .sort((a, b) => (b.creadoEn?.seconds ?? 0) - (a.creadoEn?.seconds ?? 0));
}

// Acceso al panel. Las reglas solo dejan escribir aquí al dueño de la tienda.
export async function admins() {
  const snap = await getDocsFromServer(collection(db, 'admins'));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}
export const darAcceso = ({ uid, nombre, correo }) => setDoc(doc(db, 'admins', uid), { nombre: nombre ?? '', correo: correo ?? '', agregadoEn: serverTimestamp() });
export const quitarAcceso = (uid) => deleteDoc(doc(db, 'admins', uid));

export { esAdmin } from './cuenta.js';

// Configuración, categorías y costos (services/configuracion.js; las reglas solo dejan escribir al administrador).
export const configuracion = () => leerConfiguracion(db);
export const guardarConfig = (datos) => guardarConfiguracion(db, datos);
export const categorias = () => leerCategorias(db);
export const guardarCat = (cat) => guardarCategoria(db, cat);
export const borrarCat = (id) => borrarCategoria(db, id);
export const sembrarCats = (locales, existentes) => sembrarCategorias(db, locales, existentes);
export const costos = () => leerCostos(db);
export const guardarCostoProducto = (id, centavos) => guardarCosto(db, id, centavos);
export const comentarios = () => listarComentarios(db);
export const estadoComentario = (id, estado) => cambiarEstadoComentario(db, id, estado);
export const eliminarComentario = (id) => borrarComentario(db, id);
