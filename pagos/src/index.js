// Servidor de pagos con tarjeta (Cloudflare Worker). Tres rutas:
//   POST /firmar     la web pide los datos firmados de un pedido y manda al cliente a la página del banco.
//   POST /respuesta  el banco devuelve al cliente aquí; se verifica, se guarda y se le manda a la web.
//   POST /aviso      el banco avisa al servidor (aunque el cliente cierre la pestaña). Mismo trabajo que /respuesta.
// La tarjeta se escribe solo en la página del banco: nunca pasa por aquí ni por la web.
import { camposPago, fechaFirma, firmar, leerRespuesta, resultadoPago } from './firma.js';
import { base } from './firestore.js';

const PAGINA = { pruebas: 'https://testsecureacceptance.cybersource.com/pay', produccion: 'https://secureacceptance.cybersource.com/pay' };

function cors(env, origen) {
  const permitidos = [env.SITIO_URL, ...String(env.ORIGENES_EXTRA ?? '').split(',').map((x) => x.trim()).filter(Boolean)];
  return permitidos.includes(origen)
    ? { 'access-control-allow-origin': origen, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', vary: 'origin' }
    : {};
}
const json = (datos, estado, extra = {}) => new Response(JSON.stringify(datos), { status: estado, headers: { 'content-type': 'application/json', ...extra } });

async function firmarPedido(req, env) {
  const h = cors(env, req.headers.get('origin'));
  const { pedidoId } = await req.json().catch(() => ({}));
  const db = base(env);
  const pedido = await db.pedido(String(pedidoId ?? ''));
  // El monto sale del pedido guardado (que las reglas ya validaron), nunca de lo que mande el navegador.
  if (!pedido || pedido.pago !== 'tarjeta') return json({ error: 'Pedido no encontrado' }, 404, h);
  if (pedido.pagoEstado === 'pagado') return json({ error: 'Este pedido ya está pagado' }, 409, h);
  if (pedido.estado === 'cancelado') return json({ error: 'Este pedido está cancelado' }, 409, h);
  const propia = new URL(req.url).origin;
  const campos = camposPago({
    pedidoId: pedido.id, totalCentavos: pedido.totalCentavos, perfil: env.PERFIL_ID, claveAcceso: env.CLAVE_ACCESO,
    locale: env.LOCALE || 'es', urlRespuesta: `${propia}/respuesta`, urlAviso: `${propia}/aviso`,
    uuid: crypto.randomUUID(), fecha: fechaFirma(),
  });
  campos.signature = await firmar(campos, env.CLAVE_SECRETA);
  return json({ url: PAGINA[env.ENTORNO] ?? PAGINA.pruebas, campos }, 200, h);
}

// Verifica la firma y, si corresponde, guarda el pago. Devuelve lo que pasó, para la página de resultado.
async function procesar(req, env) {
  const campos = await leerRespuesta(Object.fromEntries(await req.formData()), env.CLAVE_SECRETA);
  if (!campos) return { pedidoId: '', resultado: 'error' };
  const db = base(env);
  const pedido = await db.pedido(String(campos.req_reference_number ?? ''));
  const nuevo = resultadoPago(campos, pedido);
  if (nuevo) await db.marcarPago(pedido, nuevo, campos);
  const resultado = pedido?.pagoEstado === 'pagado' || nuevo === 'pagado' ? 'pagado'
    : campos.decision === 'DECLINE' ? 'rechazado' : campos.decision === 'CANCEL' ? 'cancelado' : 'revisar';
  return { pedidoId: pedido?.id ?? '', resultado };
}

export default {
  async fetch(req, env) {
    const ruta = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env, req.headers.get('origin')) });
    if (req.method !== 'POST') return new Response('Kirei pagos', { status: 200 });
    try {
      if (ruta === '/firmar') return await firmarPedido(req, env);
      if (ruta === '/aviso') { await procesar(req, env); return new Response('ok'); }
      if (ruta === '/respuesta') {
        const { pedidoId, resultado } = await procesar(req, env);
        const destino = new URL('/pago', env.SITIO_URL);
        destino.searchParams.set('pedido', pedidoId);
        destino.searchParams.set('resultado', resultado);
        return Response.redirect(destino.href, 303);
      }
      return new Response('No existe', { status: 404 });
    } catch (e) {
      console.error(e);
      if (ruta === '/respuesta') return Response.redirect(new URL('/pago?resultado=revisar', env.SITIO_URL).href, 303);
      return json({ error: 'No se pudo procesar el pago' }, 500, cors(env, req.headers.get('origin')));
    }
  },
};
