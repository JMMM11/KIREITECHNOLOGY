// Fotos en 2.5D con mapa de profundidad (gris: blanco = cerca). Cada píxel se corre según su profundidad hacia donde
// apunta el mouse, así el producto parece girar un poco. Sin mouse da vueltas suaves solo.
// WebGL puro (un cuadro y un shader): la portada no necesita cargar three. Se importa bajo demanda.
const ASPECTO = 1376 / 768;   // medida de las fotos de public/hero/

const VERT = `attribute vec2 p; varying vec2 uv;
void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `precision highp float;
uniform sampler2D fotoA, profA, fotoB, profB;
uniform vec2 lienzo, encuadre, mira;
uniform float mezcla, t;
varying vec2 uv;

// Igual que object-fit: cover + object-position (encuadre), para coincidir con la foto fija de respaldo.
vec2 cubrir(vec2 u) {
  float a = lienzo.x / lienzo.y;
  vec2 e = a > ${ASPECTO.toFixed(4)} ? vec2(1.0, ${ASPECTO.toFixed(4)} / a) : vec2(a / ${ASPECTO.toFixed(4)}, 1.0);
  return u * e + (1.0 - e) * encuadre;
}
float prof(sampler2D m, vec2 u) { return texture2D(m, clamp(u, 0.001, 0.999)).r; }

vec3 capa(sampler2D foto, sampler2D mapa, vec2 base) {
  base.y += sin(t * 1.6) * 0.004 * prof(mapa, base);   // el producto flota apenas
  vec2 corre = mira * 0.045, s = base;
  for (int i = 0; i < 8; i++) s = base - corre * (prof(mapa, s) - 0.35);
  vec3 c = texture2D(foto, clamp(s, 0.001, 0.999)).rgb;
  // Brillo que recorre las curvas: normal sacada de la pendiente del mapa.
  float d = prof(mapa, s);
  vec3 n = normalize(vec3((d - prof(mapa, s + vec2(0.004, 0.0))) * 6.0, (d - prof(mapa, s + vec2(0.0, 0.004))) * 6.0, 0.35));
  vec3 luz = normalize(vec3(mira * 1.4 + vec2(0.3, 0.4), 1.0));
  return c + vec3(0.55, 0.32, 0.95) * pow(max(dot(n, luz), 0.0), 20.0) * d * 0.22;
}

void main() {
  vec2 base = cubrir(uv);
  vec3 a = capa(fotoA, profA, base);
  if (mezcla <= 0.0) { gl_FragColor = vec4(a, 1.0); return; }
  vec3 b = capa(fotoB, profB, base);
  // Lo cercano de la foto nueva aparece primero; el fondo después.
  float k = smoothstep(0.0, 1.0, clamp(mezcla * 1.6 - (1.0 - prof(profB, base)) * 0.6, 0.0, 1.0));
  gl_FragColor = vec4(mix(a, b, k), 1.0);
}`;

function cargar(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

export async function crearProfundidad(canvas, diapos, { quieto = false, movil } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('Sin WebGL');

  const shader = (tipo, codigo) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, codigo); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  const u = Object.fromEntries(['fotoA', 'profA', 'fotoB', 'profB', 'lienzo', 'encuadre', 'mira', 'mezcla', 't'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  ['fotoA', 'profA', 'fotoB', 'profB'].forEach((n, i) => gl.uniform1i(u[n], i));
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  // Texturas de cada diapositiva: la primera se espera, las demás se cargan cuando se piden.
  const texturas = diapos.map(() => null);
  const textura = (img) => {
    const tx = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    // Medidas que no son potencia de 2: WebGL 1 solo las acepta sin mipmaps y sin repetir.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tx;
  };
  const pedir = (i) => (texturas[i] ??= Promise.all([cargar(diapos[i].foto), cargar(diapos[i].prof)]).then((imgs) => imgs.map(textura)));
  const poner = (unidad, [foto, mapa]) => {
    gl.activeTexture(gl.TEXTURE0 + unidad); gl.bindTexture(gl.TEXTURE_2D, foto);
    gl.activeTexture(gl.TEXTURE1 + unidad); gl.bindTexture(gl.TEXTURE_2D, mapa);
  };

  let actual = await pedir(0), siguiente = null;
  poner(0, actual);

  let id = 0, t0 = performance.now(), ultimo = 0, mezcla = 0, pedido = 0;
  const mira = { x: 0, y: 0 }, objetivo = { x: 0, y: 0, mouse: false };

  const medir = () => {
    const r = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * r);
    canvas.height = Math.round(canvas.clientHeight * r);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.lienzo, canvas.width, canvas.height);
    gl.uniform2f(u.encuadre, movil?.() ? 0.9 : 0.5, 0.5);
  };
  const dibujar = (t) => {
    gl.uniform1f(u.t, t);
    gl.uniform2f(u.mira, mira.x, mira.y);
    gl.uniform1f(u.mezcla, mezcla);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const cuadro = (ahora) => {
    const t = (ahora - t0) / 1000, dt = Math.min((ahora - (ultimo || ahora)) / 1000, 0.05);
    ultimo = ahora;
    // Sin mouse encima: vuelta suave en óvalo, como una cámara que rodea el producto.
    const gx = objetivo.mouse ? objetivo.x : Math.sin(t * 0.9) * 0.55;
    const gy = objetivo.mouse ? objetivo.y : Math.cos(t * 0.65) * 0.45;
    mira.x += (gx - mira.x) * 0.06;
    mira.y += (gy - mira.y) * 0.06;
    if (siguiente) {
      mezcla = Math.min(mezcla + dt / 1.1, 1);
      if (mezcla === 1) { actual = siguiente; siguiente = null; mezcla = 0; poner(0, actual); }
    }
    dibujar(t);
    id = requestAnimationFrame(cuadro);
  };

  const obs = new ResizeObserver(() => { medir(); if (!id) dibujar(0); });
  obs.observe(canvas);
  medir(); dibujar(0);

  return {
    // Pasa a la diapositiva i con un fundido por profundidad (o de golpe si no hay movimiento).
    async mostrar(i) {
      const n = ++pedido, tx = await pedir(i);
      if (n !== pedido) return;   // ya pidieron otra mientras esta cargaba
      if (siguiente) { actual = siguiente; poner(0, actual); }
      if (quieto) { actual = tx; siguiente = null; mezcla = 0; poner(0, actual); dibujar(0); return; }
      siguiente = tx; mezcla = 0; poner(2, siguiente);
    },
    // x, y de -1 a 1 (y hacia arriba). null: suelta y vuelve a girar solo.
    apuntar(x, y) {
      if (x == null) objetivo.mouse = false;
      else Object.assign(objetivo, { x, y, mouse: true });
    },
    arrancar() { if (!quieto && !id) { ultimo = 0; id = requestAnimationFrame(cuadro); } },
    parar() { cancelAnimationFrame(id); id = 0; },
    destruir() {
      cancelAnimationFrame(id); id = 0; obs.disconnect();
      // No perder el contexto: el mismo <canvas> se vuelve a usar si React lo monta otra vez.
      texturas.forEach((x) => x?.then((par) => par.forEach((tx) => gl.deleteTexture(tx))));
      gl.deleteProgram(prog);
    },
  };
}
