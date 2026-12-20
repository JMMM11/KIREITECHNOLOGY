import { useState } from 'react';
import { Link, useSearch } from 'wouter';
import Icono from '../components/ui/Icono.jsx';
import { ICONOS } from '../components/iconos.js';
import { irAPagar } from '../services/pagos.js';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { SITIO } from '../data/sitio.js';
import s from './Checkout.module.css';

// Aquí vuelve el cliente desde la página del banco. El servidor de pagos ya verificó la respuesta y guardó el
// resultado; esta página solo lo cuenta (el parámetro no cambia nada en el pedido).
const TEXTOS = {
  pagado: { titulo: 'Pago recibido.', texto: 'Banco General aprobó tu pago. Te escribimos por WhatsApp para coordinar la entrega.', reintentar: false },
  rechazado: { titulo: 'El banco no aprobó el pago.', texto: 'No se hizo ningún cobro. Puedes intentar con otra tarjeta o pagar con Yappy o transferencia por WhatsApp.', reintentar: true },
  cancelado: { titulo: 'Pago cancelado.', texto: 'No se hizo ningún cobro. Tu pedido sigue guardado y pendiente de pago.', reintentar: true },
  revisar: { titulo: 'Estamos revisando tu pago.', texto: 'No pudimos confirmarlo todavía. Escríbenos por WhatsApp con tu número de pedido y lo revisamos.', reintentar: false },
};

export default function Pago() {
  useTituloPagina('Pago');
  const q = new URLSearchParams(useSearch());
  const pedido = /^KT-\d{1,9}$/.test(q.get('pedido') ?? '') ? q.get('pedido') : '';
  const t = TEXTOS[q.get('resultado')] ?? TEXTOS.revisar;
  const [error, setError] = useState('');
  const mensaje = `Hola Kirei, te escribo por mi pedido ${pedido || '(sin número)'} pagado con tarjeta.`;

  return (
    <div className={`contenedor ${s.exito}`}>
      <span className={s.exitoIcono}><Icono de={ICONOS.tarjeta.de} mov={ICONOS.tarjeta.mov} tam={32} /></span>
      <h1 className="display">{t.titulo}</h1>
      {pedido && <p className="sub">Pedido {pedido}.</p>}
      <p className="sub">{t.texto}</p>
      {error && <p className="error-campo" role="alert">{error}</p>}
      <div className={s.exitoAcciones}>
        {t.reintentar && pedido && (
          <button type="button" className="btn btn-accion" onClick={() => irAPagar(pedido).catch((e) => setError(e.message))}>Intentar pagar otra vez</button>
        )}
        <a className="btn btn-fantasma" href={`https://wa.me/${SITIO.whatsapp}?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
        <Link href="/cuenta/pedidos" className="btn btn-fantasma">Ver mis pedidos</Link>
      </div>
    </div>
  );
}
