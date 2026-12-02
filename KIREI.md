# Kirei Technology: contexto para sesiones de Claude

Resumen para que cualquier sesión futura arranque sola. Si algo de aquí no coincide con el código, manda el código y se corrige este archivo. Última actualización: 1 dic 2026.

## Antes de empezar

Leer `README.md`, `docs/OPERACION.md`, `SECURITY.md`, `firestore.rules` y `.github/workflows/` (`ci.yml`, `deploy.yml`).

## Cómo trabajar con el dueño (Jair Morales)

- Español simple, corto y en viñetas. Sin emojis ni guiones largos.
- El dueño hace los commits y el push desde su terminal: al terminar, darle los comandos `git` listos para pegar en PowerShell.
- No inventar datos comerciales, bancarios, fiscales ni legales: dejar `[pendiente]`.
- Ubicación sin decidir (La Chorrera o Montelimar): preguntar antes de ponerla en cualquier lado.
- No escribir en Firestore de producción sin que lo pida. Leer sí.
- Nunca guardar secretos (llave de la cuenta de servicio, contraseñas, tokens) en el repo, commits ni mensajes.

## Negocio

- Tienda en línea en Panamá: tecnología, relojes, bocinas, perfumes (Aroma), anime y reparaciones (citas).
- El pedido se guarda en Firestore y luego se manda por WhatsApp.
- WhatsApp tienda: +507 6156 0839. Aroma tiene su propio WhatsApp (+507 6868 2290).
- Entrega: retiro gratis, delivery $5, contra entrega con mínimo $30 y cargo de $5. Los valores reales viven en Firestore `configuracion/tienda` (editables en `/admin > Configuración`).
- Pago: por transferencia hasta tener Yappy. La transferencia nunca se marca pagada sola; el admin la marca al ver el comprobante.
- Devoluciones y garantía: página `/devoluciones` (ya publicada).

## Stack

- React 19 + Vite (SPA con wouter).
- Firebase, proyecto `kirie-technology`: Firestore, Auth y Hosting en https://kirie-technology-93481.web.app. Plan gratis (Spark): sin Storage ni Cloud Functions.
- Fotos subidas desde el panel: Cloudinary (preset sin firma). Fotos del proyecto: `Productos/`.
- Toda la seguridad está en `firestore.rules`; sus pruebas en `tests/reglas/`.

## Límites que se quedan (plan gratis)

- Máximo 3 productos distintos por pedido (hasta 10 unidades c/u), por el tope de 1000 expresiones de las reglas. Quitarlo exige Cloud Functions (plan de pago).
- El stock se descuenta cuando el dueño confirma el pedido en `/admin`, no al comprar.

## Publicación y SEO (estado al 1 dic 2026)

- Push a `main` corre el CI (pruebas, reglas en emulador, build) y, si sale verde, el workflow "Publicar" sube web y reglas. También corre cada día a las 5:00 a. m. de Panamá para refrescar sitemap y feed. Funciona (verde).
- PR #7 unido: `sitemap.xml` desde Firestore con imágenes, metadatos por sección, datos estructurados y feed `/feed-google.xml` para Google Shopping.
- GitHub Actions: Variables `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`. Secret `FIREBASE_SERVICE_ACCOUNT` con la cuenta `firebase-adminsdk-fbsvc@kirie-technology.iam.gserviceaccount.com` (roles: Service Usage Consumer, Firebase Hosting Admin, Firebase Rules Admin). No existe ninguna cuenta "github-deploy".
- Search Console: sitemap aceptado; se pide indexación de unas 10 páginas por día.
- Merchant Center: en configuración, feed por URL, lectura diaria a las 7:00, solo Panamá.

## Pendientes del dueño

- Urgente: cambiar la contraseña del admin y rotar la llave JSON de la cuenta de servicio (pasos en `docs/OPERACION.md > Publicar`).
- GitHub: agregar la variable `VITE_CLOUDINARY_UPLOAD_PRESET` y apagar GitHub Pages.
- Poner precio a los 29 perfumes (sin precio no entran al feed de Merchant Center).
- Datos legales (responsable, RUC, DV, correo) en `/admin > Configuración`.
- Cada semana: `npm run respaldo`.

## Comandos

```powershell
npm ci
npm run dev                 # local (con .env.local usa Firebase real)
npm test                    # lógica
npm run test:reglas         # reglas en el emulador (necesita Java)
npm run build               # dist/ (necesita .env.local para Firebase)
npm run respaldo            # semanal
```
