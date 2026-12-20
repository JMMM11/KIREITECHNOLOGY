// Pago con tarjeta (Botón de Pago de Banco General). El servidor de pagos (carpeta pagos/, Cloudflare Worker) firma el
// pedido; aquí solo se arma el formulario con esos datos y se manda al cliente a la página del banco.
// Sin VITE_PAGOS_URL la opción "Tarjeta" no aparece en el checkout.
export const PAGOS_URL = import.meta.env?.VITE_PAGOS_URL?.replace(/\/$/, '') ?? '';
export const conTarjeta = Boolean(PAGOS_URL);

export async function irAPagar(pedidoId) {
  const r = await fetch(`${PAGOS_URL}/firmar`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pedidoId }),
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok || !datos.url) throw new Error(datos.error || 'No se pudo abrir el pago con tarjeta.');
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = datos.url;
  for (const [nombre, valor] of Object.entries(datos.campos)) {
    const campo = document.createElement('input');
    campo.type = 'hidden';
    campo.name = nombre;
    campo.value = valor;
    form.append(campo);
  }
  document.body.append(form);
  form.submit();
}
