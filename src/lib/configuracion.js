// Configuración comercial de la tienda: vive en Firestore (configuracion/tienda) y el dueño la edita en /admin.
// sitio.js solo trae los valores iniciales (los de hoy) para la primera carga y para trabajar sin Firebase.
// La forma debe coincidir con configValida en firestore.rules (probada en tests/configuracion.test.js).
import { SITIO, TARIFAS } from '../data/sitio.js';

export const LIMITES_CONFIG = {
  telefono: 20, whatsapp: 15, yappy: 40, correo: 120, direccion: 200, lema: 60, responsable: 120, ruc: 30, dv: 4,
  banco: 60, titular: 120, tipo: 30, numero: 40,
};
export const CAMPOS_TEXTO = ['telefono', 'whatsapp', 'yappy', 'correo', 'direccion', 'lema', 'responsable', 'ruc', 'dv'];
export const CAMPOS_BANCO = ['banco', 'titular', 'tipo', 'numero'];
export const CAMPOS_TARIFA = ['envioDomicilio', 'envioPuntoEncuentro', 'contraEntregaMinimo', 'contraEntregaCargo'];
const CLAVE = 'kirei-config';

// Lo que hoy tiene la tienda, en la forma del documento de Firestore.
export function configInicial() {
  return {
    telefono: SITIO.telefono, whatsapp: SITIO.whatsapp, yappy: SITIO.yappy, correo: SITIO.correo,
    direccion: SITIO.direccion, lema: SITIO.lema, responsable: SITIO.responsable, ruc: SITIO.ruc, dv: SITIO.dv,
    banco: { ...SITIO.banco },
    tarifas: { ...TARIFAS },
  };
}

const textoLimpio = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const tarifa = (v) => (Number.isInteger(v) && v >= 0 && v <= 100000 ? v : null);

// Deja datos de cualquier origen (Firestore, localStorage, el formulario) en la forma exacta que aceptan las reglas.
export function normalizarConfiguracion(datos = {}) {
  const base = configInicial();
  const c = {};
  for (const k of CAMPOS_TEXTO) c[k] = k in datos ? textoLimpio(datos[k], LIMITES_CONFIG[k]) : base[k];
  c.whatsapp = c.whatsapp.replace(/\D/g, '');
  c.banco = {};
  for (const k of CAMPOS_BANCO) c.banco[k] = textoLimpio(datos.banco?.[k] ?? base.banco[k], LIMITES_CONFIG[k]);
  c.tarifas = {};
  for (const k of CAMPOS_TARIFA) c.tarifas[k] = datos.tarifas && k in datos.tarifas ? tarifa(datos.tarifas[k]) : base.tarifas[k];
  // Sin estas dos el checkout no puede calcular: nunca quedan vacías.
  c.tarifas.contraEntregaMinimo ??= base.tarifas.contraEntregaMinimo;
  c.tarifas.contraEntregaCargo ??= base.tarifas.contraEntregaCargo;
  c.tarifas.envioDomicilio ??= base.tarifas.envioDomicilio;
  return c;
}

// Pone la configuración en SITIO y TARIFAS: los componentes los leen al dibujarse.
export function aplicarConfiguracion(datos) {
  const c = normalizarConfiguracion(datos);
  Object.assign(SITIO, {
    telefono: c.telefono, whatsapp: c.whatsapp, yappy: c.yappy, correo: c.correo, direccion: c.direccion,
    lema: c.lema, responsable: c.responsable, ruc: c.ruc, dv: c.dv, banco: c.banco,
    ubicacion: `Tienda en línea desde ${c.direccion || 'Panamá'}`,
  });
  Object.assign(TARIFAS, c.tarifas);
  return c;
}

// Última configuración vista: se aplica antes de dibujar la tienda, así la segunda visita ya sale con los datos al día.
export function leerGuardada() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) ?? null; } catch { return null; }
}
export function guardarLocal(c) {
  try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch { /* modo privado */ }
}

export const bancoCompleto = (b) => Boolean(b?.banco && b?.titular && b?.tipo && b?.numero);
