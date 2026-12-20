// Firestore por REST con la cuenta de servicio (ignora las reglas: solo este servidor marca un pedido como pagado).
const enc = (o) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

let cache = null;   // token de acceso, dura 1 hora; se reusa mientras viva el Worker

async function token(cuenta) {
  if (cache && cache.vence > Date.now() + 60_000) return cache.valor;
  const ahora = Math.floor(Date.now() / 1000);
  const datos = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({
    iss: cuenta.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600,
  })}`;
  const der = Uint8Array.from(atob(cuenta.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const llave = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const jwt = `${datos}.${b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', llave, new TextEncoder().encode(datos)))}`;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  if (!r.ok) throw new Error(`Token de Google: ${r.status}`);
  const j = await r.json();
  cache = { valor: j.access_token, vence: Date.now() + j.expires_in * 1000 };
  return cache.valor;
}

const valor = (v) => v?.stringValue ?? (v?.integerValue != null ? Number(v.integerValue) : v?.booleanValue ?? null);

export function base(env) {
  const cuenta = JSON.parse(env.CUENTA_SERVICIO);
  const raiz = `projects/${env.PROYECTO}/databases/(default)/documents`;
  const api = `https://firestore.googleapis.com/v1/${raiz}`;
  const pedir = async (url, init = {}) => fetch(url, { ...init, headers: { authorization: `Bearer ${await token(cuenta)}`, 'content-type': 'application/json' } });
  return {
    // Solo los campos que usa el pago.
    async pedido(id) {
      if (!/^KT-\d{1,9}$/.test(id)) return null;
      const r = await pedir(`${api}/pedidos/${id}`);
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Leer pedido: ${r.status}`);
      const f = (await r.json()).fields ?? {};
      return { id, pago: valor(f.pago), pagoEstado: valor(f.pagoEstado), estado: valor(f.estado), totalCentavos: valor(f.totalCentavos) };
    },
    // Cambia pagoEstado y deja la constancia en el historial, como lo hace el panel (cambiarPedido).
    async marcarPago(pedido, pagoEstado, r) {
      const nombre = `${raiz}/pedidos/${pedido.id}`;
      const res = await pedir(`https://firestore.googleapis.com/v1/projects/${env.PROYECTO}/databases/(default)/documents:commit`, {
        method: 'POST',
        body: JSON.stringify({ writes: [{
          update: { name: nombre, fields: {
            pagoEstado: { stringValue: pagoEstado },
            pagoTarjeta: { mapValue: { fields: {
              decision: { stringValue: String(r.decision ?? '') },
              transaccion: { stringValue: String(r.transaction_id ?? '') },
              codigo: { stringValue: String(r.reason_code ?? '') },
            } } },
          } },
          updateMask: { fieldPaths: ['pagoEstado', 'pagoTarjeta'] },
          updateTransforms: [
            { fieldPath: 'actualizadoEn', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'historial', appendMissingElements: { values: [{ mapValue: { fields: {
              estado: { stringValue: pedido.estado }, pagoEstado: { stringValue: pagoEstado },
              en: { timestampValue: new Date().toISOString() }, por: { stringValue: 'banco' },
            } } }] } },
          ],
          currentDocument: { exists: true },
        }] }),
      });
      if (!res.ok) throw new Error(`Guardar pago: ${res.status}`);
    },
  };
}
