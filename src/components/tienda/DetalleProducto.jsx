import { useId, useState } from 'react';
import { Link } from 'wouter';
import { AnimatePresence, motion } from 'motion/react';
import Aparece from '../ui/Aparece.jsx';
import BotonFavorito from './BotonFavorito.jsx';
import Foto from '../ui/Foto.jsx';
import Badge from '../ui/Badge.jsx';
import Icono from '../ui/Icono.jsx';
import Profundidad from '../ui/Profundidad.jsx';
import Precio from './Precio.jsx';
import { ICONOS } from '../iconos.js';
import { formatoPrecio } from '../../lib/formatoPrecio.js';
import { precioDe, quedanPocas, resumenDescripcion } from '../../lib/catalogo.js';
import { useCarrito, variantesDe, topeCantidad, stockDe } from '../../context/CarritoContext.jsx';
import { useDatos } from '../../context/DatosContext.jsx';
import { SITIO, TARIFAS } from '../../data/sitio.js';
import s from './DetalleProducto.module.css';

export default function DetalleProducto({ producto: p }) {
  const { agregar, abrir } = useCarrito();
  const { categoriaPorId } = useDatos();
  const vs = variantesDe(p);
  const hay = (x) => stockDe(p, x) !== 0;
  // Abre en la primera opción que sí se puede comprar.
  const inicial = vs.find(hay) ?? vs[0];
  const [varianteId, setVarianteId] = useState(inicial.id);
  const [fotoIndice, setFotoIndice] = useState(inicial.foto ?? 0);
  const [cantidad, setCantidad] = useState(1);
  const idOpciones = useId();
  const v = vs.find((x) => x.id === varianteId);
  const stock = stockDe(p, v);
  const tope = topeCantidad(stock);
  const precio = precioDe(p, v);
  const agotadoTodo = p.estadoVenta === 'agotado' || !vs.some(hay);
  const agotado = agotadoTodo || stock === 0;
  // Si solo se agotó la opción elegida, ofrecemos otra que sí hay.
  const otra = agotado && !agotadoTodo ? vs.find((x) => x.id !== v.id && hay(x)) : null;
  const precioOtra = otra && precioDe(p, otra);
  const avisar = `https://wa.me/${SITIO.whatsapp}?text=${encodeURIComponent(`Hola Kirei, avísame por aquí cuando vuelva ${p.nombre}${!agotadoTodo && v.nombre ? ` en ${v.nombre}` : ''}.`)}`;
  const categoria = categoriaPorId(p.categoriaId);
  const perfume = p.categoriaId === 'aroma';   // los perfumes los atiende otro número
  const consulta = perfume
    ? `https://wa.me/${SITIO.whatsapp}?text=${encodeURIComponent(`Hola Kirei, quiero pedir el perfume ${p.nombre}${p.marca ? ` de ${p.marca}` : ''}.`)}`
    : `https://wa.me/${SITIO.whatsapp}?text=${encodeURIComponent(`Hola Kirei, quiero saber el precio de ${p.nombre}${v.nombre ? ` (${v.nombre})` : ''}.`)}`;

  const elegirVariante = (nueva) => {
    setVarianteId(nueva.id);
    if (nueva.foto != null) setFotoIndice(nueva.foto);
    setCantidad(1);
  };

  // Fotos verticales u horizontales: se muestran enteras; recortarlas al cuadro les corta el título o el producto.
  const noCuadrada = (f) => f?.ancho && f?.alto && Math.abs(f.ancho / f.alto - 1) > 0.05;

  return (
    <div className={s.detalle}>
      <div className={s.galeria}>
        <Profundidad className={`${s.principal} ${s[p.tono] ?? ''}`} intensidad={6} data-foto-producto>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={fotoIndice} className={`${s.principalFoto} ${noCuadrada(p.fotos[fotoIndice]) ? s.completa : ''}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <Foto foto={p.fotos[fotoIndice]} alt={p.nombre} prioridad sizes="(min-width: 900px) 50vw, 100vw" />
            </motion.div>
          </AnimatePresence>
        </Profundidad>
        {p.fotos.length > 1 && (
          <div className={s.miniaturas} role="group" aria-label="Fotos del producto">
            {p.fotos.map((f, i) => (
              <button key={f.src ?? f.base} type="button" className={s.miniatura} onClick={() => setFotoIndice(i)} aria-label={`Ver foto ${i + 1} de ${p.fotos.length}`} aria-current={i === fotoIndice ? 'true' : undefined}>
                <Foto foto={f} sizes="72px" />
                {i === fotoIndice && <motion.span layoutId="miniatura-activa" className={s.miniaturaActiva} />}
              </button>
            ))}
          </div>
        )}
      </div>

      <Aparece i={1} className={s.info}>
        {categoria && <Link href={categoria.seccion === 'tecnologia' ? `/tecnologia/${categoria.id}` : `/${categoria.seccion}`} className={s.categoria}>{categoria.nombre}</Link>}
        <h1 className={s.nombre}>{p.nombre}</h1>
        {(p.estadoVenta || p.ejemplo) && (
          <div className={s.insignias}>
            {p.estadoVenta && <Badge estado={p.estadoVenta} />}
            {p.ejemplo && <Badge estado="ejemplo" />}
          </div>
        )}
        <Precio producto={{ ...p, precioCentavos: precio }} grande />
        {precio != null && stock == null && (
          <p className={s.porPedido}>{SITIO.porPedido} <Link href="/ayuda/por-pedido" className="enlace">Cómo hacer un pedido</Link></p>
        )}
        {quedanPocas(stock) && <p className={s.quedan} role="status">{stock === 1 ? 'Solo queda 1 unidad.' : `Solo quedan ${stock} unidades.`}</p>}
        <BotonFavorito producto={p} conTexto />
        <p className="suave">{resumenDescripcion(p.descripcion)}</p>

        {vs.length > 1 && (
          <fieldset className={s.opciones}>
            <legend id={idOpciones} className="leyenda">{p.opcion ?? 'Opción'}: <span className={s.opcionElegida}>{v.nombre}{stock === 0 && ' (agotado)'}</span></legend>
            <div className={s.muestras}>
              {vs.map((x) => (
                <label key={x.id} className={`${x.muestra ? s.muestra : s.opcionTexto} ${hay(x) ? '' : s.sinStock}`} title={hay(x) ? x.nombre : `${x.nombre}: agotado`}>
                  {/* Se puede elegir aunque esté agotada: así se ve por qué no se puede comprar y qué otra hay. */}
                  <input type="radio" name={idOpciones} value={x.id} checked={x.id === varianteId} onChange={() => elegirVariante(x)} />
                  {x.muestra ? <span className={s.color} style={{ background: x.muestra }} /> : <span aria-hidden="true">{x.nombre}</span>}
                  <span className="sr-only">{x.nombre}{!hay(x) && ' (agotado)'}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {precio != null && !agotado && (
          <div className={s.cantidad}>
            <span className="leyenda" id={`${idOpciones}-cant`}>Cantidad</span>
            <div className={s.stepper} role="group" aria-labelledby={`${idOpciones}-cant`}>
              <button type="button" onClick={() => setCantidad((c) => Math.max(1, c - 1))} disabled={cantidad <= 1} aria-label="Quitar uno">
                <Icono de={ICONOS.menos.de} mov={ICONOS.menos.mov} entrada={false} tam={16} />
              </button>
              <output aria-live="polite">{cantidad}</output>
              <button type="button" onClick={() => setCantidad((c) => Math.min(tope, c + 1))} disabled={cantidad >= tope} aria-label="Agregar uno">
                <Icono de={ICONOS.mas.de} mov={ICONOS.mas.mov} entrada={false} tam={16} />
              </button>
            </div>
          </div>
        )}

        <div className={s.comprar}>
        {precio == null ? (
          <a className="btn btn-accion btn-bloque" href={consulta} target="_blank" rel="noopener noreferrer">
            <Icono de={ICONOS.whatsapp.de} mov={ICONOS.whatsapp.mov} entrada={false} tam={18} /> {perfume ? `Pedir por WhatsApp al ${SITIO.telefono}` : 'Consultar precio por WhatsApp'}
          </a>
        ) : agotado ? (
          <button type="button" className="btn btn-accion btn-bloque" disabled>{agotadoTodo || !v.nombre ? 'Agotado por ahora' : `Sin stock en ${v.nombre}`}</button>
        ) : (
          <button type="button" className="btn btn-accion btn-bloque" onClick={() => { agregar(p.id, v.id, cantidad); abrir(); }}>
            Agregar al carrito
          </button>
        )}
        </div>
        {precio != null && agotado && (
          <div className={s.salida} role="status">
            {otra && (
              <button type="button" className="btn btn-marca btn-bloque" onClick={() => elegirVariante(otra)}>
                En {otra.nombre} sí tenemos{precioOtra === precio ? ', mismo precio' : ` a ${formatoPrecio(precioOtra)}`}
              </button>
            )}
            <a className="btn btn-fantasma btn-bloque" href={avisar} target="_blank" rel="noopener noreferrer">
              <Icono de={ICONOS.whatsapp.de} mov={ICONOS.whatsapp.mov} entrada={false} tam={18} /> Avísame por WhatsApp cuando vuelva
            </a>
          </div>
        )}

        <ul className={s.datos}>
          <li><Icono de={ICONOS.garantia.de} mov={ICONOS.garantia.mov} tam={20} /><span>{SITIO.garantia}</span></li>
          <li><Icono de={ICONOS.envio.de} mov={ICONOS.envio.mov} tam={20} /><span>Retiro gratis o envío a domicilio en Panamá por {formatoPrecio(TARIFAS.envioDomicilio)}.</span></li>
          <li><Icono de={ICONOS.pago.de} mov={ICONOS.pago.mov} tam={20} /><span>Pago con {SITIO.pagoEnLinea} ({SITIO.yappy}) o contra entrega desde {formatoPrecio(TARIFAS.contraEntregaMinimo)} (cargo de {formatoPrecio(TARIFAS.contraEntregaCargo)}).</span></li>
        </ul>
      </Aparece>
    </div>
  );
}
