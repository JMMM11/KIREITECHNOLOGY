import { Link } from 'wouter';
import Aparece from '../components/ui/Aparece.jsx';
import { LEGAL, parrafosLegal, rutaLegal } from '../data/textos.js';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { useDatos } from '../context/DatosContext.jsx';
import { SITIO } from '../data/sitio.js';
import s from './Paginas.module.css';

// Los datos del vendedor salen de Configuración (/admin). Mientras falten, el texto dice [pendiente] y la página
// se marca como borrador: no se inventan nombres, RUC ni correos.
export function rellenarLegal(texto) {
  const ruc = SITIO.ruc ? `${SITIO.ruc}${SITIO.dv ? ` DV ${SITIO.dv}` : ''}` : '[pendiente]';
  return texto
    .replaceAll('{responsable}', SITIO.responsable || '[pendiente: nombre del responsable]')
    .replaceAll('{ruc}', ruc)
    .replaceAll('{aviso}', SITIO.aviso || '[pendiente]')
    .replaceAll('{correo}', SITIO.correo || '[pendiente]')
    .replaceAll('{telefono}', SITIO.telefono)
    .replaceAll('{zona}', SITIO.direccion || 'Panamá');
}
const esBorrador = (doc) => parrafosLegal(doc).flat().some((p) => /\[pendiente/i.test(rellenarLegal(p)));

// Privacidad, términos, envíos y devoluciones como pestañas de una sola página. Sin documento elegido, abre Privacidad.
export default function Legal({ params = {} }) {
  const doc = LEGAL.find((d) => d.id === params.doc) ?? LEGAL[0];
  useTituloPagina(doc.tituloLargo, doc.descripcion);
  useDatos();   // se vuelve a dibujar cuando llegan los datos de Configuración

  return (
    <>
      <div className={s.legalBarra}>
        <div className={`contenedor ${s.legalBarraInterior}`}>
          <p className={s.legalMarca}>Legal</p>
          <nav aria-label="Documentos legales">
            <ul className={s.legalPestanas}>
              {LEGAL.map((d) => (
                <li key={d.id}>
                  <Link href={rutaLegal(d)} className={s.legalPestana} aria-current={d.id === doc.id ? 'page' : undefined}>{d.titulo}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
      <Aparece como="article" key={doc.id} className={`contenedor ${s.legalDoc}`}>
        <h1 className={s.legalTitulo}>{doc.tituloLargo}</h1>
        {esBorrador(doc) && (
          <p className={s.legalBorrador} role="note">
            Borrador en revisión: este documento todavía tiene datos por completar y puede cambiar. Si tienes dudas, escríbenos por WhatsApp.
          </p>
        )}
        {parrafosLegal(doc).map((item, i) =>
          Array.isArray(item)
            ? <ul key={i} className={s.legalLista}>{item.map((li, j) => <li key={j}>{rellenarLegal(li)}</li>)}</ul>
            : item.startsWith('## ')
            ? <h2 key={i} className={s.legalSeccion}>{item.slice(3)}</h2>
            : <p key={i}>{rellenarLegal(item)}</p>
        )}
      </Aparece>
    </>
  );
}
