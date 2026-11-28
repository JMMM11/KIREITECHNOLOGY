// Analítica de visitas con Cloudflare Web Analytics: sin cookies, sin guardar datos personales ni identificar a la
// persona; solo cuenta visitas por página. Se activa solo con VITE_CF_ANALYTICS_TOKEN (Cloudflare > Web Analytics >
// Add a site > token). Sin token no se descarga nada. Si el navegador pide no ser rastreado, tampoco.
const TOKEN = import.meta.env?.VITE_CF_ANALYTICS_TOKEN;

export const quiereNoSerRastreado = (nav = globalThis.navigator) => nav?.doNotTrack === '1' || nav?.globalPrivacyControl === true;

export function iniciarAnalitica() {
  if (!TOKEN || quiereNoSerRastreado() || document.querySelector('script[data-cf-beacon]')) return;
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  // spa: cuenta también las páginas que se abren sin recargar (la tienda es una sola página).
  s.dataset.cfBeacon = JSON.stringify({ token: TOKEN, spa: true });
  document.head.append(s);
}
