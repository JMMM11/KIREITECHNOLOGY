# Traspaso del proyecto Kirei Technology

Actualizado: 24 dic 2026. Es el punto de partida para cualquier persona o sesión de Claude. Si algo no coincide con el código, manda el código y se corrige este archivo.

Este repositorio es **público**: aquí no van claves, contraseñas ni datos personales.

## A. Qué es

- Tienda en línea en Panamá: tecnología, perfumes (Aroma), zona Anime y reparación de computadoras.
- Web: https://kirie-technology-93481.web.app
- El cliente pide con o sin cuenta; el pedido se guarda en Firestore y se confirma por WhatsApp (+507 6156-0839).

## B. Qué tiene

| Parte | Qué hace |
| --- | --- |
| Inicio | Carrusel de productos recortados sobre un podio, marcas, franja de garantía y entrega |
| Tecnología y Anime | Catálogo, categorías, filtros y página de producto |
| Aroma | Portada con frascos sobre un tronco con musgo, recomendador y perfumes |
| Reparaciones | Flyers del dueño, laptop 3D y citas |
| Producto | Colores, stock, "Sin stock en X", otra opción, aviso por WhatsApp, comentarios y parecidos |
| Carrito y checkout | Datos, entrega y pago en tres pasos; hasta 3 productos distintos por pedido |
| Pagos | Yappy, transferencia, PayPal (solicitud por WhatsApp) y contra entrega. Tarjeta: hecha, apagada |
| Cuenta | Correo o Google, pedidos, favoritos, direcciones, descargar y borrar datos |
| `/admin` | Productos, inventario, pedidos, citas, clientes, comentarios, categorías, costos y configuración (contacto, tarifas, franja, datos y textos legales) |
| Google | Sitemap, datos estructurados y feed de Merchant Center, rehechos cada día |
| `pagos/` | Servidor de tarjeta en Cloudflare Workers (`kireitechnology`), sin claves del banco |
| `VIDEO DE WEB/` | Video horizontal y video vertical de lanzamiento |

**Tecnología:** React 19, Vite, wouter, motion y three; Firebase (Auth, Firestore, Hosting, plan gratis); Cloudinary para las fotos del panel; GitHub Actions para probar y publicar.

**Documentos:** `KIREI.md` (guía técnica y comandos), `ARQUITECTURA.md`, `OPERACION.md` (día a día), `SEGURIDAD.md`, `DESARROLLO-SEGURO.md`, `PAGOS-TARJETA.md`, `PENDIENTES.md`, `ESTADOS.md`, `AUDITORIA.md`, `video/`.

## C. Reglas

**Trabajo con el dueño**
- Español simple, corto y en viñetas.
- El dueño hace el commit y el push. Cada pedido termina con `git add`, `commit` y `push` listos para pegar.
- Lo que el dueño deba hacer va en el chat, paso a paso, y también en `PENDIENTES.md`.
- Trabajar sin pedir permiso a cada rato; el dueño revisa al final.
- Los `.md` van en `docs/` y se mantienen al día. En la raíz solo `README.md`, `SECURITY.md` y `CLAUDE.md`, porque GitHub y Claude los buscan ahí.

**Seguridad (obligatorio siempre)**
- Cumplir `DESARROLLO-SEGURO.md` (ISO/IEC 27001 control 8.28 e ISO/IEC 5055).
- Claves solo en GitHub Secrets o Cloudflare. Los datos del Aviso de Operación solo en `/admin`.
- No escribir en la base de datos publicada sin que el dueño lo pida.

**Contenido**
- No inventar precios, datos técnicos, bancarios ni legales.
- Sin ubicación física: es una tienda en línea.
- Un solo WhatsApp en toda la web.
- Quien administra la tienda no debe tocar código: lo que cambia seguido se edita en `/admin`.
- Los productos de personajes se quedan; no volver a preguntar.

**Diseño**
- Marca: marino `#0B1F33`, naranja `#F7931E`, Poppins.
- Fotos en buena calidad, sin copias borrosas.
- Animaciones fluidas y sutiles, con respeto a "reducir movimiento".
- En Aroma nada sigue al mouse, solo sale el musgo. En el celular el musgo ya viene puesto y se usa el giroscopio.

## D. Qué ha pedido el dueño

Resumen de la conversación desde el 28 nov 2026, sin claves ni datos personales.

| Fecha | Pedido | Estado |
| --- | --- | --- |
| 28 nov | Catálogo solo con los productos, precios y fotos que envió | Hecho; faltan algunos precios y fotos |
| 28 nov | Fotos en buena calidad y borrar las malas | Hecho |
| 28 nov | Quitar "últimas unidades" de la cuadrícula; ojito para ver la contraseña | Hecho |
| 28 nov | Pruebas y publicación automáticas (CI/CD) | Hecho |
| 28 nov | Implementación completa: pagos, entregas, panel, cuentas, legales | Hecho |
| 1 dic | Documentación y logo en varios tamaños | Hecho |
| 2 dic | Página de devoluciones y garantía; SEO y Google | Hecho |
| 2 dic | Contexto completo del proyecto para no perderlo | Hecho (`KIREI.md` y este archivo) |
| 7 dic | Carrusel de productos en la portada, con vida y fluido | Hecho tras varias vueltas |
| 8 dic | Un solo WhatsApp en toda la web | Hecho |
| 8 dic | Subir fotos desde el panel sin perder calidad | Hecho (Cloudinary) |
| 8 dic | Sin ubicación; lista de tareas manuales con pasos | Hecho (`PENDIENTES.md`) |
| 8 dic | Portada de Aroma con dos perfumes, tronco y musgo | Hecho |
| 8 dic | Barra de desplazamiento con los colores de la marca, sin barra de progreso | Hecho |
| 8 dic | Carrusel más rápido | Hecho (4 s) |
| 9 dic | Video de la web y video vertical con voz femenina, "Technology" con K | Hecho |
| 9 dic | Login con Google; quitar Apple | Apple quitado; Google espera al dueño |
| 9 dic | Guion en `.md` y documentos en una sola carpeta | Hecho |
| 15 dic | Fotos nuevas de Reparaciones en la web y README nuevo | Hecho |
| 15 dic | Arreglar la publicación caída (Firebase sin espacio) | Hecho |
| 15 dic | Investigar Stripe, PayPal y Yappy en Panamá | Hecho; Yappy directo sin programar |
| 15 dic | Borrar duplicados | Hecho |
| 20 dic | Pago con tarjeta, servidor gratis sin tarjeta | Hecho y apagado; falta Banco General |
| 22 dic | Perfumes apoyados en el tronco, luz, musgo y giroscopio en el celular | Hecho |
| 22 dic | Costo de entrega visible en el carrito | Hecho |
| 22 dic | La foto crece al abrir un producto, también en Aroma | Hecho |
| 22 dic | Editar franja, tarifas y textos legales desde el panel | Hecho; faltan los datos del dueño |
| 22 dic | PayPal con logo; quitar Nintendo de las marcas | Hecho |
| 24 dic | "Sin stock" claro, con otra opción y aviso | Hecho; el aviso automático necesita WhatsApp Business de pago |
| 24 dic | Cumplir ISO 27001 8.28 e ISO 5055 siempre | Revisado, corregido y exigido en el CI; lo que falta está en `DESARROLLO-SEGURO.md` |
| 24 dic | Este traspaso completo | Hecho |

## E. Qué falta

Pasos en `PENDIENTES.md`. Lo más importante:

1. Cambiar la contraseña del admin y rotar la llave de la cuenta de servicio.
2. Variable `VITE_FIREBASE_AUTH_DOMAIN` y activar Google.
3. En `/admin > Configuración`: responsable, RUC, DV, Aviso de Operación, correo, Yappy y los `[Pendiente]` de los textos legales.
4. Garantía: la franja dice "1 semana" y Ayuda y Devoluciones dicen "30 días". Elegir una.
5. Claves de Banco General para encender la tarjeta.

---

# Historial técnico

Notas por fecha: decisiones, medidas y lo que se descartó. Las secciones 1 a 6 son del cambio de portada (7 y 8 dic).

## 1. Objetivo

Cambiar la portada de los "teléfonos 3D" (al dueño le parecía complicada) por un carrusel de productos estilo vitrina, con vida y buena calidad.

- Referencia final del dueño: landing "HEADPHONE":
  - producto sin fondo sobre un podio que brilla;
  - palabra gigante detrás;
  - precio y puntos de color a la izquierda;
  - nombre, contador "01/02" y flechas a la derecha.
- Productos: audífonos Pokémon Gengar (B/. 60.00) y bocina Pokémon Gengar/Vulpix (B/. 61.75).

## 2. Cómo va todo

**Quinta vuelta (8 dic 2026):**

- El dueño pidió quitar del hero, en los dos productos:
  - la línea "Kirei Technology · Tecnología sin complicarte en Panamá" (sigue como h1 oculto, por SEO y lectores de pantalla);
  - el precio y los puntos de color;
  - la etiqueta ("Bocina Bluetooth · Edición Pokémon");
  - las flechas y las barras.
- Ahora pasa sola cada 4 s, también con movimiento reducido; si no, el segundo producto no se podría ver.
- **Podio 3D:**
  - Lo pidió el dueño porque "estaba muy plano".
  - `scripts/modelo3d/podio.py` en Blender 5.3 sin ventana (`blender -b -P ...`): dos escalones oscuros con capa brillante, tapa de vidrio morado y aros de luz morada. Fondo transparente, 1840 x 680.
  - Escribe `src/data/heroPodio.json` con la posición de la tapa; el producto se apoya ahí por CSS.
  - El halo y el aro que late siguen en CSS con el tono.
- **Blender MCP:** el complemento no conecta (Blender cerrado o sin el add-on). Se usó el Blender instalado por línea de comandos.
- **Ojo:** en la web, el teléfono del encabezado cambia a "+507 6156 0839" (sin guion) después de cargar. Es el valor guardado en /admin > Configuración (Firestore), que manda sobre el código. Lo corrige el dueño (paso 7 de `PENDIENTES.md`).
- **Pruebas:** 73/73 y 18/18 con `--workers=1`. En paralelo, algunas fallan al azar por tiempo de espera en esta compu; no es del hero.

**Después del hero (8 dic 2026):**

- **WhatsApp único:** toda la web, incluida Aroma, usa +507 6156-0839. Se borraron `telefonoAroma` y `whatsappAroma` de `src/data/sitio.js`, y la tarjeta "WhatsApp de perfumes" de Contacto.
- **Fotos desde el panel (Cloudinary):**
  - El dueño creó el preset sin firma `kirei_productos` y ya está en `.env.local`.
  - Se borró el preset viejo `kirei-productos`, que no tenía "Disallow public ID".
  - El panel acepta solo JPG, PNG o WebP de hasta 10 MB.
  - Las fotos se muestran hasta 2400 px con `q_auto:best`.
- **Portada de Aroma nueva:** el dueño dijo que el frasco 3D en vivo "aparece ahí todo raro". Pidió algo como la referencia "Signature Scent": fondo naranja, "PERFUMES" detrás, frascos sobre un tronco, y el musgo del proyecto PLanta que sale al pasar el mouse.
  - Se quitó three de Aroma: se borraron `escenaFrasco.js` y `public/aroma/frasco.webp`. `frasco.glb` pasó a `scripts/modelo3d/` (ya no se sirve).
  - El tronco es el de PLanta (`log-bare.webp` y `log-moss.webp`, que el zip cargaba desde assets.uberdesigner.ai). Se bajaron a `Productos/hero aroma/`. Un tronco hecho en Blender no le gustó al dueño ("q feo"); se descartó.
  - Frascos: el de Kirei (ámbar) y uno redondo rosado, los dos con etiqueta Kirei (el dueño: "no tiene sentido q uno si tenga y otro no").
  - Sin pasar el mouse no hay musgo; tampoco pasada automática al cargar (lo pidió el dueño).
  - Se quitaron de la portada "Una primera impresión inesperada.", "Perfumería Kirei" y el enlace "Pedidos: ..." (el dueño: "eso está de más").
  - El dueño dejó en la raíz otro tronco plano (con y sin luz naranja); se movió a `Productos/hero aroma/` sin usar y se borró el 14 dic 2026.
  - `PLanta.zip` se borró.
  - En pantallas anchas la escena se limita por el alto de la pantalla (si no, los frascos se cortaban arriba). En iPhone los frascos salían borrosos: Safari no mezcla el `blur` de la entrada con el `drop-shadow`; las entradas ya no usan blur.
- **Pendientes del dueño:** se reordenaron en `KIREI.md`. Merchant Center, el asesor legal, los trámites y la ubicación quedaron como decididos o fuera de la lista.

**Cuarta vuelta (actual).** El dueño dijo del 2.5D con mapa de profundidad: "tan raros todo mal", "tiene q ser mejor". Pidió: "quítale el fondo a las imágenes, métele mejores cosas", con la referencia HEADPHONE.

- **Fotos sin fondo:**
  - Recortes de Magnific, en plan gratis (sí funciona ahí).
  - `scripts/hero-piezas.py` corta cada producto en piezas sueltas:
    - audífonos: auricular derecho, auricular izquierdo y estuche;
    - bocina: Gengar y Vulpix.
  - El script escribe la posición de cada pieza en `src/data/heroPiezas.json`, con `cerca` sacado del mapa de profundidad.
- **Escena, solo CSS y sin WebGL:**
  - Podio con tapa elíptica que brilla con el tono de la diapositiva, más un anillo que late.
  - Aura del color detrás y chispas que suben.
  - Palabra gigante detrás (GENGAR / POKÉMON): las letras suben una por una y se mece despacio.
  - Cada pieza flota a su propio ritmo y sigue al mouse según su cercanía (paralaje con un giro 3D leve).
  - Un reflejo barre cada pieza, recortado a su silueta. La sombra sobre el podio respira con el vaivén.
  - Cambio de diapositiva:
    - las piezas que salen se desenfocan y se desvanecen;
    - las nuevas suben escalonadas con rebote;
    - el color de todo cambia con transición (`@property --tono`).
- **Info:**
  - Izquierda: precio grande, puntos de color (de `variantes[].muestra` del producto), frase, cifras y "Ver producto".
  - Derecha: etiqueta, nombre del producto, contador 01/02 que rueda, flechas y barras de progreso.
- **Pruebas:** `npm test` 73/73, `npx playwright test` 18/18, build sin errores.
- **Capturas** revisadas a 1440 x 860 y 390 x 844: las dos diapositivas se ven bien.
- **Falta:** el commit y el push del dueño.

**Vueltas anteriores (1 a 3).** Hero con foto 2.5D en WebGL (mapa de profundidad), fotos con upscale en Lupa y efectos de shader. Todo eso quedó reemplazado; ver sección 5.

## 3. Archivos que toca

| Archivo | Qué es |
|---|---|
| `src/components/inicio/HeroKirei.jsx` | El carrusel: estado, pasa solo cada 4 s, pausa con mouse o foco, paralaje del mouse (`--mx`/`--my`), flechas, contador y barras. |
| `src/components/inicio/HeroKirei.module.css` | Todo el diseño y las animaciones. 3 columnas con subgrid; en celular (<900 px) va nombre, producto, info y controles en fila. |
| `src/data/textos.js` | `INICIO.hero`: una entrada por diapositiva (`productoId`, `piezas`, `tono`, `palabra`, `etiqueta`, `frase`, `datos`). |
| `src/data/heroPiezas.json` | Generado por el script: proporción del grupo y, por pieza, posición en % y cercanía. |
| `scripts/hero-piezas.py` | Corta las fotos sin fondo en piezas (numpy y Pillow) y escribe el JSON. |
| `public/hero/<nombre>-<n>.webp` | Las 5 piezas con transparencia, de 1400 px de lado como máximo. |
| `Productos/hero 4k/` | Originales: fotos 4K (Lupa), recortes sin fondo, mapas de profundidad y los 2 HTML de referencia del dueño. |
| `tests/e2e/tienda.spec.js` | La prueba de la portada revisa el h1, la flecha y el enlace al producto. |
| `KIREI.md`, `docs/ARQUITECTURA.md` | Explican el hero nuevo. |

Borrados:

- `escenaProfundidad.js`.
- Las fotos y mapas viejos de `public/hero/`.
- Del hero de teléfonos: `TelefonosHero.*`, `escenaTelefonos.js`, `public/destacado/` y `scripts/fotos-destacado.py`.

## 4. Qué ha cambiado

- La portada no carga three ni WebGL. Son imágenes y CSS, más un bucle corto de requestAnimationFrame que solo corre mientras el mouse se mueve.
- Los datos salen del producto real (`useDatos`, con `productos.js` de respaldo). El nombre, el precio, los colores y el enlace `/producto/<slug o id>` siguen solos a Firestore.
- Las cifras son reales:
  - Bocina: 5 W, 6 h, BT 5.4, 197 g.
  - Audífonos: "Sin cables", "Estuche" y "2 diseños". No hay cifras técnicas en los datos, así que no se inventaron números.
- Accesibilidad:
  - Región "Productos destacados" con diapositivas etiquetadas.
  - Colores leídos con texto oculto.
  - Botones de 44 a 52 px.
  - Pausa con el foco.
  - Con movimiento reducido no pasa solo ni se mueve nada.
- El h1 de la portada es "Kirei Technology · Tecnología sin complicarte en Panamá".

### Revisión visual por sección (390 y 1440 px, Playwright)

- Hero: en celular se ocultan los datos técnicos para que el botón se vea sin bajar.
- Anime (Qué hacemos): la foto se agranda 1.2 para no cortar el logo a la mitad.
- Conceptos: columnas con `minmax(0, …)`; el enlace va alineado a la derecha en computadora.
- Marcas: el título usa el azul de la marca.
- Ícono de pago: `Cash` en vez de `CashCoin`.
- Productos sin precio muestran "Consultar precio" (antes "Precio [pendiente]").
- Contacto y Reparaciones: sin correo de la tienda no se muestra la tarjeta, la línea ni el botón "Enviar cita por correo". Aparecen solos cuando el dueño pone el correo en Configuración.
- Video promocional: `VIDEO DE WEB/Kirei-Technology-web.mp4` (25 s, 1920x1080, capturas reales de la web). Se edita en `VIDEO DE WEB/proyecto` con HyperFrames (`render` vuelve a sacar el MP4). Sin música hasta iniciar sesión en HeyGen.
- Video de lanzamiento vertical: `VIDEO DE WEB/brag-output/brag.mp4` (28 s, 1080x1920). La web real en móvil dentro de un teléfono, narración en español con Kokoro (voz femenina ef_dora, en local; "Technology" escrito "Teknóloyi" para que suene con K) y música propia a 120 BPM (`work/musica.py`, no se sube). Plan y guion en `docs/video/` (`PLAN.md`, `GUION.md`), texto para publicar en `VIDEO DE WEB/brag-output/share-copy.txt`, fuente editable en `composition/`.
- Cuenta: se quitó el botón de Apple (pide Apple Developer de pago). Queda correo y Google. Google falla en la web publicada hasta que el dueño ponga `VITE_FIREBASE_AUTH_DOMAIN` (PENDIENTES 1 y 1.1).
- Las páginas legales siguen diciendo [pendiente] a propósito hasta que el dueño ponga RUC, DV, responsable y correo.

## 5. Qué falló y por qué (DESCARTADO)

- **DESCARTADO:** la foto 2.5D con mapa de profundidad en WebGL (`escenaProfundidad.js`, vueltas 1 a 3).
  - Deformar una foto plana deja halos fantasma, manchas y doble exposición en los bordes.
  - Al dueño le pareció rara. Se cambió por piezas recortadas que se mueven enteras.
- **DESCARTADO:** scipy en `hero-piezas.py`. La política de control de aplicaciones de Windows bloquea sus DLL. Se usa solo numpy y Pillow (relleno por inundación propio).
- **DESCARTADO:** texto con degradado (`background-clip: text`) para la palabra gigante. El revisor de diseño lo marca. Ahora es color sólido con una máscara que lo desvanece hacia abajo.
- **DESCARTADO:** upscale con Magnific (precision y creative). En plan gratis responde "must have Freepik Premium". Se usó Lupa; quedan 20 créditos.
- **DESCARTADO:** medir fps en batería. Todo da ~40 fps, incluso una página vacía. Medir con cargador.
- **DESCARTADO:** medir fps con capturas de pantalla en medio. La captura congela la página unos 1000 ms y parece un tirón.
- **DESCARTADO:** AnimatePresence `mode="wait"` para el texto. Desmonta y monta, así que el texto se desfasa y los controles saltan. Las diapositivas quedan apiladas y cambian con CSS.
- **DESCARTADO:** espacios que no son múltiplos de 8 (`tests/espacios.test.js` exige múltiplos de 8 en padding, margin y gap).
- **DESCARTADO:** Playwright con su Chromium propio, porque no está instalado. Usar `channel: 'chrome'`.
- **DESCARTADO:** `waitUntil: 'networkidle'`. Nunca llega, por las escuchas de Firebase. Usar `'load'`.
- **DESCARTADO:** importar `playwright` desde un script fuera del repo. No resuelve; correr el script dentro del repo con `@playwright/test`.

## 6. Siguiente paso

1. El dueño corre los comandos git (commit y push a main). El deploy publica solo.
2. **Tareas del dueño en GitHub** (dárselas siempre en la respuesta, no solo dejarlas aquí):
   - En Settings > Secrets and variables > Actions > Variables, crear `VITE_CLOUDINARY_CLOUD_NAME` (el valor de `.env.local`) y `VITE_CLOUDINARY_UPLOAD_PRESET` = `kirei_productos`.
   - En Settings > Pages, apagar GitHub Pages.
   - En `/admin > Configuración`, revisar que el teléfono diga +507 6156-0839 y el WhatsApp `50761560839`. Lo guardado ahí manda sobre el código.
3. Revisar en el celular real que se vea fluido. Si va lento en teléfonos viejos, quitar el `filter: blur` de la entrada de `.pieza` en el CSS.
4. Para agregar otro producto al carrusel:
   - Foto sin fondo y su mapa de profundidad en `Productos/hero 4k/` (`Hero <nombre> sin fondo.webp` y `Hero <nombre> profundidad.png`).
   - Agregar el nombre en `scripts/hero-piezas.py` y correr `python scripts/hero-piezas.py`.
   - Una entrada nueva en `INICIO.hero` con `piezas`, `tono`, `palabra` y cifras ciertas.
5. Pendientes generales del dueño: ver "Pendientes del dueño" en `KIREI.md`.
   - Decidido (8 dic 2026): los productos de personajes se quedan en el feed y en el hero; no volver a preguntar.
   - Responsable, RUC, DV y correo: el dueño ya sabe que los tiene pendientes. Se llenan en `/admin > Configuración`.

## 14 dic 2026

- Publicación caída desde el 13 dic: Firebase Hosting sin espacio (plan Spark, 10 GB). Cada publicación pesa ~368 MB (originales PNG de Productos/) y se publica a diario; Firebase guardaba todas las versiones. Arreglo del dueño: Hosting > Configuración de almacenamiento de actualizaciones > 3 versiones. No se quitaron las PNG del build: el feed de Google y og:image apuntan a ellas.
- Reparaciones: los flyers del dueño son la foto de cada pestaña (`reparaciones/flyer-reparacion.jpg`, `flyer-sistema.jpg`), enteros sobre marino (`entera: true` en `servicios.js`). Al de reparación se le quitó la franja de abajo (otro teléfono y dirección en Montelimar).
- README: portada nueva (`docs/capturas/portada.jpg`, fuente en `docs/capturas/fuente/portada.html`) y capturas actuales.
- Pago con tarjeta implementado y apagado: Cloudflare Worker en `pagos/` firma con HMAC-SHA256 (Cybersource Secure Acceptance Hosted Checkout), toma el total de Firestore y marca `pagoEstado` pagado/rechazado al validar la firma de `/respuesta` o `/aviso` (historial `por: 'banco'`). Web: opción "Tarjeta" en checkout, `/pago`, ayuda y pie, solo con `VITE_PAGOS_URL`. Reglas aceptan `pago: 'tarjeta'` pendiente. CSP: connect-src `*.workers.dev`, form-action a Cybersource. Sin desplegar: falta cuenta Cloudflare y credenciales del banco (pasos en `docs/PAGOS-TARJETA.md`). `LOCALE "es"` sin verificar.
- Pagos investigados: Stripe no opera en Panamá; PayPal Business sí (~5.4% + fijo); Yappy tiene botón de pago para comercios vía Banco General (comisión no publicada).

## 22 dic 2026
- Portada de Aroma: los frascos ya se apoyan en el tronco. El rosa bajó dentro del hueco (`--y` 44% → 48.6%) y el Kirei un poco (34% → 35.2%).
  - Capas en `PortadaAroma.jsx`: tronco y musgo, frascos, `.frente` (una copia del tronco recortada con `clip-path` por el borde de la madera, para que tape la base) y encima `.sombras` (multiply) y `.luz` (screen), las dos recortadas a la silueta del tronco con `mask-image`.
  - El musgo se copia también al lienzo de `.frente` (`pintarMusgo(lienzo, copia, foto)`), así no queda un parche sin musgo delante del frasco.
  - El polígono de `.frente` está medido sobre `tronco.webp`: si se cambia el tronco o la posición de un frasco, hay que volver a medirlo.
- Carrito: debajo de los productos dice cuánto cuesta la entrega (retiro gratis o domicilio con `TARIFAS.envioDomicilio`) y que no hace falta cuenta.
- Aroma, segunda vuelta: el título "PERFUMES" va delante de los frascos (las tapas quedan detrás). Las sombras son más largas, y el lado de cada frasco contrario a la luz se ve más oscuro.
- En el celular (`(hover: none)`) el tronco ya sale con musgo (`<picture>` con `tronco-musgo.webp`), y el pincel de musgo no se carga.
- Giroscopio: `src/lib/inclinacion.js` (`seguirInclinacion`) escribe `--mx/--my` con el mouse o con la inclinación del teléfono. Lo usan la portada de Inicio (audífonos y demás piezas) y la de Aroma solo en el celular (la escena se mueve y el título un poco al revés; en la computadora no sigue al mouse, a pedido del dueño). En Aroma el Kirei va delante del título y el rosa detrás: `.escenaFrente` es una copia de la mitad de arriba del Kirei por encima de "PERFUMES". En iPhone el permiso se pide al primer toque en la portada. Prueba: `tests/inclinacion.test.js`.

- Abrir un producto desde su tarjeta usa la View Transitions API: `src/lib/transicion.js` (`aroundNav` del Router en `montar.jsx`). La tarjeta (TarjetaProducto y TarjetaPerfume de Aroma) marca su foto al hacer clic (`marcarFoto`) y `.principal` de DetalleProducto lleva `view-transition-name: foto-producto`. Solo enlaces con `transition`; sin soporte o con movimiento reducido navega normal. El botón Atrás del navegador no la usa.

- /admin > Configuración edita ahora la franja de Inicio (`SITIO.franja`, `garantiasInicio()` en textos.js) y los cuatro legales (`SITIO.legal`, `parrafosLegal()`; formato en `src/lib/textoLegal.js`). Campo nuevo `aviso` (Aviso de Operación, placeholder `{aviso}` en Términos). Reglas `configValida` con `franja`, `legal` y `aviso`; pruebas en tests/configuracion.test.js, tests/reglas/configuracion.test.js y tests/e2e/emulador.spec.js. Los datos del Aviso de Operación no van en el código (cédula en un repo): el dueño los pone en el panel.

- PayPal como forma de pago (`pago: 'paypal'` en lib/pedidos.js y firestore.rules): sin cuenta en la web, la tienda manda la solicitud de pago por WhatsApp (texto `PAYPAL` en textos.js, sale en checkout, Ayuda y Términos). Logo en `public/pagos/paypal.svg` (Wikimedia Commons, marca de PayPal). Nintendo salió del carrusel de marcas.

- Sin stock (DetalleProducto): la opción agotada se puede elegir y se ve tachada; el botón dice "Sin stock en <opción>", ofrece otra opción con stock ("En X sí tenemos, mismo precio") y "Avísame por WhatsApp cuando vuelva" (wa.me con el producto y la opción). Abre en la primera opción con stock. Los relacionados excluyen agotados y, si el producto se agotó, se titulan "Parecidos que sí tenemos". El aviso automático cuando vuelve no existe: necesitaría la API de WhatsApp Business y un servidor.

## 24 dic 2026
- Revisión de código seguro. Nuevo: `eslint.config.js` (`npm run revisar`), `tests/seguridad.test.js`, `.github/workflows/codeql.yml`, `.github/dependabot.yml`, `CLAUDE.md`, `docs/DESARROLLO-SEGURO.md`.
- `pagos/`: la respuesta del banco pasa por `leerRespuesta`, que descarta los campos sin firmar.
- `deploy.yml`: la publicación diaria y la manual exigen que el CI de ese commit esté en verde.
