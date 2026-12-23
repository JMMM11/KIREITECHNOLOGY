## 1. Urgente: la variable que falta en GitHub

Sin ella, en la web publicada no se puede iniciar sesión (ni tú en /admin ni los clientes en su cuenta).

1. Abre https://github.com/JMMM11/KIREITECHNOLOGY/settings/variables/actions
2. Quédate en la pestaña **Variables** y toca **New repository variable**.
3. Name: `VITE_FIREBASE_AUTH_DOMAIN`
4. Value: `kirie-technology.firebaseapp.com`
5. Toca **Add variable**.

Al terminar deben quedar estas 6:

- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`

## 1.1 Login con Google (no funciona)

Revisado el 8 dic 2026: la web publicada tiene `authDomain` vacío. Por eso Google muestra "Algo salió mal. Vuelve a intentarlo.". Se arregla con el paso 1 más estos:

1. Haz el paso 1 (la variable `VITE_FIREBASE_AUTH_DOMAIN`).
2. Vuelve a publicar la web: abre https://github.com/JMMM11/KIREITECHNOLOGY/actions, elige **Publicar** en la lista de la izquierda, toca **Run workflow** y otra vez **Run workflow**. Espera a que salga en verde (unos minutos).
3. Activa Google en Firebase:
   1. Entra a https://console.firebase.google.com y elige **kirie-technology**.
   2. Menú izquierdo: **Authentication** > pestaña **Sign-in method**.
   3. Si **Google** no dice "Habilitado": tócalo, activa el interruptor, elige tu correo en **Correo de asistencia** y toca **Guardar**.
4. Revisa los dominios: en **Authentication** > pestaña **Settings** > **Dominios autorizados** deben estar `kirie-technology-93481.web.app` y `kirie-technology.firebaseapp.com`. Si falta uno, toca **Agregar dominio** y escríbelo.
5. Prueba en el celular: abre la web en Safari o Chrome (no dentro de WhatsApp ni de Instagram), ve a **Más** > **Mi cuenta** y toca **Google**.

## 2. Urgente: confirmar el secret de publicación

1. En la misma página, toca la pestaña **Secrets** (al lado de Variables).
2. Debe existir uno llamado `FIREBASE_SERVICE_ACCOUNT`. No se puede ver su contenido; solo confirma que está.
   - Si no está, la web no se publica: haz el paso 4 y créalo con **New repository secret**.

## 3. Urgente: cambiar la contraseña del admin

Quedó escrita en un chat.

1. Entra a https://console.firebase.google.com y elige el proyecto **kirie-technology**.
2. En el menú de la izquierda: **Authentication**, pestaña **Users**.
3. En tu usuario admin toca los **⋮** y luego **Reset password**. Te llega un correo para poner una nueva.
4. Usa una contraseña larga que no uses en ningún otro lado.

## 4. Urgente: rotar la llave JSON de la cuenta de servicio

Estuvo visible en Variables de GitHub: cualquiera que la vio podría publicar en tu Firebase.

1. Entra a https://console.cloud.google.com y, arriba, elige el proyecto **kirie-technology**.
2. Ve al menú ☰ > **IAM y administración** > **Cuentas de servicio**.
3. Toca `firebase-adminsdk-fbsvc@kirie-technology.iam.gserviceaccount.com`.
4. Pestaña **Claves** > **Agregar clave** > **Crear clave nueva** > **JSON** > **Crear**. Se descarga un archivo `.json`.
5. Abre ese archivo con el Bloc de notas y copia **todo** el contenido.
6. Abre https://github.com/JMMM11/KIREITECHNOLOGY/settings/secrets/actions
7. En `FIREBASE_SERVICE_ACCOUNT` toca el lápiz, pega el contenido y toca **Update secret**.
   - Va en **Secrets**, nunca en Variables.
8. En GitHub, pestaña **Actions**: a la izquierda **Publicar** > **Run workflow** > **Run workflow**. Espera a que salga en verde.
9. Ya en verde, vuelve a Google Cloud > **Claves** y borra la clave vieja (la de fecha más antigua) con el ícono de basura.
10. Borra el archivo `.json` de tu computadora y vacía la papelera.

## 5. Apagar GitHub Pages

Hay una copia vieja de la web en línea.

1. Abre https://github.com/JMMM11/KIREITECHNOLOGY/settings/pages
2. Si arriba dice "Your site is live at…", toca **Unpublish site** (puede estar dentro del botón **⋯**).
3. Si no aparece ese botón, en **Source** elige **None** y guarda.

## 6. Subir los cambios

En la terminal de VS Code, dentro de la carpeta del proyecto:

```
git add -A
git commit -m "Pendientes al día"
git push origin main
```

Después, en GitHub > **Actions**, espera a que **CI** y luego **Publicar** salgan en verde.

## 7. Revisar el panel en la web publicada (después del paso 6)

1. Entra a https://kirie-technology-93481.web.app/admin e inicia sesión con la contraseña nueva.
2. En **Configuración**:
   - Teléfono = `+507 6156-0839`
   - WhatsApp = `50761560839`
   - Toca **Guardar**. Lo guardado aquí manda sobre el código.
3. En **Categorías**, toca **Copiar las categorías actuales** (solo una vez).
4. Prueba las fotos:
   - Edita un producto y toca **Agregar fotos**.
   - Debe salir la miniatura. Luego toca **Guardar**.
   - Se aceptan JPG, PNG o WebP de hasta 10 MB.

## Cómo entrar al panel (lo usan los pasos 8 y 10)

1. Abre https://kirie-technology-93481.web.app/admin
   - Para probar en tu compu: corre `npm run dev` en la terminal y abre la dirección que muestra, agregando `/admin` al final.
2. Pon tu correo y contraseña de admin y toca **Entrar**.
3. Arriba sale una fila de botones con las secciones del panel: **Resumen, Pedidos, Productos, Inventario, Categorías, Costos, Citas, Clientes, Comentarios, Configuración**.

Para editar un producto:

1. Toca **Productos**.
2. Busca el producto en la lista y toca **Editar**, a la derecha de su nombre.
3. Haz el cambio y toca **Guardar**, al final del formulario.

## 8. Antes de vender

### 8.1 Datos legales
- [ ] Entra al panel y toca **Configuración**.
- [ ] En el bloque **Contacto**, llena **Usuario de Yappy** con `@kireitechnology`: la configuración publicada lo tiene vacío (revisado el 22 dic 2026) y el checkout dice "Búscanos como y envíanos...".
- [ ] En el bloque **Contacto**, llena **Correo de la tienda**. Sale en el pie de página y en las páginas legales.
- [ ] En el bloque **Datos legales**, llena:
  - **Nombre del responsable**, **RUC**, **DV** y **Aviso de Operación N.º**: copia los cuatro del Aviso de Operación del MICI (los datos exactos están en el chat del 22 dic 2026; no se guardan en el código).
- [ ] En **Textos legales**, cambia lo que todavía dice `[Pendiente...]`: años para borrar cuentas sin uso (Privacidad), si se activa Sentry (Privacidad), si cada producto es original o compatible (Términos) y la revisión del asesor legal (Privacidad y Términos).
- [ ] Toca **Guardar configuración**, al final de la página.
- [ ] Comprueba en la web que Términos y Privacidad ya no digan "borrador". Los enlaces están en el pie de página.

### 8.2 Fotos que no coinciden con la descripción
- [ ] Revisa la caja o al vendedor y anota el dato real:
  - **Heart Buds:** ¿tienen cancelación de ruido? ¿IPX4? ¿Cuántas horas de batería? La foto dice sí, IPX4 y 8 h; la descripción dice sin cancelación.
  - **MEVADEN Y22:** ¿cuántos días de batería? La foto dice 7/14 días; la descripción dice 5.
- [ ] Mándale a Claude el dato correcto y Claude corrige la descripción.
  - O hazlo tú: Panel > **Productos** > **Editar** > corrige el texto en **Presentación** o en **Detalles y especificaciones** > **Guardar**.

### 8.3 Precios que faltan (reloj XIMILI y cable USB-C Toocki)
- [ ] Panel > **Productos** > busca el producto > **Editar**.
- [ ] En **Precio (US$)**, escribe el precio con punto, por ejemplo `25.00`.
- [ ] Si tiene descuento, pon el precio viejo en **Precio antes (US$)**. Si no, déjalo vacío.
- [ ] Toca **Guardar**. Repite con el otro producto.

### 8.4 Productos sin foto (control RGB, broches de gato, funda del GM2 Pro, LIGE de dama, LUCKY FOX, Tydda)
- [ ] Toma las fotos con buena luz y fondo limpio. Pásalas a la compu en JPG o PNG, de hasta 10 MB cada una.
- [ ] Panel > **Productos** > busca el producto > **Editar**.
- [ ] Baja al bloque **Fotos** y toca **Agregar fotos**. Elige una o varias (puedes seleccionar varias a la vez).
- [ ] Espera a que salga la miniatura de cada una. La primera es la portada.
- [ ] Si el producto tiene colores, baja a **Colores u opciones** y en cada color elige su foto en **Foto**.
- [ ] Toca **Guardar**.
- Si un producto no aparece en la lista, créalo con **Nuevo producto**, arriba a la derecha en **Productos**.

### 8.5 Licencia de la bocina Pokémon
- [ ] Revisa la caja de la bocina: ¿trae sello u holograma de licencia oficial de Pokémon (The Pokémon Company)?
- [ ] Dile a Claude "sí es oficial" o "no es oficial". Si no lo es, Claude deja de usar la foto que dice "Licencia oficial".

## 9. Cada semana: respaldo

1. Abre VS Code con la carpeta del proyecto (`D:\Repositorios\KIREITECHNOLOGY`).
2. Abre la terminal: menú **Terminal** > **New Terminal**.
3. Escribe `npm run respaldo` y presiona Enter.
4. Te pide correo y contraseña de admin. La contraseña no se ve al escribirla; es normal.
5. Al terminar, en la carpeta del proyecto aparece `respaldos\AAAA-MM-DD\` (con la fecha de hoy).
6. Copia esa carpeta a un lugar privado, por ejemplo tu Google Drive personal, en una carpeta "Respaldos Kirei".
   - Tiene datos de clientes: nunca la subas a GitHub ni la compartas.
7. Borra de Drive los respaldos de más de 3 meses.

## 9.1 Pago con tarjeta (cuando llame Banco General)
El código ya está, apagado. Los pasos completos están en [PAGOS-TARJETA.md](PAGOS-TARJETA.md):
- [ ] Crear cuenta gratis en Cloudflare y hacer `npx wrangler login` dentro de `pagos`.
- [ ] Pedir a Banco General el Botón de Pago con Secure Acceptance Hosted Checkout, acceso de pruebas, 3-D Secure y USD. Preguntar la comisión.
- [ ] Crear el perfil en el Business Center y cargar las claves con `npx wrangler secret put` (nunca en el chat).
- [ ] Poner el Profile ID en `pagos/wrangler.toml` y `npx wrangler deploy`.
- [ ] Crear en GitHub la variable `VITE_PAGOS_URL` y volver a publicar.
- [ ] Probar con tarjetas de prueba; luego pasar a producción.

## 10. Puede esperar

### 10.1 Datos bancarios (para pagos por transferencia)
- [ ] Panel > **Configuración**, bloque **Cuenta para transferencias**.
- [ ] Llena **Banco** (ej.: Banco General), **Titular de la cuenta**, **Tipo de cuenta** (Ahorros o Corriente) y **Número de cuenta**.
- [ ] Toca **Guardar configuración**.
- Mientras falten, al cliente que elige transferencia se le pide que los solicite por WhatsApp.

### 10.2 Preguntas para Claude (responde en el chat)
- [ ] **Tope de 3 productos por pedido.** Hoy un pedido acepta hasta 3 productos distintos, con hasta 10 unidades de cada uno. Se puede quitar, pero exige el plan de pago de Firebase (Blaze). Responde "acepto el tope" o "quiero quitarlo".
- [ ] **Funda Batman:** ¿para qué modelo de audífonos es? Ejemplos: AirPods 1/2, AirPods 3, AirPods Pro, AirPods Pro 2.
- [ ] **Colores:** ¿de qué color son el control, el reloj retro y el LIGE de dama?
- [ ] **MEVADEN:** ¿es dorado u oro rosa?

### 10.3 Contador de visitas (opcional, gratis)
1. Entra a https://dash.cloudflare.com/sign-up y crea una cuenta.
2. En el menú de la izquierda, toca **Analytics & Logs** > **Web Analytics** (o búscalo arriba con "Web Analytics").
3. Toca **Add a site**, escribe `kirie-technology-93481.web.app` y toca **Done**.
4. Te muestra un código con `"token": "..."`. Copia solo el texto entre comillas del token.
5. En GitHub > https://github.com/JMMM11/KIREITECHNOLOGY/settings/variables/actions > **New repository variable**:
   - Name: `VITE_CF_ANALYTICS_TOKEN`
   - Value: el token
   - Toca **Add variable**.
6. Haz un push o ve a Actions > **Publicar** > **Run workflow**. Las visitas aparecen en Cloudflare > Web Analytics desde el día siguiente.

### 10.4 Avisos de errores (opcional, gratis)
1. Entra a https://sentry.io/signup/ y crea una cuenta. El plan **Developer** es gratis.
2. Crea un proyecto: elige la plataforma **React** y ponle de nombre `kirei`.
3. Te muestra un código con `dsn: "https://...@...sentry.io/..."`. Copia esa dirección completa.
   - Si la pierdes, está en Settings > Projects > kirei > **Client Keys (DSN)**.
4. En GitHub > Variables > **New repository variable**:
   - Name: `VITE_SENTRY_DSN`
   - Value: la dirección
   - Toca **Add variable**.
5. Haz un push o corre **Publicar**. Cuando a un cliente le falle algo, Sentry te manda un correo.
