// Escena three de los dos teléfonos de la portada: se importa bajo demanda. Animación automática, como el frasco de Aroma:
// los teléfonos suben, flotan a destiempo, una luz los rodea y mueve los reflejos, y se inclinan un poco hacia el puntero.
// Pantallas dibujadas en un lienzo: una con el logo de Kirei encendido y la otra con el producto estrella, la bocina Pokémon (datos de bocina-gengar en productos.js),
// cuyas fotos pasan solas encima de la pantalla (capas 3D: no se redibuja el lienzo en cada cuadro).
import {
  ACESFilmicToneMapping, CanvasTexture, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera,
  PMREMGenerator, PointLight, Scene, Shape, ShapeGeometry, SRGBColorSpace, WebGLRenderer, BoxGeometry, ExtrudeGeometry, Texture, AdditiveBlending,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const RUTA = import.meta.env.BASE_URL;
const suave = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
const cargar = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

// Medidas del teléfono (unidades libres): 9 x 19,2 como un iPhone.
const ANCHO = 0.9, ALTO = 1.92, GRUESO = 0.09, RADIO = 0.13, BORDE = 0.035;
// Pantalla visible y tarjeta de fotos del Gengar (cuadrada, un poco arriba del centro), en las mismas unidades.
const PANT_W = ANCHO - BORDE * 2 - 0.03, PANT_H = ALTO - BORDE * 2 - 0.03;
const TARJETA = { lado: 0.62, y: 0.07 };

function contorno(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function rectRedondo(w, h, r) {
  const x = -w / 2, y = -h / 2, g = new ShapeGeometry(contorno(w, h, r), 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);   // la textura cubre la pantalla entera
  return g;
}

// Pantallas: se dibujan en 900 x 1920 y se guardan al doble (1800 x 3840) para que el texto salga nítido.
const K = 2;
function lienzo() { const c = document.createElement('canvas'); c.width = 900 * K; c.height = 1920 * K; const x = c.getContext('2d'); x.scale(K, K); return [c, x]; }
// Pantallas: Se dibujan de una vez y se actualizan cuando llegan las imágenes.
function pantallaLogo(logo) {
  const [c, x] = lienzo();
  x.fillStyle = '#071524'; x.fillRect(0, 0, 900, 1920);
  const g = x.createRadialGradient(450, 900, 30, 450, 900, 700); g.addColorStop(0, 'rgb(247 147 30 / 0.35)'); g.addColorStop(1, 'rgb(247 147 30 / 0)');
  x.fillStyle = g; x.fillRect(0, 0, 900, 1920);
  if (logo) x.drawImage(logo, 450 - 390, 780, 780, 186);
  x.fillStyle = '#F7931E'; x.textAlign = 'center'; x.font = '600 46px Poppins, sans-serif'; x.fillText('Tecnología · Reparaciones', 450, 1080);
  x.fillStyle = '#B7C4D3'; x.font = '400 40px Poppins, sans-serif'; x.fillText('Aroma · Anime', 450, 1145);
  x.fillStyle = 'rgb(255 255 255 / 0.5)'; x.beginPath(); x.roundRect(330, 1850, 240, 12, 6); x.fill();
  return c;
}
function pantallaGengar(icono) {
  const [c, x] = lienzo();
  const fondo = x.createLinearGradient(0, 0, 0, 1920); fondo.addColorStop(0, '#0B1F33'); fondo.addColorStop(1, '#071524');
  x.fillStyle = fondo; x.fillRect(0, 0, 900, 1920);
  const cy = (0.5 - TARJETA.y / PANT_H) * 1920, lx = (TARJETA.lado / PANT_W) * 900, ly = (TARJETA.lado / PANT_H) * 1920;
  const luz = x.createRadialGradient(450, cy, 40, 450, cy, 640); luz.addColorStop(0, 'rgb(247 147 30 / 0.3)'); luz.addColorStop(1, 'rgb(247 147 30 / 0)');
  x.fillStyle = luz; x.fillRect(0, 0, 900, 1920);
  if (icono) x.drawImage(icono, 70, 150, 34, 64);
  x.strokeStyle = 'rgb(255 255 255 / 0.85)'; x.lineWidth = 6; x.beginPath(); x.roundRect(770, 160, 56, 56, 10); x.stroke();
  x.textAlign = 'center';
  x.fillStyle = '#F7931E'; x.font = '600 34px Poppins, sans-serif'; x.letterSpacing = '6px'; x.fillText('PRODUCTO ESTRELLA', 450, 290); x.letterSpacing = '0px';
  x.fillStyle = '#FFFFFF'; x.font = '600 80px Poppins, sans-serif'; x.fillText('Bocina Pokémon', 450, 392);
  x.fillStyle = '#F7931E'; x.font = '600 80px Poppins, sans-serif'; x.fillText('Vulpix y Gengar', 450, 492);
  // Marco de la tarjeta: las fotos van encima, en 3D.
  x.fillStyle = '#0B1F33'; x.strokeStyle = 'rgb(247 147 30 / 0.55)'; x.lineWidth = 5;
  x.beginPath(); x.roundRect(450 - lx / 2 - 9, cy - ly / 2 - 9, lx + 18, ly + 18, 54); x.fill(); x.stroke();
  const bajo = cy + ly / 2;
  x.fillStyle = '#FFFFFF'; x.font = '600 50px Poppins, sans-serif'; x.fillText('Bocina Bluetooth', 450, bajo + 104);
  x.fillStyle = '#B7C4D3'; x.font = '400 36px Poppins, sans-serif'; x.fillText('5 W · Bluetooth 5.4 · 6 h', 450, bajo + 164);
  x.fillStyle = '#F7931E'; x.beginPath(); x.roundRect(90, bajo + 222, 720, 120, 60); x.fill();
  x.fillStyle = '#111111'; x.font = '600 48px Poppins, sans-serif'; x.fillText('Ver bocina', 450, bajo + 299);
  x.fillStyle = 'rgb(255 255 255 / 0.5)'; x.beginPath(); x.roundRect(330, 1850, 240, 12, 6); x.fill();
  return c;
}

// Banda de luz diagonal (transparente en los bordes): cruza la tarjeta moviendo su desplazamiento.
function destello() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 256, 256, 0);
  g.addColorStop(0.38, 'rgb(255 255 255 / 0)'); g.addColorStop(0.5, 'rgb(255 255 255 / 0.32)'); g.addColorStop(0.62, 'rgb(255 255 255 / 0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

// Galería del Gengar sobre la tarjeta: cada foto entra con fundido, se acerca despacio y la cruza un destello.
function galeria(g, imgs) {
  const texs = imgs.filter(Boolean).map((i) => { const t = new Texture(i); t.colorSpace = SRGBColorSpace; t.anisotropy = 16; t.needsUpdate = true; return t; });
  if (!texs.length) return { animar() {}, texs };
  const geo = rectRedondo(TARJETA.lado, TARJETA.lado, 0.05);
  const capa = (orden, map) => {
    const m = new Mesh(geo, new MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }));
    m.position.set(0, TARJETA.y, GRUESO / 2 + 0.0035 + orden * 0.0003); m.renderOrder = 3 + orden; g.add(m); return m;
  };
  const abajo = capa(0, texs[0]), arriba = capa(1, texs[0]), luz = capa(2, destello());
  luz.material.blending = AdditiveBlending;
  const zoom = (t, k) => { const r = 1 / (1 + 0.12 * k); t.repeat.set(r, r); t.offset.set((1 - r) / 2, (1 - r) / 2); };
  const D = 3.6;   // segundos por foto
  return {
    texs: [...texs, luz.material.map],
    animar(t) {
      const n = texs.length, i = Math.floor(t / D), k = (t % D) / D;
      const actual = texs[i % n], antes = texs[(i + n - 1) % n];
      arriba.material.map = actual; abajo.material.map = antes;
      if (antes !== actual) zoom(antes, 1);
      zoom(actual, k);
      arriba.material.opacity = i === 0 ? 1 : suave(k / 0.22);
      luz.material.map.offset.x = 1.25 - 2.5 * suave((k - 0.3) / 0.45);
    },
  };
}

function telefono(lienzo, materiales) {
  const g = new Group();
  // Cuerpo: el contorno redondeado del teléfono extruido, con bisel en los cantos (marco de titanio).
  const cuerpo = new ExtrudeGeometry(contorno(ANCHO, ALTO, RADIO), { depth: GRUESO - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 5, curveSegments: 24 });
  cuerpo.translate(0, 0, -(GRUESO - 0.04) / 2); g.add(new Mesh(cuerpo, materiales.marco));
  const vidrio = new Mesh(rectRedondo(ANCHO - BORDE * 2, ALTO - BORDE * 2, RADIO - BORDE), materiales.negro);
  vidrio.position.z = GRUESO / 2 + 0.0015; g.add(vidrio);
  const tex = new CanvasTexture(lienzo); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 16;   // three lo limita al máximo de la tarjeta gráfica
  const pantalla = new Mesh(rectRedondo(ANCHO - BORDE * 2 - 0.03, ALTO - BORDE * 2 - 0.03, RADIO - BORDE - 0.01), new MeshBasicMaterial({ map: tex, toneMapped: false }));
  pantalla.position.z = GRUESO / 2 + 0.003; g.add(pantalla);
  const brillo = new Mesh(rectRedondo(ANCHO - BORDE * 2, ALTO - BORDE * 2, RADIO - BORDE), materiales.cristal);   // reflejos sobre la pantalla
  brillo.position.z = GRUESO / 2 + 0.005; g.add(brillo);
  const isla = new Mesh(rectRedondo(0.26, 0.075, 0.0375), materiales.negro);
  isla.position.set(0, ALTO / 2 - 0.12, GRUESO / 2 + 0.006); g.add(isla);
  for (const [lado, y, h] of [[1, 0.35, 0.22], [-1, 0.42, 0.14], [-1, 0.22, 0.14]]) {   // encendido a la derecha, volumen a la izquierda
    const b = new Mesh(new BoxGeometry(0.012, h, 0.04), materiales.marco); b.position.set(lado * (ANCHO / 2 + 0.004), y, 0); g.add(b);
  }
  return { g, tex };
}

export async function crearTelefonos(contenedor, { quieto = false, fotos = [] } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  contenedor.appendChild(renderer.domElement);

  const escena = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  escena.environment = entorno; escena.environmentIntensity = 1;
  const clave = new DirectionalLight('#FFF1E0', 2); clave.position.set(2, 3, 4);
  const naranja = new PointLight('#F7931E', 5, 6, 1.6);
  escena.add(clave, naranja);

  const materiales = {
    marco: new MeshPhysicalMaterial({ color: '#3A4350', metalness: 1, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.3 }),   // titanio
    negro: new MeshPhysicalMaterial({ color: '#050709', roughness: 0.2, clearcoat: 1 }),
    cristal: new MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.05, transparent: true, opacity: 0.06, clearcoat: 1, envMapIntensity: 2, depthWrite: false }),
  };
  // Las letras de las pantallas usan Poppins: se espera a que cargue para no dibujar con otra fuente.
  const fuentes = Promise.all(['400 40px Poppins', '600 40px Poppins'].map((f) => document.fonts.load(f))).catch(() => {});
  const [logo, icono, imgsGengar] = await Promise.all([cargar(`${RUTA}marca/kirei-logo-fondo-oscuro.svg`), cargar(`${RUTA}marca/kirei-icono-naranja.svg`), Promise.all(fotos.map(cargar)), fuentes]);
  const izq = telefono(pantallaLogo(logo), materiales), der = telefono(pantallaGengar(icono), materiales);
  const gengar = galeria(der.g, imgsGengar);
  const grupoIzq = new Group(), grupoDer = new Group(); grupoIzq.add(izq.g); grupoDer.add(der.g);
  escena.add(grupoIzq, grupoDer);

  const camara = new PerspectiveCamera(28, 1, 0.1, 50);
  const medir = () => {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1;
    renderer.setSize(w, h, false); camara.aspect = w / h;
    camara.position.set(0, 0.1, 5.3 * Math.max(1, 1.15 / camara.aspect)); camara.lookAt(0, 0.08, 0); camara.updateProjectionMatrix();   // encuadre ajustado: sin aire de sobra abajo
  };
  let id = 0;
  const obs = new ResizeObserver(() => { medir(); if (!id) renderer.render(escena, camara); }); obs.observe(contenedor); medir();

  const meta = { x: 0, y: 0 }, giro = { x: 0, y: 0 };
  let t0 = 0, previo = 0, tiempo = 0;
  const pose = (t, dt) => {
    const e1 = suave((t - 0.1) / 1.6), e2 = suave((t - 0.35) / 1.6);
    giro.x += (meta.x - giro.x) * Math.min(1, dt * 3); giro.y += (meta.y - giro.y) * Math.min(1, dt * 3);
    // Izquierdo: más atrás y girado hacia la derecha. Derecho: delante, girado hacia la izquierda. Como la foto de producto.
    grupoIzq.position.set(-0.62, 0.05 - 1.6 * (1 - e1) + Math.sin(t * 1.2 + 1.4) * 0.05 * e1, -0.35);
    grupoIzq.rotation.set(0.1 + giro.y * 0.1, 0.38 - 1.2 * (1 - e1) + Math.sin(t * 0.4) * 0.08 + giro.x * 0.25, 0.12);
    grupoDer.position.set(0.6, 0.18 - 1.6 * (1 - e2) + Math.sin(t * 1.4) * 0.06 * e2, 0.15);
    grupoDer.rotation.set(0.1 + giro.y * 0.1, -0.32 + 1.2 * (1 - e2) + Math.sin(t * 0.45 + 1) * 0.08 + giro.x * 0.25, -0.1);
    naranja.position.set(Math.cos(t * 0.6) * 2.2, Math.sin(t * 0.8) * 1.2, 1.6 + Math.sin(t * 0.6) * 0.8);
    gengar.animar(t);
  };
  const cuadro = (ahora) => {
    id = requestAnimationFrame(cuadro);
    if (!t0) { t0 = ahora - tiempo * 1000; previo = ahora; }
    const dt = Math.min(0.05, (ahora - previo) / 1000); previo = ahora;
    tiempo = (ahora - t0) / 1000;
    pose(tiempo, dt); renderer.render(escena, camara);
  };
  if (quieto) { pose(6, 1); renderer.render(escena, camara); }
  return {
    arrancar() { if (!quieto && !id) { t0 = 0; id = requestAnimationFrame(cuadro); } },
    parar() { cancelAnimationFrame(id); id = 0; },
    puntero(x, y) { meta.x = x; meta.y = y; },
    destruir() {
      cancelAnimationFrame(id); id = 0; obs.disconnect();
      escena.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } });
      Object.values(materiales).forEach((m) => m.dispose()); gengar.texs.forEach((t) => t.dispose());
      entorno.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}

