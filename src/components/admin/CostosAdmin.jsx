import { useEffect, useState } from 'react';
import Foto from '../ui/Foto.jsx';
import Cargando from '../ui/Cargando.jsx';
import { aCentavos } from './editor.js';
import { formatoPrecio } from '../../lib/formatoPrecio.js';
import { utilidadTotal } from '../../lib/reportes.js';
import { costos, guardarCostoProducto, pedidos, todosLosProductos } from '../../services/admin.js';
import s from './Admin.module.css';

const aTexto = (c) => (c == null ? '' : (c / 100).toFixed(2));
const margen = (precio, costo) => (precio && costo != null ? Math.round(((precio - costo) / precio) * 100) : null);

function FilaCosto({ producto: p, costo, alGuardar }) {
  const [valor, setValor] = useState(aTexto(costo));
  const [msg, setMsg] = useState('');
  const nuevo = aCentavos(valor);
  const valido = !Number.isNaN(nuevo);
  const cambiado = valido && nuevo !== (costo ?? null);
  const m = margen(p.precioCentavos, costo);

  async function guardar(e) {
    e.preventDefault();
    if (!cambiado) return;
    setMsg('Guardando...');
    try { await guardarCostoProducto(p.id, nuevo); alGuardar(p.id, nuevo); setMsg('Guardado.'); } catch { setMsg('No se pudo guardar. Revisa tu conexión.'); }
  }

  return (
    <li className={s.fila}>
      <span className={s.miniatura}><Foto foto={p.fotos?.[0]} sizes="56px" /></span>
      <span className={s.datos}>
        <strong>{p.nombre}</strong>
        <span className="suave chico">
          Precio {formatoPrecio(p.precioCentavos)}
          {costo != null && p.precioCentavos != null && ` · ganas ${formatoPrecio(p.precioCentavos - costo)} por unidad (${m}%)`}
          {costo == null && ' · sin costo'}
          {msg && ` · ${msg}`}
        </span>
      </span>
      <form className={s.stock} onSubmit={guardar}>
        <label className="sr-only" htmlFor={`costo-${p.id}`}>Costo de {p.nombre} en dólares</label>
        <input id={`costo-${p.id}`} inputMode="decimal" placeholder="Costo US$" value={valor} aria-invalid={!valido}
          onChange={(e) => { setValor(e.target.value); setMsg(''); }} />
        <button type="submit" className="btn btn-fantasma" disabled={!cambiado}>Guardar</button>
      </form>
    </li>
  );
}

// Costo de cada producto y ganancia de lo vendido. Solo el administrador lee la colección costos (firestore.rules).
export default function CostosAdmin() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([todosLosProductos(), costos(), pedidos()])
      .then(([prods, cs, ps]) => setDatos({ prods: prods.filter((p) => p.categoriaId !== 'aroma' || p.precioCentavos != null), cs, ps }))
      .catch(() => setError('No se pudieron leer los costos. Revisa tu conexión y que las reglas nuevas estén publicadas.'));
  }, []);
  if (error) return <p className={s.vacio} role="alert">{error}</p>;
  if (!datos) return <Cargando />;

  const t = utilidadTotal(datos.ps, datos.cs);
  const actualizar = (id, c) => setDatos((d) => {
    const cs = { ...d.cs };
    if (c == null) delete cs[id]; else cs[id] = c;
    return { ...d, cs };
  });

  return (
    <section className={s.seccion} aria-labelledby="costos-titulo">
      <h1 id="costos-titulo" className="titulo">Costos y ganancia</h1>
      <ul className={s.tarjetas}>
        <li className={s.tarjeta}><p className="suave chico">Ingresos por productos</p><p className={s.cifra}>{formatoPrecio(t.ingreso)}</p><p className="suave chico">{t.pedidos} pedidos vendidos</p></li>
        <li className={s.tarjeta}><p className="suave chico">Costo de lo vendido</p><p className={s.cifra}>{formatoPrecio(t.costo)}</p></li>
        <li className={s.tarjeta}><p className="suave chico">Ganancia</p><p className={s.cifra}>{formatoPrecio(t.utilidad)}</p>
          <p className="suave chico">{t.incompletos ? `${t.incompletos} pedido${t.incompletos === 1 ? '' : 's'} con productos sin costo: la ganancia real es menor.` : 'Sin envíos ni cargos.'}</p></li>
      </ul>
      <p className="suave chico">El costo es lo que te cuesta cada unidad puesta en Panamá. Solo tú lo ves: la tienda nunca lo muestra.</p>
      <ul className={s.lista}>
        {datos.prods.map((p) => <FilaCosto key={p.id} producto={p} costo={datos.cs[p.id]} alGuardar={actualizar} />)}
      </ul>
    </section>
  );
}
