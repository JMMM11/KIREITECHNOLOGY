import { flushSync } from 'react-dom';

// Navegación con View Transitions: la foto de la tarjeta crece hasta la foto grande del producto.
// Solo para enlaces con `transition`; sin soporte del navegador o con "reducir movimiento" navega normal.
export function conTransicion(navegar, destino, opciones) {
  if (!opciones?.transition || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    navegar(destino, opciones);
    return;
  }
  document.startViewTransition(async () => {
    flushSync(() => navegar(destino, opciones));
    await fotoLista();
  });
}

// La página del producto se carga aparte la primera vez: esperamos su foto (máx. 1 s) para que haya a dónde crecer.
// setTimeout y no requestAnimationFrame: durante la transición el navegador no pinta y rAF puede no llegar.
async function fotoLista() {
  const limite = performance.now() + 1000;
  let img;
  while (!(img = document.querySelector('[data-foto-producto] img')) && performance.now() < limite) {
    await new Promise((r) => setTimeout(r, 16));
  }
  if (img) await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
}

// Marca la foto de la tarjeta tocada como la que crece; la foto grande actual (si venimos de otro producto) se desmarca.
export function marcarFoto(foto) {
  document.querySelectorAll('[data-foto-producto]').forEach((el) => { el.style.viewTransitionName = 'none'; });
  if (foto) foto.style.viewTransitionName = 'foto-producto';
}
