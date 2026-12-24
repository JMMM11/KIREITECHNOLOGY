# Operación

Guía para publicar la tienda, volver atrás y actuar cuando algo sale mal.

## Antes de publicar

1. `npm test` y `npm run test:reglas` pasan.
2. `src/data/sitio.js` tiene `vistaPrevia: false` en producción (con `true`, el pie avisa que algunos estados son de ejemplo).
3. No quedan datos `[pendiente]` que el cliente vaya a ver, o se aceptan conscientemente.
4. `npm run build` termina sin errores.
5. Revisión rápida con `npm run preview`: portada, una página de producto recargada directamente, carrito y checkout.

## Publicar

**Lo normal: automático.** Al unir un PR a `main` (o hacer push a `main`), GitHub corre el CI (pruebas, reglas en el emulador y compilación) y, si sale verde, `.github/workflows/deploy.yml` publica la web en Firebase Hosting y las reglas de Firestore, juntas. Firebase es el único destino: GitHub Pages ya no se usa. En la pestaña **Actions** del repositorio se ve cada publicación y si funcionó.

El workflow se niega a publicar si falta la configuración de Firebase (así no sale una tienda que no guarda pedidos). Necesita, una vez, en GitHub > Settings > Secrets and variables > Actions:

| Tipo | Nombre | Valor |
| --- | --- | --- |
| Secret | `FIREBASE_SERVICE_ACCOUNT` | El JSON completo de la cuenta de servicio (ver abajo). Nunca en el repositorio. |
| Variable | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | Los mismos de tu `.env.local` (son públicos). |
| Variable | `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` | Para subir fotos desde el panel. |
| Variable (opcional) | `VITE_SENTRY_DSN`, `VITE_CF_ANALYTICS_TOKEN` | Monitoreo de errores y analítica. Vacías = apagados. |

**Cuenta de servicio:** se usa la de Firebase que ya tenía el proyecto, `firebase-adminsdk-fbsvc@kirie-technology.iam.gserviceaccount.com`, con los roles **Administrador de Firebase Hosting**, **Administrador de reglas de Firebase** y **Consumidor de Service Usage** (Google Cloud Console > IAM). Su llave JSON está en el secret `FIREBASE_SERVICE_ACCOUNT`. **Nunca** la pegues en Variables: esas se ven. Para publicar a mano desde GitHub: Actions > Publicar > Run workflow.

**Rotar la llave** (si se expuso, o una vez al año): Google Cloud Console > IAM y administración > Cuentas de servicio > esa cuenta > Claves > Agregar clave > JSON. Pega el archivo nuevo en el secret `FIREBASE_SERVICE_ACCOUNT` (Actualizar), corre Actions > Publicar > Run workflow para confirmar que sale en verde, y después borra la clave vieja en la misma pantalla de Claves. Borra también el archivo JSON de tu computadora.

**A mano (si hace falta):** la primera vez en cada computadora, `npx firebase-tools login`. Después, con `.env.local` completo:

```bash
npm run build
npx firebase-tools deploy --only firestore:rules,hosting
```

- Sin `.env.local` la web compila **sin Firebase**: no guarda pedidos ni deja entrar al panel. No la publiques así.
- Publica las reglas **antes o junto** con una web que use una colección nueva. Si no, esa sección mostrará el error de permisos.

## Que Google encuentre la tienda

Lo que ya hace el código: título y descripción propios en cada página, datos de negocio local (Panamá Oeste), preguntas frecuentes y, en cada producto, nombre, precio y disponibilidad en el formato que Google usa para mostrarlos en los resultados. `npm run build` lee los productos y categorías publicados en Firestore (lo que editas en /admin; sin Firebase, los de `src/data`) y genera:

- `sitemap.xml`: cada página pública y cada producto, con sus fotos (para Google Imágenes) y la fecha de su último cambio.
- Un `index.html` propio por página (`/tecnologia`, cada categoría, `/aroma`, `/anime`, `/reparaciones`, `/ayuda`, `/contacto`, legales y cada producto) con su título, descripción, dirección canónica y datos para Google ya puestos: lista de productos en categorías y secciones, y el servicio de reparación en `/reparaciones`.
- `feed-google.xml`: los productos con precio y foto en el formato de Google Merchant Center.
- `robots.txt`, que deja fuera el panel, la cuenta y el checkout.

**No hace falta indexar a mano cada día.** La publicación (`.github/workflows/deploy.yml`) corre en cada cambio de main y, además, todos los días a las 5:00 a. m. de Panamá, así que un producto nuevo del panel entra al sitemap en menos de un día. Google vuelve a leer el sitemap por su cuenta. Ojo: GitHub apaga las tareas diarias de un repositorio sin commits en 60 días; si pasa, actívala en GitHub > Actions > Publicar.

Lo que tienes que hacer tú, una vez, cuando la tienda esté publicada en Firebase:

1. Entra a [Google Search Console](https://search.google.com/search-console) con tu cuenta de Google.
2. Agrega una propiedad de tipo **Prefijo de URL** con la dirección de `SITIO.url` (hoy `https://kirie-technology-93481.web.app`).
3. Verifícala con la opción **Etiqueta HTML**: copia solo el valor de `content` y pásamelo para ponerlo en `src/index.html`, o pégalo tú en el `<head>` como `<meta name="google-site-verification" content="...">`. Publica y pulsa **Verificar**.
4. En **Sitemaps**, envía `sitemap.xml`.
5. En **Inspección de URL**, pega la portada y pulsa **Solicitar indexación**. Google tarda de días a semanas en mostrarla.
6. Revisa un producto en la [prueba de resultados enriquecidos](https://search.google.com/test/rich-results): debe detectar "Producto".
7. Crea tu ficha gratis en [Google Business Profile](https://www.google.com/business/) como negocio en línea de Panamá Oeste (sin dirección pública) con el enlace de la tienda y el WhatsApp. Es lo que más ayuda en búsquedas como "audífonos Panamá".

Para salir con foto y precio en Google Shopping e Imágenes (gratis):

1. Entra a [Google Merchant Center](https://merchants.google.com) con la misma cuenta y crea la tienda (país Panamá, moneda USD). Verifica y reclama la web con la cuenta de Search Console.
2. Productos > Fuentes de datos > Agregar > **Archivo programado**, con la dirección `SITIO.url` + `/feed-google.xml`, y que lo lea a diario.
3. Activa **Fichas gratuitas** (Crecimiento > Gestionar programas). Solo entran productos con precio: ponles precio a los perfumes en /admin para que salgan.

Lo que más ayuda después: que cada producto tenga fotos y descripción propias, enlazar la tienda desde Instagram y WhatsApp Business, y pedir a los clientes que comenten.

Revisión técnica antes de publicar cambios grandes (con `npx vite preview --port 5193` corriendo sobre un build hecho con `VITE_FIREBASE_PROJECT_ID= npm run build`):

- `node tests/seo/auditoria.mjs http://localhost:5193`: recorre todos los enlaces de la tienda y avisa de enlaces rotos, páginas sin H1 o con más de uno, saltos de encabezados, títulos o descripciones largos, canonical mal puesto, imágenes sin texto alternativo y productos sin datos para Google.
- `node tests/seo/movil.mjs http://localhost:5193`: en celular con 4G simulada, mide LCP y CLS y revisa que ninguna página se salga de lado.

La imagen para compartir (`public/og-kirei.jpg`) se genera desde `scripts/og/og.html` con `node scripts/og/generar.mjs`. Para cambiar fotos o textos, edita el HTML y vuelve a generarla.

## Enlaces desde otros sitios (backlinks)

Google confía más en una tienda cuando otros sitios la enlazan. Sin pagar por enlaces (Google lo castiga), en este orden:

1. **Perfiles propios:** bio de Instagram, perfil y catálogo de WhatsApp Business, Facebook y TikTok si los abres. Cada uno con el enlace de la tienda.
2. **Google Business Profile** y **Bing Places**: fichas gratis como negocio en línea de Panamá Oeste.
3. **Directorios de Panamá:** Páginas Amarillas Panamá, Encuentra24 (publica productos con el enlace a la tienda) y grupos de compra y venta de Facebook de Panamá Oeste.
4. **Marcas y proveedores:** si eres vendedor autorizado de LIGE, Lenovo u otra marca, pide que te incluyan en su lista de vendedores de Panamá.
5. **Contenido que la gente comparte:** guías cortas en Instagram o un blog (por ejemplo, "qué audífonos Lenovo comprar en Panamá") que enlacen a los productos.
6. **Clientes y conocidos:** pide a quien tenga página, blog o canal que mencione la tienda si quedó contento.

Revisa en Search Console > Enlaces quién te enlaza. Evita los sitios que venden enlaces o los intercambios masivos.

## Dominio propio

Cuando compres un dominio (por ejemplo `kireitechnology.com`):

1. Cómpralo donde prefieras (Google Domains ya no existe; sirven Namecheap, Cloudflare o un registrador panameño para `.com.pa`).
2. Firebase Console > Hosting > **Agregar dominio personalizado**. Firebase te da registros DNS (tipo A y TXT): cópialos en el panel del registrador. El certificado HTTPS se crea solo, en minutos u horas.
3. Cambia `url` en `src/data/sitio.js` por `https://tudominio.com` (sin `/` al final). Con eso se actualizan la dirección canónica, Open Graph, los datos para Google, el sitemap y robots.txt.
4. Firebase Console > Authentication > Configuración > **Dominios autorizados**: agrega el dominio (si no, el inicio de sesión con Google falla ahí).
5. `npm run build` y `npx firebase-tools deploy --only hosting`.
6. Search Console: agrega el dominio nuevo como propiedad (mejor de tipo **Dominio**, verificada con un registro TXT en el DNS) y envía otra vez el sitemap. En la propiedad vieja usa **Cambio de dirección**. En Merchant Center cambia la dirección del feed.
7. Actualiza el enlace en Instagram, WhatsApp Business y Google Business Profile.

## Sentry: aviso cuando algo falla

Sentry es un servicio que te avisa por correo cuando a un cliente le falla algo en la página (por ejemplo, un botón que da error en cierto celular), con el archivo y la línea donde ocurrió. Así lo arreglas antes de que te escriban. La tienda ya lo trae listo pero apagado; no envía nombre, correo, teléfono ni IP.

1. Crea una cuenta en [sentry.io](https://sentry.io) (el plan gratuito alcanza para una tienda pequeña).
2. Crea un proyecto de tipo **React**. Sentry te muestra un **DSN** (una dirección que empieza con `https://` y termina en `.ingest.sentry.io/...`). Es público por diseño.
3. Ponlo en `.env.local` como `VITE_SENTRY_DSN=...` y en GitHub como variable `VITE_SENTRY_DSN`. Compila y publica.
4. En Sentry: Settings > Security & Privacy > activa **Prevent Storing of IP Addresses**.
5. Deja `VITE_SENTRY_REPLAY=false` salvo que quieras grabar las sesiones con error; si lo activas, hay que avisarlo en la política de privacidad.
6. Nunca pongas el "auth token" de Sentry en el proyecto: es secreto.

## Analítica de visitas

La tienda trae lista la analítica de **Cloudflare Web Analytics**: gratis, sin cookies y sin identificar a nadie (solo cuenta visitas por página). No se carga si el navegador pide no ser rastreado. Para activarla: crea una cuenta gratis en Cloudflare > Web Analytics > Add a site, escribe la dirección de la tienda, copia el **token** y guárdalo como variable `VITE_CF_ANALYTICS_TOKEN` en GitHub (y en tu `.env.local` si publicas a mano). La política de privacidad ya lo menciona.

Google Analytics o Meta Pixel usan cookies que identifican a la persona: necesitarían un aviso de cookies con "Aceptar" y "Rechazar". Solo valen la pena si vas a pagar anuncios.

## Configuración, categorías y costos

- **Configuración** (`/admin > Configuración`): WhatsApp, Yappy, correo, dirección, lema, responsable, RUC, DV, Aviso de Operación, cuenta para transferencias, tarifas, la franja de Inicio y los cuatro textos legales (Privacidad, Términos, Envíos, Devoluciones). Los legales se escriben con `## ` para subtítulos, `- ` para listas y una línea en blanco entre párrafos; vacío = el texto de `src/data/textos.js`. Al cambiar Privacidad o Términos, la versión pasa a la fecha del día y queda en los pedidos y cuentas nuevos. La tienda los lee de Firestore (`configuracion/tienda`). Vacío = la tienda no lo muestra; los textos legales dicen `[pendiente]` y salen como borrador.
- **Categorías** (`/admin > Categorías`): crear, editar, ocultar y borrar. Mientras no copies las del proyecto, la tienda usa las de `src/data/catalogos.js`.
- **Costos** (`/admin > Costos`): costo por producto y ganancia de lo vendido. Solo los administradores los leen (reglas).

## Pedidos y pagos

- Cada pedido tiene **estado del pedido** (recibido, confirmado, enviado, entregado, cancelado) y **estado del pago** (pendiente, pagado, rechazado). Nace pendiente: una transferencia se marca pagada a mano, después de ver el comprobante.
- Al **confirmar**, se descuentan las unidades del producto y del color; al **cancelar** uno confirmado, vuelven. Si no alcanzan, no cambia nada y avisa.
- Las reglas revisan cada pedido contra los productos reales (precio, color, stock) y la configuración (envío, contra entrega). Por un límite de las reglas de Firestore, un pedido lleva **hasta 3 productos distintos** (con hasta 10 unidades de cada uno). Para quitar ese tope haría falta una Cloud Function, que exige el plan de pago.

## Productos

`src/data/productos.js` es el catálogo del proyecto, pero la tienda con Firebase lee Firestore. Después de cambiar el archivo, entra a `/admin > Productos` y pulsa **Publicar catálogo del proyecto**: escribe esos productos y borra de Firestore los que no estén en el archivo. Los cambios hechos en el panel a esos productos se pierden, por eso pide confirmación.

## Administradores

El dueño (UID fijo en `firestore.rules` y `src/data/sitio.js`) suma gente al equipo así: la persona crea su cuenta en la tienda, el dueño entra a `/admin > Clientes` y pulsa **Dar acceso al panel** en su fila. Para quitarlo, **Quitar acceso al panel**. Los demás admins trabajan igual que el dueño, pero no pueden dar ni quitar accesos.

## Fotos

- **Productos:** la tienda muestra tus fotos originales de `Productos/`. Para las PNG, `python scripts/fotos-web.py` crea en `Productos/optimizadas/` una versión WebP **sin pérdida** (los mismos píxeles, ~45% menos peso) que el navegador baja si puede. Corre el script cada vez que agregues fotos: si falta alguna, `npm test` falla y no se publica (para no dejar fotos rotas). No borres esa carpeta.
- **Reparaciones y perfumes:** sus originales pesan ~2 MB, así que se publican copias JPG en su carpeta `web/` (el mismo script las crea).
- **Desde el panel:** las fotos que subes en `/admin` van a Cloudinary, cuenta del dueño, preset **sin firma** `kirei_productos` (carpeta `kirei`, con "Disallow public ID"). Necesita `VITE_CLOUDINARY_CLOUD_NAME` y `VITE_CLOUDINARY_UPLOAD_PRESET` en `.env.local` y en GitHub > Variables. El panel solo acepta JPG, PNG o WebP de hasta 10 MB (el preset no deja fijar ese límite). Cloudinary guarda la original y la web la muestra con `f_auto,q_auto:best` hasta 2400 px.

## Pruebas de carga

Nunca contra producción.

- Pedidos simultáneos contra el emulador: `npx -y firebase-tools@15.40.0 emulators:exec --only firestore --project demo-kirei "node tests/carga/pedidos-concurrentes.mjs"`.
- Página y archivos contra un servidor local: `node tests/carga/estaticos.mjs http://localhost:5190 50 20` (con `npx vite preview` corriendo).

## Respaldos

Firestore no hace copias solo sin activar facturación. Una vez por semana (por ejemplo, el lunes):

```bash
npm run respaldo
```

Pide el correo y la contraseña de un administrador, lee todas las colecciones (configuración, categorías, productos, costos, pedidos, citas, clientes, admins y comentarios) y deja un JSON por colección en `respaldos/AAAA-MM-DD/`. Esa carpeta no se sube a GitHub porque tiene datos de clientes: cópiala a un lugar privado (tu Google Drive personal, por ejemplo) y borra los respaldos de más de 3 meses. Si algún día activas facturación, Firestore ofrece copias automáticas diarias (Firestore > Recuperación ante desastres).

Para recuperar un dato puntual, búscalo en el JSON y vuelve a escribirlo desde el panel. Las fechas quedan como `{ "__fecha": "2026-11-28T10:00:00.000Z" }`.

## Volver a una versión anterior

- **Web:** Firebase Console > Hosting > historial de versiones > elegir la anterior > Revertir. Es inmediato y no toca la base de datos.
- **Reglas:** Firebase Console > Firestore > Reglas > historial; o vuelve a la versión anterior de `firestore.rules` con git y publica solo las reglas.
- **Código:** `git revert <commit>` crea un commit que deshace el cambio sin borrar historia.

## Si algo sale mal

| Síntoma | Causa probable | Qué hacer |
| --- | --- | --- |
| La tienda muestra "No pudimos cargar los productos" | Sin internet, Firestore caído o reglas mal publicadas | Revisa status.firebase.google.com y la consola del navegador. Si fue una publicación de reglas, revierte las reglas |
| Una sección del admin dice "revisa que las reglas estén publicadas" | Se publicó la web sin las reglas nuevas | `npx firebase-tools deploy --only firestore:rules` |
| Página en blanco al recargar una ruta como `/producto/x` | Rutas relativas en el build | Confirma la `base` absoluta en `vite.config.js` y vuelve a compilar |
| GitHub Pages en blanco | Pages sirve el build de Firebase (`/assets/...`) en vez del suyo | Settings > Pages > Source: GitHub Actions, y revisa la pestaña Actions |
| La consola dice `Refused to load ... Content Security Policy` | Un dominio nuevo no está en la CSP | Agrégalo a `Content-Security-Policy` en `firebase.json` y publica |
| El inicio con Google falla en un dominio nuevo | Dominio no autorizado | Firebase Console > Authentication > Configuración > Dominios autorizados |
| No se pueden subir fotos | Falta configuración de Cloudinary o el preset cambió | Revisa `VITE_CLOUDINARY_*` en `.env.local` y el preset en Cloudinary |
| Clientes reportan pedidos que no llegaron | Falló el guardado o no enviaron el WhatsApp | Revisa `/admin > Pedidos`. El cliente ve el número del pedido en la pantalla de éxito |

## Incidente de seguridad o de datos

1. **Contener:** si la cuenta admin pudo verse comprometida, cambia la contraseña y cierra sesiones en Firebase Console > Authentication. Si un cambio de reglas abrió datos, revierte las reglas de inmediato.
2. **Revisar:** qué datos y de cuántos clientes se vieron afectados, y desde cuándo.
3. **Avisar:** la Ley 81 de 2019 exige notificar a los afectados y a la ANTAI. Consulta con tu asesor legal el plazo y el contenido.
4. **Corregir y documentar:** qué pasó, qué se hizo y qué cambia para que no se repita.

## Mantenimiento

- **Mensual:** `npm audit --omit=dev` y revisar actualizaciones de `firebase`, `react` y `vite`.
- **Tras cada cambio de reglas:** `npm run test:reglas`.
- **Cuando haya presupuesto:** activar los respaldos programados de Firestore (plan Blaze) y probar una restauración.
