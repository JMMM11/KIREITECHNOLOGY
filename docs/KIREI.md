# Kirei Technology: contexto para sesiones de Claude

Resumen para que cualquier sesión futura arranque sola. Si algo de aquí no coincide con el código, manda el código y se corrige este archivo. Última actualización: 5 dic 2026.

## Antes de empezar

Leer `README.md`, `docs/OPERACION.md`, `SECURITY.md`, `firestore.rules` y `.github/workflows/` (`ci.yml`, `deploy.yml`).

## Cómo trabajar con el dueño (Jair Morales)

- Español simple, corto y en viñetas. Sin emojis ni guiones largos.
- El dueño hace los commits y el push desde su terminal: al terminar, darle los comandos `git` listos para pegar en PowerShell.
- No inventar datos comerciales, bancarios, fiscales ni legales: dejar `[pendiente]`.
- Sin ubicación: es una tienda en línea (decisión del dueño, 8 dic 2026). No poner dirección, local ni ciudad (ni La Chorrera ni Montelimar); como mucho la región "Panamá Oeste", que ya usa la web.
- No escribir en Firestore de producción sin que lo pida. Leer sí.
- Nunca guardar secretos (llave de la cuenta de servicio, contraseñas, tokens) en el repo, commits ni mensajes.

## Negocio

- Tienda en línea en Panamá: tecnología, relojes, bocinas, perfumes (Aroma), anime y reparaciones (citas).
- El pedido se guarda en Firestore y luego se manda por WhatsApp.
- WhatsApp de toda la web, incluida Aroma: +507 6156-0839.
- Entrega: retiro gratis, delivery $5, contra entrega con mínimo $30 y cargo de $5. Los valores reales viven en Firestore `configuracion/tienda` (editables en `/admin > Configuración`).
- Pago: por transferencia hasta tener Yappy. La transferencia nunca se marca pagada sola; el admin la marca al ver el comprobante.
- Devoluciones y garantía: página `/devoluciones` (ya publicada).

## Stack

- React 19 + Vite (SPA con wouter).
- Firebase, proyecto `kirie-technology`: Firestore, Auth y Hosting en https://kirie-technology-93481.web.app. Plan gratis (Spark): sin Storage ni Cloud Functions.
- Fotos subidas desde el panel: Cloudinary (preset sin firma). Fotos del proyecto: `Productos/`.
- Toda la seguridad está en `firestore.rules`; sus pruebas en `tests/reglas/`.

## Mapa del proyecto (qué hay en cada parte)

- `src/pages/`: una página por ruta (Inicio, Catalogo, Producto, Aroma, Anime, Reparaciones, Ayuda, Checkout, Cuenta, Admin, legales). Rutas en `src/App.jsx`.
- `src/components/`: piezas por sección: `inicio/` (portada con carrusel de productos sobre podio), `tienda/` (tarjetas, detalle, carrito), `aroma/`, `reparaciones/` (laptop 3D), `cuenta/`, `admin/` (panel), `layout/` (cabecera, pie, menú móvil), `ui/` (botones, fotos, modales).
- `src/data/`: datos fijos. `productos.js` (catálogo base, precios en centavos), `catalogos.js` (categorías y secciones), `servicios.js` (reparaciones), `sitio.js` (teléfono, WhatsApp, Yappy), `textos.js` (legales), `paginas.js` (títulos y SEO por página).
- `src/services/`: Firebase (Firestore, Auth) y lectura de la tienda. Sin `VITE_FIREBASE_PROJECT_ID` la web corre "local" con `src/data/`.
- `src/lib/`: lógica pura y probada: precios, totales, pedidos, SEO, sitemap, feed, fotos.
- `src/context/`: carrito, cuenta y datos de la tienda.
- `Productos/`: fotos originales de los productos (alta calidad, se sirven tal cual). `Productos/optimizadas/`: WebP sin pérdida, se generan con `python scripts/fotos-web.py`. Solo se publican las que usa algún producto.
- `perfumes/` y `reparaciones/`: fotos de Aroma y de servicios, con copias livianas en su `web/`.
- `public/`: archivos servidos tal cual: `marca/` (logos), `fuentes/` (Poppins), `og-kirei.jpg` (imagen al compartir).
- `scripts/`: `compilar.mjs` (build + sitemap + feed), `fotos-web.py`, `og/` (plantilla y generador de la imagen OG), `respaldo.mjs`, `modelo3d/`.
- `tests/`: `*.test.js` (lógica, `npm test`), `reglas/` (firestore.rules en emulador), `e2e/` (Playwright), `carga/`.
- `docs/`: todos los documentos (`KIREI.md`, `PENDIENTES.md`, `TRASPASO.md`, `video/`), `OPERACION.md` (publicar, llaves, día a día), `ARQUITECTURA.md`, `SEGURIDAD.md`, `ESTADOS.md`, `AUDITORIA.md`, `capturas/` (las del README).
- `firestore.rules`: toda la seguridad. `firebase.json`: hosting y cabeceras.

## Catálogo y fotos (cómo se cambia)

- Fotos nuevas: ponerlas en `Productos/`, agregarlas al producto en `src/data/productos.js` con `f('archivo.png', ancho, alto)` y correr `python scripts/fotos-web.py`. La prueba falla si falta un WebP.
- En variantes, `foto: N` es el índice de la foto de ese color dentro de `fotos`.
- `precioCentavos: null` = "Consultar precio por WhatsApp" y el producto no entra al feed de Google.
- Después de cambiar `productos.js`, el dueño pulsa "Publicar catálogo del proyecto" en `/admin > Productos` (la tienda en línea lee Firestore, no el archivo).
- Carrusel de la portada (`INICIO.hero` en `src/data/textos.js`): una diapositiva por producto. El producto va recortado en piezas sin fondo (`public/hero/<nombre>-<n>.webp`, posiciones en `src/data/heroPiezas.json`), generadas con `python scripts/hero-piezas.py` desde `Productos/hero 4k/`. Nombre, precio y enlace salen del producto. Las cifras de cada diapositiva tienen que ser ciertas.
- Imagen al compartir: editar `scripts/og/og.html` y correr `node scripts/og/generar.mjs`.
- Capturas del README: con la web en modo local (`VITE_FIREBASE_PROJECT_ID=` vacío), Playwright a 1366 x 860 y celular 390 x 844.
- Lote de diciembre 2026: fotos nuevas del dueño (117, con nombres de IA que no siempre dicen el producto real). `Collage de tecnología y diseño Kirei.png` es de marca, no de producto.

## Límites que se quedan (plan gratis)

- Máximo 3 productos distintos por pedido (hasta 10 unidades c/u), por el tope de 1000 expresiones de las reglas. Quitarlo exige Cloud Functions (plan de pago).
- El stock se descuenta cuando el dueño confirma el pedido en `/admin`, no al comprar.

## Publicación y SEO (estado al 1 dic 2026)

- Push a `main` corre el CI (pruebas, reglas en emulador, build) y, si sale verde, el workflow "Publicar" sube web y reglas. También corre cada día a las 5:00 a. m. de Panamá para refrescar sitemap y feed. Funciona (verde).
- PR #7 unido: `sitemap.xml` desde Firestore con imágenes, metadatos por sección, datos estructurados y feed `/feed-google.xml` para Google Shopping.
- GitHub Actions: Variables `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`. Secret `FIREBASE_SERVICE_ACCOUNT` con la cuenta `firebase-adminsdk-fbsvc@kirie-technology.iam.gserviceaccount.com` (roles: Service Usage Consumer, Firebase Hosting Admin, Firebase Rules Admin). No existe ninguna cuenta "github-deploy".
- Search Console: sitemap aceptado; se pide indexación de unas 10 páginas por día.
- Merchant Center: en configuración, feed por URL, lectura diaria a las 7:00, solo Panamá.

## Problemas conocidos sin resolver

- Tope de 3 productos distintos por pedido (ver arriba). El checkout se lo explica al cliente.
- Stock al confirmar: si dos personas piden la última unidad, la segunda confirmación se rechaza sola.
- Textos de ayuda: un cambio en Configuración les llega en la siguiente visita del cliente, no al instante.
- Prueba inestable: la de la laptop 3D falla a veces cuando corren todas juntas; sola pasa.
- Respaldo: `npm run respaldo` aún no se ha corrido con la cuenta real.

## Pendientes del dueño

Paso a paso de todo lo manual (dónde entrar y qué tocar): `docs/PENDIENTES.md`. Mantenerlo al día y darle al dueño en el chat cualquier tarea nueva.

Urgente:
- Cambiar la contraseña del admin (quedó escrita en un chat). Firebase > Authentication.
- Rotar la llave JSON de la cuenta de servicio (pasos en `docs/OPERACION.md > Publicar`).

Para publicar bien:
- GitHub > Settings > Variables: falta `VITE_FIREBASE_AUTH_DOMAIN` = `kirie-technology.firebaseapp.com` (sin ella no funciona el inicio de sesión en la web publicada). Las de Cloudinary ya están (8 dic 2026, preset `kirei_productos`).
- Apagar GitHub Pages (Settings > Pages > Unpublish): el workflow se quitó, pero la copia vieja sigue en línea.
- Ya publicado: en `/admin > Categorías` pulsar "Copiar las categorías actuales" y en `/admin > Configuración` revisar y guardar una vez.

Antes de vender:
- Datos legales (responsable, RUC, DV, correo) en `/admin > Configuración`. Sin ellos, las páginas legales salen como borrador.
- Precios oficiales (dic 2026, imágenes del dueño) ya puestos. Faltan: reloj XIMILI, cable USB-C Toocki y los perfumes. Productos nuevos sin fotos en Productos/: control con luces RGB ($45), broches de gato ($5 c/u) y funda para GM2 Pro ($5 c/u, verde y negro).
- Revisar fotos contra la descripción: los Heart Buds dicen en la foto cancelación de ruido, IPX4 y 8 h (la descripción dice sin cancelación); el MEVADEN Y22 dice 7/14 días de batería (la descripción, 5 días); la bocina Gengar no tiene foto propia (solo Vulpix).
- Licencias: gorra con la Trifuerza (Zelda), llavero Kirby, Chocolate Frog y Andén 9¾ (Harry Potter), Pokémon, One Piece y Batman son marcas ajenas. La foto de la bocina dice "Licencia oficial de Pokémon": confirmar o no usarla.

Decidido por el dueño (8 dic 2026), no volver a preguntar:
- Merchant Center queda como está: los productos de personajes se quedan (también en el hero), el GM2 Pro queda como está y los perfumes siguen sin precio.
- El asesor legal, los trámites (Panamá Emprende, DGI) y la ubicación no se listan aquí: los lleva el dueño fuera de la web.

Recurrente:
- Cada semana: `npm run respaldo` y guardar la carpeta en un lugar privado.

Puede esperar:
- Datos bancarios (banco, titular, tipo, número) en `/admin > Configuración`. Mientras, se piden por WhatsApp.
- Decisiones: ¿se acepta el tope de 3 productos? ¿Para qué modelo es la funda Batman? ¿De qué color son el control, el reloj retro y el LIGE de dama?
- Analítica opcional: token de Cloudflare Web Analytics como variable `VITE_CF_ANALYTICS_TOKEN`.

## Comandos

```powershell
npm ci
npm run dev                 # local (con .env.local usa Firebase real)
npm run revisar             # código seguro (obligatorio)
npm test                    # lógica
npm run test:reglas         # reglas en el emulador (necesita Java)
npm run build               # dist/ (necesita .env.local para Firebase)
npm run respaldo            # semanal
python scripts/fotos-web.py # después de agregar fotos
node scripts/og/generar.mjs # imagen al compartir
```
