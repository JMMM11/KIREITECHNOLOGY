// Firma de Secure Acceptance (Cybersource, la pasarela del Botón de Pago de Banco General).
// La firma es HMAC-SHA256 en Base64 de "campo=valor,campo=valor" en el orden de signed_field_names.
// Doc: developer.cybersource.com > Secure Acceptance Hosted Checkout > Security / API Fields.
// Usa solo Web Crypto: corre igual en Cloudflare Workers y en Node (tests/pagos.test.js).

const cod = new TextEncoder();

export function cadenaFirmada(campos) {
  return String(campos.signed_field_names).split(',').map((n) => `${n}=${campos[n] ?? ''}`).join(',');
}

export async function firmar(campos, claveSecreta) {
  const llave = await crypto.subtle.importKey('raw', cod.encode(claveSecreta), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const firma = await crypto.subtle.sign('HMAC', llave, cod.encode(cadenaFirmada(campos)));
  return btoa(String.fromCharCode(...new Uint8Array(firma)));
}

// Comparación en tiempo constante: no revela cuántos caracteres coinciden.
function iguales(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i += 1) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Respuesta del banco: si la firma no cuadra, la doc dice tratarla como falsa y descartarla.
export async function firmaValida(campos, claveSecreta) {
  if (!campos?.signed_field_names || !campos.signature) return false;
  return iguales(await firmar(campos, claveSecreta), campos.signature);
}

// Respuesta del banco lista para usar: null si la firma no vale y, si vale, SOLO los campos que la firma cubre.
// /firmar entrega datos firmados a cualquiera; sin este filtro se les podría añadir "decision=ACCEPT" (CWE-345).
export async function leerRespuesta(campos, claveSecreta) {
  if (!(await firmaValida(campos, claveSecreta))) return null;
  const firmados = new Set(campos.signed_field_names.split(','));
  return Object.fromEntries(Object.entries(campos).filter(([n]) => firmados.has(n)));
}

// signed_date_time: ISO 8601 en UTC sin milisegundos, p. ej. 2026-12-20T15:04:05Z.
export const fechaFirma = (d = new Date()) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');

// Campos del pago de un pedido. Todos van firmados (la doc pide firmar todo menos tarjeta, CVV y la firma).
export function camposPago({ pedidoId, totalCentavos, perfil, claveAcceso, locale, urlRespuesta, urlAviso, uuid, fecha }) {
  if (!Number.isInteger(totalCentavos) || totalCentavos <= 0) throw new Error('Total inválido');
  const campos = {
    access_key: claveAcceso,
    profile_id: perfil,
    transaction_uuid: uuid,
    signed_date_time: fecha,
    locale,
    transaction_type: 'sale',
    reference_number: pedidoId,
    amount: (totalCentavos / 100).toFixed(2),
    currency: 'USD',
    override_custom_receipt_page: urlRespuesta,
    override_backoffice_post_url: urlAviso,
    unsigned_field_names: '',
  };
  campos.signed_field_names = [...Object.keys(campos), 'signed_field_names'].join(',');
  return campos;
}

// Qué hacer con un pago según la respuesta ya verificada y el pedido guardado.
// Devuelve el pagoEstado nuevo o null si no hay que tocar nada.
export function resultadoPago(r, pedido) {
  if (!pedido || pedido.pago !== 'tarjeta' || pedido.pagoEstado === 'pagado') return null;
  const montoBien = r.req_amount === (pedido.totalCentavos / 100).toFixed(2) && r.req_currency === 'USD';
  if (r.decision === 'ACCEPT') return montoBien ? 'pagado' : null;   // pagado por otro monto: lo revisa el dueño
  if (r.decision === 'DECLINE') return 'rechazado';
  return null;   // CANCEL, ERROR o REVIEW: queda pendiente y se puede reintentar
}
