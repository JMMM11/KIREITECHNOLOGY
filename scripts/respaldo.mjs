// Respaldo manual de Firestore, sin activar facturación (la exportación oficial a Cloud Storage la exige).
//   npm run respaldo
// Entra con una cuenta de administrador (las reglas solo le dejan leer todo a ella), lee cada colección y guarda
// respaldos/AAAA-MM-DD/<colección>.json. La carpeta respaldos/ no se sube a GitHub: contiene datos de clientes.
// Guárdala en un lugar privado (por ejemplo, tu Google Drive personal) y borra los respaldos viejos.
// Correo y contraseña: se preguntan al correrlo, o vienen de KIREI_CORREO y KIREI_CLAVE (nunca en un archivo).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, getDocs, getFirestore, terminate } from 'firebase/firestore';

export const COLECCIONES = ['configuracion', 'categorias', 'productos', 'costos', 'pedidos', 'contadores', 'citas', 'usuarios', 'admins', 'comentarios'];

// .env.local -> { VITE_FIREBASE_...: valor }
function leerEnv() {
  try {
    return Object.fromEntries(readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)
      .filter((l) => /^\s*VITE_[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  } catch { return {}; }
}

// Fechas de Firestore a texto ISO, para que el JSON se pueda leer y volver a cargar.
export function aJson(valor) {
  if (valor?.toDate) return { __fecha: valor.toDate().toISOString() };
  if (Array.isArray(valor)) return valor.map(aJson);
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, aJson(v)]));
  return valor;
}

async function principal() {
  const env = { ...leerEnv(), ...process.env };
  if (!env.VITE_FIREBASE_PROJECT_ID) throw new Error('Falta .env.local con la configuración de Firebase (ver .env.example).');
  const app = initializeApp({ apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID });
  let correo = env.KIREI_CORREO, clave = env.KIREI_CLAVE;
  if (!correo || !clave) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    correo ||= await rl.question('Correo de administrador: ');
    clave ||= await rl.question('Contraseña (se ve al escribir; ciérralo después): ');
    rl.close();
  }
  const auth = getAuth(app);
  await signInWithEmailAndPassword(auth, correo.trim(), clave);
  const db = getFirestore(app);
  const carpeta = new URL(`../respaldos/${new Date().toISOString().slice(0, 10)}/`, import.meta.url);
  mkdirSync(carpeta, { recursive: true });
  for (const nombre of COLECCIONES) {
    try {
      const snap = await getDocs(collection(db, nombre));
      const datos = Object.fromEntries(snap.docs.map((d) => [d.id, aJson(d.data())]));
      writeFileSync(new URL(`${nombre}.json`, carpeta), JSON.stringify(datos, null, 2));
      console.log(`${nombre}: ${snap.size} documentos`);
    } catch (e) {
      console.log(`${nombre}: no se pudo leer (${e.code ?? e.message}). ¿La cuenta es administradora y las reglas están publicadas?`);
    }
  }
  await signOut(auth);
  await terminate(db);
  console.log(`Listo: ${carpeta.pathname.replace(/^\/(\w:)/, '$1')}`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  principal().then(() => process.exit(0)).catch((e) => { console.error(e.code === 'auth/invalid-credential' ? 'Correo o contraseña incorrectos.' : e.message); process.exit(1); });
}
