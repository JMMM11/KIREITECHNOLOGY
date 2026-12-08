import { useEffect, useState } from 'react';
import Campo from '../ui/Campo.jsx';
import Cargando from '../ui/Cargando.jsx';
import { aCentavos } from './editor.js';
import { aplicarConfiguracion, configInicial, guardarLocal, LIMITES_CONFIG, normalizarConfiguracion } from '../../lib/configuracion.js';
import { configuracion, guardarConfig } from '../../services/admin.js';
import s from './Admin.module.css';

const aTexto = (c) => (c == null ? '' : (c / 100).toFixed(2));
const TARIFAS = [
  ['envioDomicilio', 'Envío a domicilio (US$)', 'Lo que se suma al elegir envío a domicilio.'],
  ['envioPuntoEncuentro', 'Punto de encuentro (US$)', 'Vacío = "por confirmar" (no se suma al total).'],
  ['contraEntregaMinimo', 'Mínimo para contra entrega (US$)', 'Subtotal desde el que se puede pagar al recibir.'],
  ['contraEntregaCargo', 'Cargo por contra entrega (US$)', 'Se suma cuando el cliente paga al recibir.'],
];
const OBLIGATORIAS = ['envioDomicilio', 'contraEntregaMinimo', 'contraEntregaCargo'];

// Datos comerciales de la tienda (Firestore configuracion/tienda). Lo que se guarda aquí lo ven los clientes
// en el pie de página, el checkout y la ayuda. Vacío = [pendiente]: la tienda no lo muestra.
export default function ConfiguracionAdmin() {
  const [f, setF] = useState(null);
  const [err, setErr] = useState({});
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    configuracion()
      .then((datos) => {
        const c = normalizarConfiguracion(datos ?? configInicial());
        setF({ ...c, tarifasTexto: Object.fromEntries(TARIFAS.map(([k]) => [k, aTexto(c.tarifas[k])])) });
        if (!datos) setMsg('Todavía no hay configuración guardada: estos son los valores actuales de la tienda. Revísalos y guarda.');
      })
      .catch(() => setError('No se pudo leer la configuración. Revisa tu conexión y que las reglas nuevas estén publicadas.'));
  }, []);

  if (error) return <p className={s.vacio} role="alert">{error}</p>;
  if (!f) return <Cargando />;

  const cambiar = (campo) => (e) => { setF({ ...f, [campo]: e.target.value }); setMsg(''); };
  const cambiarBanco = (campo) => (e) => { setF({ ...f, banco: { ...f.banco, [campo]: e.target.value } }); setMsg(''); };
  const cambiarTarifa = (campo) => (e) => { setF({ ...f, tarifasTexto: { ...f.tarifasTexto, [campo]: e.target.value } }); setMsg(''); };

  async function guardar(e) {
    e.preventDefault();
    const tarifas = {};
    const fallos = {};
    for (const [k] of TARIFAS) {
      const v = aCentavos(f.tarifasTexto[k]);
      if (Number.isNaN(v)) fallos[k] = 'Escribe un monto, por ejemplo 5 o 5.50.';
      else if (v == null && OBLIGATORIAS.includes(k)) fallos[k] = 'Este monto es necesario para calcular el total.';
      else tarifas[k] = v;
    }
    if (f.whatsapp.replace(/\D/g, '').length < 8) fallos.whatsapp = 'Escribe el número con código de país, solo dígitos. Ej.: 50761560839.';
    if (f.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.trim())) fallos.correo = 'Revisa el correo.';
    setErr(fallos);
    if (Object.keys(fallos).length) { setMsg(''); return; }
    setMsg('Guardando...');
    try {
      const datos = normalizarConfiguracion({ ...f, tarifas });
      await guardarConfig(datos);
      guardarLocal(aplicarConfiguracion(datos));
      setMsg('Guardado. La tienda ya usa estos datos.');
    } catch { setMsg('No se pudo guardar. Revisa tu conexión y que las reglas estén publicadas.'); }
  }

  const campo = (k, etiqueta, ayuda, extra = {}) => (
    <Campo etiqueta={etiqueta} opcional={!['telefono', 'whatsapp'].includes(k)} ayuda={ayuda} maxLength={LIMITES_CONFIG[k]}
      value={f[k]} onChange={cambiar(k)} error={err[k]} {...extra} />
  );

  return (
    <form className={s.seccion} onSubmit={guardar} aria-labelledby="config-titulo" noValidate>
      <div className={s.cabecera}>
        <h1 id="config-titulo" className="titulo">Configuración</h1>
        <button className="btn btn-marca">Guardar configuración</button>
      </div>
      <p className="suave chico">Vacío = pendiente: la tienda no lo muestra. Nunca pongas datos que no sean reales.</p>

      <fieldset className={s.grupo}>
        <legend className={s.subtitulo}>Contacto</legend>
        <div className={s.rejilla}>
          {campo('telefono', 'Teléfono (como se muestra)', 'Ej.: +507 6156-0839')}
          {campo('whatsapp', 'WhatsApp (solo dígitos, con 507)', 'Aquí llegan los pedidos y las citas.', { inputMode: 'numeric' })}
          {campo('yappy', 'Usuario de Yappy', 'Ej.: @kireitechnology')}
          {campo('correo', 'Correo de la tienda', 'Se muestra en el pie de página y en las páginas legales.', { type: 'email' })}
          {campo('direccion', 'Dirección o zona comercial', 'Ej.: Panamá Oeste')}
          {campo('lema', 'Lema', 'Ej.: POWER UP YOUR BEST SELF')}
        </div>
      </fieldset>

      <fieldset className={s.grupo}>
        <legend className={s.subtitulo}>Datos legales</legend>
        <div className={s.rejilla}>
          {campo('responsable', 'Nombre del responsable', 'Persona natural o empresa que opera la tienda. Sale en Términos y Privacidad.')}
          {campo('ruc', 'RUC', 'Sale en el pie de página cuando está lleno.')}
          {campo('dv', 'DV', 'Dígito verificador del RUC.')}
        </div>
      </fieldset>

      <fieldset className={s.grupo}>
        <legend className={s.subtitulo}>Cuenta para transferencias</legend>
        <p className="suave chico">El cliente ve estos datos al elegir transferencia. Si falta alguno, le pedimos que los solicite por WhatsApp.</p>
        <div className={s.rejilla}>
          <Campo etiqueta="Banco" opcional maxLength={60} value={f.banco.banco} onChange={cambiarBanco('banco')} />
          <Campo etiqueta="Titular de la cuenta" opcional maxLength={120} value={f.banco.titular} onChange={cambiarBanco('titular')} />
          <Campo etiqueta="Tipo de cuenta" opcional maxLength={30} placeholder="Ahorros o corriente" value={f.banco.tipo} onChange={cambiarBanco('tipo')} />
          <Campo etiqueta="Número de cuenta" opcional maxLength={40} inputMode="numeric" value={f.banco.numero} onChange={cambiarBanco('numero')} />
        </div>
      </fieldset>

      <fieldset className={s.grupo}>
        <legend className={s.subtitulo}>Entregas y contra entrega</legend>
        <div className={s.rejilla}>
          {TARIFAS.map(([k, etiqueta, ayuda]) => (
            <Campo key={k} etiqueta={etiqueta} opcional={!OBLIGATORIAS.includes(k)} ayuda={ayuda} inputMode="decimal"
              value={f.tarifasTexto[k]} onChange={cambiarTarifa(k)} error={err[k]} />
          ))}
        </div>
      </fieldset>

      <div className={s.acciones}>
        <button className="btn btn-marca">Guardar configuración</button>
        {msg && <span className="chico" role="status">{msg}</span>}
      </div>
    </form>
  );
}
