import { useEffect, useState } from 'react';
import Campo from '../ui/Campo.jsx';
import Cargando from '../ui/Cargando.jsx';
import { CATEGORIAS, SECCIONES } from '../../data/catalogos.js';
import { CATEGORIAS_FIJAS, erroresCategoria, normalizarCategoria, puedeBorrar } from '../../lib/categorias.js';
import { idDesdeNombre } from './editor.js';
import { borrarCat, categorias, guardarCat, sembrarCats, todosLosProductos } from '../../services/admin.js';
import s from './Admin.module.css';

const VACIA = { id: '', seccion: 'tecnologia', nombre: '', frase: '', orden: 10, visible: true };

function Editor({ categoria, nueva, ids, alTerminar }) {
  const [f, setF] = useState({ ...categoria, orden: String(categoria.orden) });
  const [err, setErr] = useState({});
  const [msg, setMsg] = useState('');
  const fija = CATEGORIAS_FIJAS.includes(categoria.id);
  const cambiar = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function guardar(e) {
    e.preventDefault();
    const id = nueva ? (f.id || idDesdeNombre(f.nombre)) : categoria.id;
    const orden = Number(f.orden);
    const fallos = { ...erroresCategoria({ ...f, id }, { ids, nueva }), ...(Number.isInteger(orden) && orden >= 0 && orden <= 999 ? {} : { orden: 'Un número entre 0 y 999.' }) };
    setErr(fallos);
    if (Object.keys(fallos).length) return;
    setMsg('Guardando...');
    try {
      await guardarCat({ id, ...normalizarCategoria({ ...f, orden, visible: fija ? true : f.visible }) });
      alTerminar(true);
    } catch { setMsg('No se pudo guardar. Revisa tu conexión y que las reglas estén publicadas.'); }
  }

  return (
    <form className={s.editor} onSubmit={guardar} noValidate>
      <h2 className={s.subtitulo}>{nueva ? 'Nueva categoría' : `Editar ${categoria.nombre}`}</h2>
      <div className={s.rejilla}>
        <Campo etiqueta="Nombre" maxLength={40} value={f.nombre} onChange={cambiar('nombre')} error={err.nombre} />
        {nueva && <Campo etiqueta="Código en la dirección web" opcional maxLength={40} placeholder={idDesdeNombre(f.nombre) || 'ej.: gaming'} ayuda="Vacío: se arma con el nombre. No se puede cambiar después." value={f.id} onChange={cambiar('id')} error={err.id} />}
        <Campo etiqueta="Frase" opcional maxLength={120} value={f.frase} onChange={cambiar('frase')} />
        <Campo etiqueta="Sección" como="select" value={f.seccion} onChange={cambiar('seccion')} disabled={fija}>
          {SECCIONES.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </Campo>
        <Campo etiqueta="Orden" inputMode="numeric" ayuda="Las de número menor salen primero." value={f.orden} onChange={cambiar('orden')} error={err.orden} />
        <div className={s.casillas}>
          <label><input type="checkbox" checked={fija || f.visible} disabled={fija} onChange={cambiar('visible')} /> Visible en la tienda</label>
        </div>
      </div>
      <div className={s.acciones}>
        <button className="btn btn-marca">Guardar</button>
        <button type="button" className="btn btn-fantasma" onClick={() => alTerminar(false)}>Cancelar</button>
        {msg && <span className="chico" role="status">{msg}</span>}
      </div>
    </form>
  );
}

// Categorías de la tienda (colección categorias). Mientras esté vacía, la tienda usa las del proyecto.
export default function CategoriasAdmin() {
  const [lista, setLista] = useState(null);
  const [productos, setProductos] = useState([]);
  const [editando, setEditando] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const cargar = () => Promise.all([categorias(), todosLosProductos()])
    .then(([cats, prods]) => { setLista(cats.sort((a, b) => a.orden - b.orden)); setProductos(prods); setError(''); })
    .catch(() => setError('No se pudieron leer las categorías. Revisa tu conexión y que las reglas nuevas estén publicadas.'));
  useEffect(() => { cargar(); }, []);

  if (error) return <p className={s.vacio} role="alert">{error}</p>;
  if (!lista) return <Cargando />;
  if (editando) {
    return <Editor categoria={editando.cat} nueva={editando.nueva} ids={lista.map((c) => c.id)} alTerminar={(cambio) => { setEditando(null); if (cambio) cargar(); }} />;
  }

  async function sembrar() {
    setMsg('Copiando...');
    try { await sembrarCats(CATEGORIAS, lista.map((c) => c.id)); await cargar(); setMsg(''); } catch { setMsg('No se pudieron copiar. Revisa tu conexión.'); }
  }
  async function alternar(c) {
    try { await guardarCat({ ...c, visible: !c.visible }); await cargar(); } catch { setMsg('No se pudo cambiar. Revisa tu conexión.'); }
  }
  async function borrar(c) {
    const motivo = puedeBorrar(c.id, productos);
    if (motivo) { setMsg(`${c.nombre}: ${motivo}`); return; }
    if (!window.confirm(`¿Borrar la categoría ${c.nombre}?`)) return;
    try { await borrarCat(c.id); await cargar(); setMsg('Categoría borrada.'); } catch { setMsg('No se pudo borrar. Revisa tu conexión.'); }
  }
  const faltan = CATEGORIAS.filter((c) => !lista.some((x) => x.id === c.id));
  const seccion = (id) => SECCIONES.find((x) => x.id === id)?.nombre ?? id;

  return (
    <section className={s.seccion} aria-labelledby="cat-titulo">
      <div className={s.cabecera}>
        <h1 id="cat-titulo" className="titulo">Categorías</h1>
        <div className={s.acciones}>
          {faltan.length > 0 && <button type="button" className="btn btn-fantasma" onClick={sembrar}>{lista.length ? `Agregar las ${faltan.length} del proyecto que faltan` : 'Copiar las categorías actuales'}</button>}
          <button type="button" className="btn btn-marca" onClick={() => setEditando({ cat: VACIA, nueva: true })}>Nueva categoría</button>
        </div>
      </div>
      {!lista.length && <p className={s.vacio}>Todavía no hay categorías guardadas: la tienda usa las del proyecto. Cópialas para empezar a editarlas.</p>}
      {msg && <p className="chico" role="status">{msg}</p>}
      {lista.length > 0 && (
        <ul className={s.lista}>
          {lista.map((c) => {
            const n = productos.filter((p) => p.categoriaId === c.id).length;
            const fija = CATEGORIAS_FIJAS.includes(c.id);
            return (
              <li key={c.id} className={s.fila}>
                <span className={s.datos}>
                  <strong>{c.nombre}</strong>
                  <span className="suave chico">{seccion(c.seccion)} · {n} producto{n === 1 ? '' : 's'} · orden {c.orden}</span>
                </span>
                {!c.visible && <span className={s.borrador}>Oculta</span>}
                <div className={s.acciones}>
                  <button type="button" className="btn btn-fantasma" onClick={() => setEditando({ cat: c, nueva: false })}>Editar</button>
                  {!fija && <button type="button" className="btn btn-fantasma" onClick={() => alternar(c)}>{c.visible ? 'Ocultar' : 'Mostrar'}</button>}
                  {!fija && <button type="button" className={`btn btn-fantasma ${s.peligro}`} onClick={() => borrar(c)}>Borrar</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
