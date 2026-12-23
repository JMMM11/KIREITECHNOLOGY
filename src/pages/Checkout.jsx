import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'wouter';
import { AnimatePresence, motion } from 'motion/react';
import CabeceraPagina from '../components/ui/CabeceraPagina.jsx';
import Campo from '../components/ui/Campo.jsx';
import Badge from '../components/ui/Badge.jsx';
import Icono from '../components/ui/Icono.jsx';
import ResumenPedido from '../components/tienda/ResumenPedido.jsx';
import { CarritoVacio } from '../components/tienda/Carrito.jsx';
import { ICONOS } from '../components/iconos.js';
import { calcularTotales } from '../lib/totales.js';
import { formatoPrecio } from '../lib/formatoPrecio.js';
import { errores, validarCorreo, validarNombre, validarRequerido, validarTelefono } from '../lib/validacion.js';
import { crearPedido } from '../services/tienda.js';
import { conTarjeta, irAPagar } from '../services/pagos.js';
import { useCarrito } from '../context/CarritoContext.jsx';
import { useCuenta } from '../context/CuentaContext.jsx';
import { useDatos } from '../context/DatosContext.jsx';
import { conFirebase } from '../services/tienda.js';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { MAX_ITEMS, NOMBRE_PAGO } from '../lib/pedidos.js';
import { bancoCompleto } from '../lib/configuracion.js';
import { SITIO, TARIFAS } from '../data/sitio.js';
import { PAYPAL } from '../data/textos.js';
import s from './Checkout.module.css';

const PASOS = ['Tus datos', 'Entrega', 'Pago'];
// Se arman al dibujar: las tarifas vienen de la configuración de la tienda.
const entregas = () => [
  { id: 'retiro', nombre: 'Retiro', detalle: 'Gratis. Coordinamos el lugar y la hora por WhatsApp.' },
  { id: 'punto_encuentro', nombre: 'Punto de encuentro', detalle: TARIFAS.envioPuntoEncuentro == null ? 'El costo se confirma según la ubicación. Lo coordinamos por WhatsApp.' : `Costo ${formatoPrecio(TARIFAS.envioPuntoEncuentro)}. Lo coordinamos por WhatsApp.` },
  { id: 'domicilio', nombre: 'Envío a domicilio', detalle: `${formatoPrecio(TARIFAS.envioDomicilio)} dentro de Panamá.` },
];

// Totales tal como quedaron guardados en el pedido (los recalcula crearPedido, no la pantalla).
const totalesDe = (p) => ({
  subtotal: p.subtotalCentavos, envio: p.envioCentavos, envioPorConfirmar: p.envioCentavos == null,
  cargoContraEntrega: p.cargoContraEntregaCentavos, total: p.totalCentavos,
});

function mensajeWhatsApp(pedido, f) {
  const t = totalesDe(pedido);
  const entrega = entregas().find((e) => e.id === pedido.entrega)?.nombre;
  return [
    `Hola Kirei, quiero hacer este pedido (${pedido.id}):`,
    ...pedido.items.map((l) => `- ${l.cantidad} x ${l.nombre}${l.varianteNombre ? ` (${l.varianteNombre})` : ''}: ${formatoPrecio(l.precioCentavos * l.cantidad)}`),
    '',
    `Subtotal: ${formatoPrecio(t.subtotal)}`,
    `Entrega: ${entrega}${t.envioPorConfirmar ? ' (costo por confirmar)' : ` (${formatoPrecio(t.envio)})`}`,
    `Pago: ${NOMBRE_PAGO[pedido.pago]}${pedido.pago === 'contra_entrega' ? ` (cargo ${formatoPrecio(t.cargoContraEntrega)})` : ''}`,
    pedido.pago !== 'contra_entrega' ? 'Te envío el comprobante de pago por aquí.' : null,
    `Total: ${formatoPrecio(t.total)}`,
    '',
    `Nombre: ${f.nombre.trim()}`,
    `Teléfono: ${f.telefono.trim()}`,
    f.correo.trim() ? `Correo: ${f.correo.trim()}` : null,
    pedido.entrega === 'domicilio' ? `Dirección: ${f.direccion.trim()}` : null,
    pedido.factura ? `Factura a nombre de: ${pedido.factura.nombre} (${pedido.factura.documento})` : null,
    f.nota.trim() ? `Nota: ${f.nota.trim()}` : null,
  ].filter((x) => x !== null).join('\n');
}

// Datos para transferir (de Configuración). Si falta alguno, no se inventan: se piden por WhatsApp.
function DatosBanco() {
  const b = SITIO.banco;
  if (!bancoCompleto(b)) return <p className={s.opcionDetalle}>Te enviamos los datos de la cuenta por WhatsApp al confirmar tu pedido.</p>;
  return (
    <dl className={s.banco}>
      <dt>Banco</dt><dd>{b.banco}</dd>
      <dt>Titular</dt><dd>{b.titular}</dd>
      <dt>Tipo de cuenta</dt><dd>{b.tipo}</dd>
      <dt>Número</dt><dd>{b.numero}</dd>
    </dl>
  );
}

export default function Checkout() {
  useTituloPagina('Checkout');
  const { lineas, vaciar } = useCarrito();
  const [paso, setPaso] = useState(0);
  const { reintentar } = useDatos();   // se vuelve a dibujar cuando llega la configuración (tarifas, banco)
  const [f, setF] = useState({
    nombre: '', telefono: '', correo: '', entrega: 'retiro', direccion: '', pago: 'linea', nota: '',
    acepto: false, aceptoTerminos: false, factura: false, facturaNombre: '', facturaDocumento: '',
  });
  const [err, setErr] = useState({});
  const [envio, setEnvio] = useState({ estado: 'editando', pedido: null, enlace: '', error: '' });
  const formulario = useRef(null);
  const { usuario, perfil } = useCuenta();

  // Con sesión, los datos guardados llenan los campos vacíos; lo que el cliente ya escribió se respeta.
  useEffect(() => {
    if (!usuario || !perfil) return;
    setF((x) => ({
      ...x,
      nombre: x.nombre || perfil.nombre || '',
      telefono: x.telefono || perfil.telefono || '',
      correo: x.correo || usuario.email || '',
      direccion: x.direccion || perfil.direcciones?.[0]?.detalle || '',
    }));
  }, [usuario, perfil]);

  const totales = useMemo(() => calcularTotales(lineas, f.entrega, f.pago, TARIFAS), [lineas, f.entrega, f.pago]);
  // Con tarjeta el total tiene que estar cerrado: si el envío se confirma después, no se puede cobrar por adelantado.
  const tarjetaPosible = conTarjeta && conFirebase && !totales.envioPorConfirmar;
  const pago = (!totales.contraEntregaPermitida && f.pago === 'contra_entrega') || (!tarjetaPosible && f.pago === 'tarjeta') ? 'linea' : f.pago;
  const t = pago === f.pago ? totales : calcularTotales(lineas, f.entrega, pago, TARIFAS);

  const cambiar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setF((x) => ({ ...x, [campo]: valor }));
    if (err[campo]) setErr((x) => ({ ...x, [campo]: '' }));
  };

  const validarPaso = (n) => errores(
    n === 0 ? { nombre: validarNombre(f.nombre), telefono: validarTelefono(f.telefono), correo: validarCorreo(f.correo) }
      : n === 1 ? { direccion: f.entrega === 'domicilio' ? validarRequerido(f.direccion, 'Escribe la dirección: provincia, corregimiento, calle y una referencia.') : '' }
      : {
        acepto: f.acepto ? '' : 'Marca la casilla para que podamos usar tus datos en este pedido.',
        aceptoTerminos: f.aceptoTerminos ? '' : 'Para comprar, acepta los términos y condiciones.',
        facturaNombre: f.factura ? validarRequerido(f.facturaNombre.trim().length >= 2 ? f.facturaNombre : '', 'Escribe el nombre o la razón social.') : '',
        facturaDocumento: f.factura ? (/^[A-Za-z0-9-]{3,30}$/.test(f.facturaDocumento.trim()) ? '' : 'Escribe el RUC o la cédula, por ejemplo 8-123-456.') : '',
      },
  );

  const enfocarError = () => requestAnimationFrame(() => formulario.current?.querySelector('[aria-invalid="true"]')?.focus());

  const continuar = (e) => {
    e.preventDefault();
    const fallos = validarPaso(paso);
    if (Object.keys(fallos).length) { setErr(fallos); enfocarError(); return; }
    if (paso < PASOS.length - 1) { setPaso(paso + 1); return; }
    enviar();
  };

  async function enviar() {
    setEnvio({ estado: 'enviando', pedido: null, enlace: '', error: '' });
    try {
      const pedido = await crearPedido({
        uid: usuario?.uid,
        cliente: { nombre: f.nombre.trim(), telefono: f.telefono.trim(), correo: f.correo.trim(), direccion: f.entrega === 'domicilio' ? f.direccion.trim() : '' },
        entrega: f.entrega, pago, nota: f.nota,
        factura: f.factura ? { nombre: f.facturaNombre.trim(), documento: f.facturaDocumento.trim() } : null,
        items: lineas.map((l) => ({ productoId: l.productoId, variante: l.variante, vi: l.vi, varianteNombre: l.varianteNombre, nombre: l.nombre, precioCentavos: l.precio, cantidad: l.cantidad, foto: l.foto ?? null })),
      });
      const enlace = `https://wa.me/${SITIO.whatsapp}?text=${encodeURIComponent(mensajeWhatsApp(pedido, f))}`;
      if (pedido.pago === 'tarjeta') {
        // El pedido ya está guardado: se va a la página del banco. Si no abre, queda pendiente y se paga por WhatsApp.
        vaciar();
        try { await irAPagar(pedido.id); return; } catch {
          setEnvio({ estado: 'exito', pedido: { ...pedido, totales: totalesDe(pedido) }, enlace, error: 'No se pudo abrir el pago con tarjeta.' });
          return;
        }
      }
      window.open(enlace, '_blank', 'noopener');
      setEnvio({ estado: 'exito', pedido: { ...pedido, totales: totalesDe(pedido) }, enlace, error: '' });
      vaciar();
    } catch (e) {
      setEnvio({
        estado: 'error', pedido: null, enlace: '',
        error: e.codigo === 'cambio'
          ? `${e.message} Recarga la página para ver tu carrito al día.`
          : 'No pudimos registrar tu pedido. Revisa tu conexión y vuelve a intentarlo.',
      });
      if (e.codigo === 'cambio') reintentar();
    }
  }

  if (envio.estado === 'exito') {
    const p = envio.pedido;
    return (
      <div className={`contenedor ${s.exito}`}>
        <motion.span className={s.exitoIcono} initial={{ scale: 0.5, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>
          <Icono de={ICONOS.whatsapp.de} mov="sacudir" tam={32} />
        </motion.span>
        <h1 className="display">Pedido {p.id} recibido.</h1>
        <Badge estado={p.estado} />
        {p.pago !== 'tarjeta' && <p className="sub">Abrimos WhatsApp con tu pedido. Envía el mensaje y te confirmamos el total de {formatoPrecio(p.totales.total)} y el pago.</p>}
        {p.pago === 'transferencia' && (
          <div className={s.instrucciones}>
            <p><strong>Pago por transferencia:</strong> transfiere {formatoPrecio(p.totales.total)} y envíanos el comprobante por WhatsApp con el número {p.id}. Tu pedido queda pendiente de pago hasta que lo verifiquemos.</p>
            <DatosBanco />
          </div>
        )}
        {p.pago === 'linea' && <p className="suave">Paga con Yappy a {SITIO.yappy} y envíanos el comprobante por WhatsApp con el número {p.id}.</p>}
        {p.pago === 'paypal' && <p className="suave">{PAYPAL} Pedido {p.id}.</p>}
        {p.pago === 'tarjeta' && (
          <div className={s.instrucciones} role="alert">
            <p><strong>{envio.error}</strong> Tu pedido {p.id} quedó guardado y pendiente de pago.</p>
            <button type="button" className="btn btn-accion" onClick={() => irAPagar(p.id).catch(() => {})}>Intentar pagar otra vez</button>
          </div>
        )}
        <div className={s.exitoAcciones}>
          <a className="btn btn-accion" href={envio.enlace} target="_blank" rel="noopener noreferrer">Abrir WhatsApp otra vez</a>
          {usuario
            ? <Link href="/cuenta/pedidos" className="btn btn-fantasma">Seguir mi pedido</Link>
            : <Link href="/tecnologia" className="btn btn-fantasma">Seguir comprando</Link>}
        </div>
        {conFirebase && usuario === null && (
          <p className="suave chico"><Link href="/cuenta" className="enlace">Crea tu cuenta</Link> para seguir tus próximos pedidos y comprar más rápido.</p>
        )}
      </div>
    );
  }

  if (lineas.length === 0) {
    return (<><CabeceraPagina titulo="Checkout." /><div className="contenedor"><CarritoVacio /></div></>);
  }

  const etiquetaFinal = pago === 'tarjeta' ? `Pagar ${formatoPrecio(t.total)} con tarjeta` : `Enviar pedido de ${formatoPrecio(t.total)} por WhatsApp`;
  // Las reglas revisan cada línea contra su producto y no pasan de MAX_ITEMS (src/lib/pedidos.js).
  const demasiados = lineas.length > MAX_ITEMS;

  return (
    <>
      <CabeceraPagina titulo="Finaliza tu pedido." />
      <div className={`contenedor ${s.checkout}`}>
        <form ref={formulario} className={s.formulario} onSubmit={continuar} noValidate>
          <ol className={s.pasos}>
            {PASOS.map((nombre, i) => (
              <li key={nombre} className={s.paso} aria-current={i === paso ? 'step' : undefined}>
                <button type="button" disabled={i > paso} onClick={() => setPaso(i)} className={s.pasoBoton}>
                  <span className={s.pasoNumero}>{i < paso ? <Icono de={ICONOS.garantia.de} mov="giro" tam={14} /> : i + 1}</span>
                  {nombre}
                </button>
                {i === paso && <motion.span layoutId="paso-activo" className={s.pasoLinea} />}
              </li>
            ))}
          </ol>

          {conFirebase && usuario === null && paso === 0 && (
            <p className={s.cuentaAviso}>
              ¿Tienes cuenta? <Link href="/cuenta" className="enlace" onClick={() => { try { sessionStorage.setItem('kirei:volver', '/checkout'); } catch { /* sin almacenamiento */ } }}>Entra</Link> y llenamos tus datos.
            </p>
          )}
          {envio.estado === 'error' && (
            <div className={s.alerta} role="alert">
              <p>{envio.error}</p>
              <button type="button" className="btn btn-marca" onClick={enviar}>Reintentar</button>
            </div>
          )}

          {demasiados && (
            <div className={s.alerta} role="alert">
              <p>Cada pedido lleva hasta {MAX_ITEMS} productos distintos (y hasta 10 unidades de cada uno). Deja {MAX_ITEMS} en el carrito y haz otro pedido con el resto.</p>
              <Link href="/carrito" className="btn btn-marca">Revisar carrito</Link>
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.fieldset key={paso} className={s.grupo} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>
              <legend className={s.leyendaPaso}>{PASOS[paso]}</legend>
              {paso === 0 && (
                <>
                  <Campo etiqueta="Nombre" autoComplete="name" value={f.nombre} onChange={cambiar('nombre')} error={err.nombre} />
                  <Campo etiqueta="Teléfono" prefijo="+507" type="tel" inputMode="tel" autoComplete="tel" placeholder="6123 4567" value={f.telefono} onChange={cambiar('telefono')} error={err.telefono} ayuda="Te escribimos a este número para confirmar el pedido." />
                  <Campo etiqueta="Correo" opcional type="email" autoComplete="email" value={f.correo} onChange={cambiar('correo')} error={err.correo} />
                </>
              )}
              {paso === 1 && (
                <>
                  <div className={s.opciones} role="radiogroup" aria-label="Tipo de entrega">
                    {entregas().map((e) => (
                      <label key={e.id} className={s.opcion}>
                        <input type="radio" name="entrega" value={e.id} checked={f.entrega === e.id} onChange={cambiar('entrega')} />
                        <span className={s.opcionNombre}>{e.nombre}</span>
                        <span className={s.opcionDetalle}>{e.detalle}</span>
                      </label>
                    ))}
                  </div>
                  {f.entrega === 'domicilio' && (
                    <Campo como="textarea" etiqueta="Dirección de entrega" autoComplete="street-address" placeholder="Provincia, corregimiento, calle y referencia" value={f.direccion} onChange={cambiar('direccion')} error={err.direccion} />
                  )}
                </>
              )}
              {paso === 2 && (
                <>
                  <div className={s.opciones} role="radiogroup" aria-label="Forma de pago">
                    <label className={s.opcion}>
                      <input type="radio" name="pago" value="linea" checked={pago === 'linea'} onChange={cambiar('pago')} />
                      <span className={s.opcionNombre}>Pago con {SITIO.pagoEnLinea}</span>
                      <span className={s.opcionDetalle}>Búscanos como {SITIO.yappy} y envíanos el comprobante por WhatsApp.</span>
                    </label>
                    <label className={s.opcion}>
                      <input type="radio" name="pago" value="transferencia" checked={pago === 'transferencia'} onChange={cambiar('pago')} />
                      <span className={s.opcionNombre}>Transferencia bancaria</span>
                      <span className={s.opcionDetalle}>
                        Transfiere el total y envíanos el comprobante por WhatsApp con el número de pedido. El pedido queda pendiente de pago hasta que lo verifiquemos.
                      </span>
                      {pago === 'transferencia' && <DatosBanco />}
                    </label>
                    <label className={s.opcion}>
                      <input type="radio" name="pago" value="paypal" checked={pago === 'paypal'} onChange={cambiar('pago')} />
                      <span className={s.opcionNombre}>PayPal</span>
                      <span className={s.opcionDetalle}>{PAYPAL}</span>
                    </label>
                    {conTarjeta && conFirebase && (
                      <label className={s.opcion}>
                        <input type="radio" name="pago" value="tarjeta" checked={pago === 'tarjeta'} onChange={cambiar('pago')} disabled={!tarjetaPosible} />
                        <span className={s.opcionNombre}>Tarjeta de crédito o débito</span>
                        <span className={s.opcionDetalle}>
                          {tarjetaPosible
                            ? 'Pagas en la página segura de Banco General. Tu tarjeta no pasa por nuestra web.'
                            : 'Elige retiro o envío a domicilio: con punto de encuentro el costo se confirma después.'}
                        </span>
                      </label>
                    )}
                    <label className={s.opcion}>
                      <input type="radio" name="pago" value="contra_entrega" checked={pago === 'contra_entrega'} onChange={cambiar('pago')} disabled={!totales.contraEntregaPermitida} />
                      <span className={s.opcionNombre}>Contra entrega</span>
                      <span className={s.opcionDetalle}>
                        {totales.contraEntregaPermitida
                          ? `Pagas al recibir. Cargo de ${formatoPrecio(TARIFAS.contraEntregaCargo)}.`
                          : `Disponible desde ${formatoPrecio(TARIFAS.contraEntregaMinimo)}. Te faltan ${formatoPrecio(totales.faltaParaContraEntrega)}.`}
                      </span>
                    </label>
                  </div>
                  {lineas.some((l) => l.porPedido) && <p className={s.cuentaAviso} role="note">{SITIO.porPedido}</p>}
                  <Campo como="textarea" etiqueta="Nota" opcional placeholder="Algo que debamos saber" value={f.nota} onChange={cambiar('nota')} />
                  <div className="campo">
                    <label className={s.acepto}>
                      <input type="checkbox" checked={f.factura} onChange={cambiar('factura')} />
                      <span>Quiero factura</span>
                    </label>
                  </div>
                  {f.factura && (
                    <>
                      <Campo etiqueta="Nombre o razón social" autoComplete="organization" maxLength={120} value={f.facturaNombre} onChange={cambiar('facturaNombre')} error={err.facturaNombre} />
                      <Campo etiqueta="RUC o cédula" maxLength={30} placeholder="8-123-456" value={f.facturaDocumento} onChange={cambiar('facturaDocumento')} error={err.facturaDocumento}
                        ayuda="Te enviamos la factura por WhatsApp o correo." />
                    </>
                  )}
                  <div className="campo">
                    <label className={s.acepto}>
                      <input type="checkbox" checked={f.aceptoTerminos} onChange={cambiar('aceptoTerminos')} aria-invalid={err.aceptoTerminos ? 'true' : undefined} aria-describedby={err.aceptoTerminos ? 'terminos-error' : undefined} />
                      <span>Acepto los <Link href="/legal/terminos">términos y condiciones</Link> y la política de <Link href="/devoluciones">cambios y devoluciones</Link>.</span>
                    </label>
                    {err.aceptoTerminos && <p id="terminos-error" className="error-campo">{err.aceptoTerminos}</p>}
                  </div>
                  <div className="campo">
                    <label className={s.acepto}>
                      <input type="checkbox" checked={f.acepto} onChange={cambiar('acepto')} aria-invalid={err.acepto ? 'true' : undefined} aria-describedby={err.acepto ? 'acepto-error' : undefined} />
                      <span>Soy mayor de 18 años y acepto que Kirei Technology use mis datos solo para gestionar este pedido. Lee la <Link href="/legal/privacidad">política de privacidad</Link>.</span>
                    </label>
                    {err.acepto && <p id="acepto-error" className="error-campo">{err.acepto}</p>}
                  </div>
                  <p className="ayuda">No guardamos datos de pago ni de tarjetas.</p>
                </>
              )}
            </motion.fieldset>
          </AnimatePresence>

          <div className={s.navegacion}>
            {paso > 0 && <button type="button" className="btn btn-fantasma" onClick={() => setPaso(paso - 1)}>Atrás</button>}
            <button type="submit" className={`btn ${paso === PASOS.length - 1 ? 'btn-accion' : 'btn-marca'} ${s.siguiente}`} disabled={envio.estado === 'enviando' || demasiados}>
              {paso === PASOS.length - 1 ? (envio.estado === 'enviando' ? 'Enviando pedido' : etiquetaFinal) : `Continuar a ${PASOS[paso + 1].toLowerCase()}`}
            </button>
          </div>
        </form>

        <div className={s.lado}>
          <ResumenPedido lineas={lineas} totales={t} />
        </div>
      </div>
    </>
  );
}
