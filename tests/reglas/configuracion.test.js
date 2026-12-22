// Prueba las reglas de configuracion, categorias y costos contra el emulador. Correr con: npm run test:reglas.
import { after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, serverTimestamp, setDoc, terminate } from 'firebase/firestore';
import { borrarCategoria, guardarCategoria, guardarConfiguracion, guardarCosto, leerConfiguracion, leerCostos } from '../../src/services/configuracion.js';
import { configInicial } from '../../src/lib/configuracion.js';

const PROYECTO = 'demo-kirei';
const [HOST, PUERTO] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':');
const ADMIN = 'SiAnST1DF5RATL2pq75ehocMwD73';

const apps = [];
function base(uid) {
  const app = initializeApp({ projectId: PROYECTO }, `config-${apps.length}`);
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, HOST, Number(PUERTO), uid ? { mockUserToken: { user_id: uid, sub: uid } } : undefined);
  return db;
}
const rechaza = (promesa) => assert.rejects(promesa, (e) => e.code === 'permission-denied');

let visitante, cliente, admin;
beforeEach(async () => {
  await fetch(`http://${HOST}:${PUERTO}/emulator/v1/projects/${PROYECTO}/databases/(default)/documents`, { method: 'DELETE' });
  visitante = base(null);
  cliente = base('cliente-con-cuenta');
  admin = base(ADMIN);
});
after(async () => {
  await Promise.all(apps.map(async (a) => { await terminate(getFirestore(a)); await deleteApp(a); }));
});

test('el administrador guarda la configuración y cualquiera la lee', async () => {
  await guardarConfiguracion(admin, { ...configInicial(), ruc: '8-123-456', dv: '12', banco: { banco: 'Banco X', titular: 'Kirei', tipo: 'Ahorros', numero: '0400' } });
  const leida = await leerConfiguracion(visitante);
  assert.equal(leida.ruc, '8-123-456');
  assert.equal(leida.banco.numero, '0400');
  assert.equal(leida.tarifas.envioDomicilio, 500);
});

test('el administrador cambia la franja de Inicio y los textos legales', async () => {
  const c = configInicial();
  await guardarConfiguracion(admin, { ...c, franja: { ...c.franja, garantiaValor: 30, garantiaUnidad: 'días' }, legal: { ...c.legal, privacidad: '## Hola\nTexto nuevo', versionPrivacidad: '2026-12-22' } });
  const leida = await leerConfiguracion(visitante);
  assert.equal(leida.franja.garantiaValor, 30);
  assert.equal(leida.legal.privacidad, '## Hola\nTexto nuevo');
  await rechaza(setDoc(doc(admin, 'configuracion', 'tienda'), { ...c, franja: { ...c.franja, garantiaValor: -1 }, actualizadoEn: serverTimestamp() }));
  await rechaza(setDoc(doc(admin, 'configuracion', 'tienda'), { ...c, legal: { ...c.legal, privacidad: 'x'.repeat(40001) }, actualizadoEn: serverTimestamp() }));
  await rechaza(setDoc(doc(admin, 'configuracion', 'tienda'), { ...c, legal: { ...c.legal, extra: 'x' }, actualizadoEn: serverTimestamp() }));
});

test('nadie más que el administrador cambia la configuración, ni con campos de más', async () => {
  await rechaza(guardarConfiguracion(cliente, configInicial()));
  await rechaza(guardarConfiguracion(visitante, configInicial()));
  await rechaza(setDoc(doc(admin, 'configuracion', 'tienda'), { ...configInicial(), esAdmin: true, actualizadoEn: serverTimestamp() }));
  await rechaza(setDoc(doc(admin, 'configuracion', 'tienda'), { ...configInicial(), tarifas: { ...configInicial().tarifas, envioDomicilio: -5 }, actualizadoEn: serverTimestamp() }));
  await rechaza(setDoc(doc(admin, 'configuracion', 'otra'), { ...configInicial(), actualizadoEn: serverTimestamp() }));
  await guardarConfiguracion(admin, configInicial());
  await rechaza(deleteDoc(doc(admin, 'configuracion', 'tienda')));
});

test('categorías: públicas para leer, solo el administrador las cambia', async () => {
  const cat = { id: 'gaming', seccion: 'tecnologia', nombre: 'Gaming', frase: 'Controles', orden: 5, visible: true };
  await rechaza(guardarCategoria(cliente, cat));
  await guardarCategoria(admin, cat);
  assert.equal((await getDoc(doc(visitante, 'categorias', 'gaming'))).data().nombre, 'Gaming');
  await rechaza(setDoc(doc(admin, 'categorias', 'mala'), { seccion: 'otra', nombre: 'X', frase: '', orden: 1, visible: true }));
  await rechaza(setDoc(doc(admin, 'categorias', 'Con Espacios'), { seccion: 'tecnologia', nombre: 'X', frase: '', orden: 1, visible: true }));
  await rechaza(borrarCategoria(cliente, 'gaming'));
  await borrarCategoria(admin, 'gaming');
  await guardarCategoria(admin, { ...cat, id: 'aroma', seccion: 'aroma', nombre: 'Aroma' });
  await rechaza(borrarCategoria(admin, 'aroma'));
});

test('costos: solo el administrador los ve; el cliente nunca', async () => {
  await guardarCosto(admin, 'lenovo-gm2-pro', 1832);
  assert.deepEqual(await leerCostos(admin), { 'lenovo-gm2-pro': 1832 });
  await rechaza(leerCostos(visitante));
  await rechaza(leerCostos(cliente));
  await rechaza(getDoc(doc(cliente, 'costos', 'lenovo-gm2-pro')));
  await rechaza(guardarCosto(cliente, 'lenovo-gm2-pro', 1));
  await rechaza(setDoc(doc(admin, 'costos', 'x'), { costoCentavos: -1, actualizadoEn: serverTimestamp() }));
  await guardarCosto(admin, 'lenovo-gm2-pro', null);
  assert.deepEqual(await leerCostos(admin), {});
});
