import { useEffect, useState } from 'react';
import Badge from '../ui/Badge.jsx';
import { formatoPrecio } from '../../lib/formatoPrecio.js';
import { fechaCorta } from '../../lib/cuenta.js';
import { ESTADOS_PAGO, ESTADOS_PEDIDO, NOMBRE_PAGO, cambioStock, etiquetaPedido, lineasConPrecioDistinto } from '../../lib/pedidos.js';
import { utilidadPedido } from '../../lib/reportes.js';
import { precioDe } from '../../lib/catalogo.js';
import { normalizarTelefono } from '../../lib/validacion.js';
import { ICONOS_ESTADO } from '../iconos.js';
import { cambiar, costos, pedidos, todosLosProductos } from '../../services/admin.js';
import s from './Admin.module.css';

const ENTREGA = { retiro: 'Retiro', punto_encuentro: 'Punto de encuentro', domicilio: 'Envío a domicilio' };
const NOMBRE_ESTADO_PAGO = { pendiente: 'Pendiente de pago', pagado: 'Pagado', rechazado: 'Rechazado' };
const ACTIVOS = (p) => !['entregado', 'cancelado'].includes(p.estado);
// Pedidos guardados antes de los estados de pago no traen el campo: cuentan como pendientes.
const pagoDe = (p) => p.pagoEstado ?? 'pendiente';

function FilaPedido({ pedido: p, catalogo, costosProductos, alGuardar }) {
  const [f, setF] = useState({ estado: p.estado, pagoEstado: pagoDe(p), seguimiento: p.seguimiento ?? '' });
  const [msg, setMsg] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cambiado = f.estado !== p.estado || f.pagoEstado !== pagoDe(p) || f.seguimiento !== (p.seguimiento ?? '');
  const c = p.cliente ?? {};
  const distintos = catalogo && ACTIVOS(p) ? lineasConPrecioDistinto(p, catalogo, precioDe) : [];
  const u = costosProductos ? utilidadPedido(p, costosProductos) : null;

  async function guardar(e) {
    e.preventDefault();
    // Una transferencia nunca se da por pagada sola: aquí se marca a mano, después de ver el comprobante.
    if (f.pagoEstado === 'pagado' && pagoDe(p) !== 'pagado' && p.pago === 'transferencia'
      && !window.confirm(`¿Ya viste la transferencia de ${formatoPrecio(p.totalCentavos)} en la cuenta?`)) return;
    setGuardando(true);
    setMsg('Guardando...');
    try {
      const { movioStock } = await cambiar(p, f);
      alGuardar(p.id, { ...f, seguimiento: f.seguimiento.trim(), historial: [...(p.historial ?? []), { estado: f.estado, pagoEstado: f.pagoEstado, en: new Date() }] });
      setMsg(movioStock < 0 ? 'Guardado. Se descontaron las unidades.' : movioStock > 0 ? 'Guardado. Se devolvieron las unidades.' : 'Guardado.');
    } catch (err) {
      setMsg(/unidades suficientes/.test(err.message) ? `${err.message} No se cambió nada.` : 'No se pudo guardar. Revisa tu conexión y que las reglas estén publicadas.');
    }
    setGuardando(false);
  }

  return (
    <li className={s.pedido}>
      <div className={s.pedidoCabeza}>
        <div>
          <strong>Pedido {etiquetaPedido(p)} · {c.nombre}</strong>
          <p className="suave chico">
            {fechaCorta(p.creadoEn)} · <a href={`https://wa.me/507${normalizarTelefono(c.telefono ?? '')}`} target="_blank" rel="noopener noreferrer">{c.telefono}</a>
            {c.correo && <> · <a href={`mailto:${c.correo}`}>{c.correo}</a></>}
            {p.uid ? ' · Con cuenta' : ' · Sin cuenta'}
          </p>
        </div>
        <div className={s.insignias}>
          <Badge estado={p.estado} />
          <Badge estado={`pago-${pagoDe(p)}`} />
        </div>
      </div>
      <ul className={s.items}>
        {p.items?.map((i, n) => (
          <li key={n}>{i.cantidad} x {i.nombre}{i.varianteNombre ? ` (${i.varianteNombre})` : ''}: {formatoPrecio(i.precioCentavos * i.cantidad)}</li>
        ))}
      </ul>
      {distintos.length > 0 && (
        <p className="error-campo" role="alert">
          El precio de {distintos.map((i) => i.nombre).join(', ')} cambió en el catálogo después de este pedido. Se cobra el del pedido.
        </p>
      )}
      <p className="chico">
        {ENTREGA[p.entrega] ?? p.entrega} {p.envioCentavos == null ? '(costo por confirmar)' : `(${formatoPrecio(p.envioCentavos)})`}
        {' · '}{NOMBRE_PAGO[p.pago] ?? p.pago}
        {p.cargoContraEntregaCentavos > 0 && ` (cargo ${formatoPrecio(p.cargoContraEntregaCentavos)})`}
        {' · '}<strong>Total {formatoPrecio(p.totalCentavos)}</strong>
      </p>
      {u && (
        <p className="suave chico">
          Ganancia de los productos: <strong>{formatoPrecio(u.utilidad)}</strong> (costo {formatoPrecio(u.costo)})
          {!u.completa && ` · falta el costo de ${u.sinCosto.join(', ')}`}
        </p>
      )}
      {c.direccion && <p className="suave chico">Dirección: {c.direccion}</p>}
      {p.factura && <p className="chico"><strong>Pide factura:</strong> {p.factura.nombre} · {p.factura.documento}</p>}
      {p.nota && <p className="suave chico">Nota del cliente: {p.nota}</p>}
      {p.terminos && <p className="suave chico">Aceptó términos {p.terminos} y privacidad {p.consentimiento}{p.aceptadoEn ? ` el ${fechaCorta(p.aceptadoEn)}` : ''}.</p>}
      <form className={s.pedidoForm} onSubmit={guardar}>
        <label className={s.pedidoCampo}>
          Estado del pedido
          <select className="entrada" value={f.estado} onChange={(e) => setF({ ...f, estado: e.target.value })}>
            {ESTADOS_PEDIDO.map((x) => <option key={x} value={x}>{ICONOS_ESTADO[x].texto}</option>)}
          </select>
        </label>
        <label className={s.pedidoCampo}>
          Pago
          <select className="entrada" value={f.pagoEstado} onChange={(e) => setF({ ...f, pagoEstado: e.target.value })}>
            {ESTADOS_PAGO.map((x) => <option key={x} value={x}>{NOMBRE_ESTADO_PAGO[x]}</option>)}
          </select>
        </label>
        <label className={s.pedidoCampo}>
          Nota de seguimiento (la ve el cliente con cuenta)
          <input className="entrada" maxLength={300} value={f.seguimiento} onChange={(e) => setF({ ...f, seguimiento: e.target.value })} placeholder="Ej.: sale hoy por la tarde" />
        </label>
        <button className="btn btn-marca" disabled={!cambiado || guardando}>Guardar</button>
        {msg && <span className="chico" role="status">{msg}</span>}
      </form>
      {cambioStock(p.estado, f.estado) < 0 && <p className="suave chico">Al guardar se descuentan las unidades de cada producto y color.</p>}
      {p.historial?.length > 0 && (
        <details className="chico">
          <summary>Historial ({p.historial.length})</summary>
          <ol className={s.historial}>
            {p.historial.map((h, n) => (
              <li key={n}>{fechaCorta(h.en)}: {ICONOS_ESTADO[h.estado]?.texto ?? h.estado} · {NOMBRE_ESTADO_PAGO[h.pagoEstado] ?? h.pagoEstado}</li>
            ))}
          </ol>
        </details>
      )}
    </li>
  );
}

// Todos los pedidos, con o sin cuenta. El estado, el pago y la nota que se guardan aquí los ve el cliente en Mis pedidos.
export default function PedidosAdmin() {
  const [lista, setLista] = useState(null);
  const [catalogo, setCatalogo] = useState(null);
  const [costosProductos, setCostos] = useState(null);
  const [filtro, setFiltro] = useState('activos');
  const [error, setError] = useState('');

  const cargar = () => Promise.all([pedidos(), todosLosProductos(), costos().catch(() => null)])
    .then(([l, productos, cs]) => { setLista(l); setCatalogo(productos); setCostos(cs); setError(''); })
    .catch(() => setError('No pudimos leer los pedidos. Revisa que las reglas nuevas estén publicadas.'));
  useEffect(() => { cargar(); }, []);

  const alGuardar = (id, cambios) => setLista((l) => l.map((p) => (p.id === id ? { ...p, ...cambios } : p)));
  const FILTROS = {
    activos: ACTIVOS,
    todos: () => true,
    'pago-pendiente': (p) => pagoDe(p) === 'pendiente' && p.estado !== 'cancelado',
  };
  const visibles = (lista ?? []).filter(FILTROS[filtro] ?? ((p) => p.estado === filtro));

  return (
    <section className={s.seccion}>
      <div className={s.cabecera}>
        <h1 className="titulo">Pedidos</h1>
        <div className={s.acciones}>
          <label className={s.filtro}>
            Mostrar
            <select className="entrada" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="activos">Pendientes</option>
              <option value="pago-pendiente">Con pago pendiente</option>
              <option value="todos">Todos</option>
              {ESTADOS_PEDIDO.map((e) => <option key={e} value={e}>{ICONOS_ESTADO[e].texto}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-fantasma" onClick={cargar}>Actualizar</button>
        </div>
      </div>
      {error && <p className="error-campo" role="alert">{error}</p>}
      {lista === null && !error && <p className="suave">Cargando pedidos...</p>}
      {lista && visibles.length === 0 && <p className={s.vacio}>{lista.length ? 'No hay pedidos con este filtro.' : 'Todavía no hay pedidos.'}</p>}
      {visibles.length > 0 && (
        <ul className={s.pedidos}>
          {visibles.map((p) => <FilaPedido key={p.id} pedido={p} catalogo={catalogo} costosProductos={costosProductos} alGuardar={alGuardar} />)}
        </ul>
      )}
    </section>
  );
}
