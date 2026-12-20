# Pago con tarjeta (Botón de Pago de Banco General)

La web ya tiene el código del pago con tarjeta, pero está apagado. La opción "Tarjeta de crédito o débito" aparece en el checkout, la ayuda y el pie de página solo cuando existe la variable `VITE_PAGOS_URL` en GitHub. Hasta entonces la tienda sigue igual que antes.

## Cómo funciona

1. El cliente elige **Tarjeta** en el checkout y toca **Pagar $X con tarjeta**.
2. La web guarda el pedido como `pendiente` (con `pago: 'tarjeta'`) y le pide al servidor de pagos que lo firme.
3. El servidor lee el total **desde Firestore** (no confía en el navegador), firma los datos con la `secret_key` y responde.
4. El cliente va a la página segura de Cybersource (la pasarela de Banco General), escribe la tarjeta y paga. La tarjeta nunca pasa por la web ni por el servidor.
5. El banco avisa al servidor (`/aviso`) y devuelve al cliente (`/respuesta`). En los dos casos el servidor comprueba la firma:
   - Firma válida, `ACCEPT`, mismo monto y USD: el pedido pasa a `pagado`.
   - `DECLINE`: el pedido queda `rechazado` y el cliente puede intentar otra vez.
   - Firma falsa o datos que no cuadran: no se toca nada.
6. El cliente ve `/pago` con el resultado y un botón para ver sus pedidos o escribir por WhatsApp.

Reembolsos y consultas se hacen a mano en el Business Center de Cybersource.

## Piezas

| Pieza | Dónde |
|---|---|
| Servidor (Cloudflare Worker, gratis sin tarjeta) | `pagos/` |
| Firma y validación de la respuesta | `pagos/src/firma.js` |
| Escritura en Firestore con la cuenta de servicio | `pagos/src/firestore.js` |
| Rutas `/firmar`, `/respuesta`, `/aviso` | `pagos/src/index.js` |
| Configuración no secreta | `pagos/wrangler.toml` |
| Envío al banco desde la web | `src/services/pagos.js` |
| Página de vuelta | `src/pages/Pago.jsx` (`/pago`) |
| Pruebas | `tests/pagos.test.js`, `tests/pagos-servidor.test.js` |

## Secretos

Nunca van en el código, en el repo ni en el chat. Se guardan solo en Cloudflare:

| Nombre | Qué es |
|---|---|
| `CLAVE_ACCESO` | access_key del perfil de Secure Acceptance |
| `CLAVE_SECRETA` | secret_key del perfil de Secure Acceptance |
| `CUENTA_SERVICIO` | JSON de una llave de la cuenta de servicio de Firebase |

El `profile_id` no es secreto: va en `PERFIL_ID` dentro de `pagos/wrangler.toml`.

## Pasos del dueño

### 1. Crear la cuenta de Cloudflare (gratis)
1. Entra a https://dash.cloudflare.com/sign-up y crea la cuenta. No pide tarjeta.
2. En VS Code abre una terminal (**Terminal > New Terminal**) y escribe:
   ```
   cd pagos
   npx wrangler login
   ```
3. Se abre el navegador: toca **Allow**. Vuelve a VS Code.

**Si conectaste el repositorio de GitHub en Cloudflare** (proyecto `kireitechnology`, se publica solo con cada push): en **Workers y Pages > kireitechnology > Configuración > Compilación**, edita la configuración y pon:
- **Directorio raíz:** `pagos`
- **Comando de compilación:** vacío
- **Comando de implementación:** `npx wrangler deploy`

Sin el directorio raíz, Cloudflare compila toda la tienda y falla con "The `assets` property in your configuration is missing the required `directory` property". La tienda se sigue publicando en Firebase, no en Cloudflare.

### 2. Cuando llame Banco General
Pídeles:
- El **Botón de Pago con Secure Acceptance Hosted Checkout**.
- Acceso al **Business Center de pruebas** (test).
- Que activen **3-D Secure** y la moneda **USD**.

### 3. Crear el perfil en el Business Center de pruebas
1. Entra al Business Center de pruebas con el usuario que te den.
2. Ve a **Payment Configuration > Secure Acceptance Settings** y toca **New Profile**.
3. Tipo **Hosted Checkout**. Ponle un nombre (por ejemplo "Kirei web").
4. En **Customer Response**, en la página de respuesta personalizada, pon: `https://kireitechnology.<tu-subdominio>.workers.dev/respuesta`
5. En **Merchant Notifications**, en la URL de POST, pon: `https://kireitechnology.<tu-subdominio>.workers.dev/aviso`
   (El subdominio lo ves después del paso 5. Puedes volver y completar estas dos URL; el servidor también las envía en cada pago.)
6. En **Security**, crea una llave. Te muestra el **Access Key** y el **Secret Key**. No los pegues en el chat.
7. Guarda y **activa** el perfil. Copia el **Profile ID**.

### 4. Cargar los secretos en Cloudflare
En la terminal, dentro de `pagos`:
```
npx wrangler secret put CLAVE_ACCESO
npx wrangler secret put CLAVE_SECRETA
```
Cada uno te pide el valor: pégalo y presiona Enter.

Para la cuenta de servicio:
1. En https://console.firebase.google.com elige **kirie-technology**.
2. Engranaje > **Configuración del proyecto** > pestaña **Cuentas de servicio** > **Generar nueva clave privada** > **Generar clave**. Se descarga un `.json`.
3. Muévelo a la carpeta `pagos` y llámalo `llave.json`. En la terminal (PowerShell):
   ```
   Get-Content llave.json -Raw | npx wrangler secret put CUENTA_SERVICIO
   Remove-Item llave.json
   ```
   El segundo comando borra el archivo para que no se suba por error.

### 5. Poner el Profile ID y publicar el servidor
1. Abre `pagos/wrangler.toml` y pon el Profile ID entre las comillas de `PERFIL_ID = ""`.
2. En la terminal, dentro de `pagos`:
   ```
   npx wrangler deploy
   ```
3. Al final muestra la dirección, algo como `https://kireitechnology.<tu-subdominio>.workers.dev`. Ábrela: debe decir "Kirei pagos".

### 6. Encender la opción en la web
1. Abre https://github.com/JMMM11/KIREITECHNOLOGY/settings/variables/actions y toca **New repository variable**:
   - Name: `VITE_PAGOS_URL`
   - Value: la dirección del paso 5 (sin `/` al final).
2. Ve a https://github.com/JMMM11/KIREITECHNOLOGY/actions > **Publicar** > **Run workflow** > **Run workflow**. Espera el verde.

### 7. Probar con tarjetas de prueba
1. Haz un pedido en la web con **Tarjeta**.
2. Usa una tarjeta de prueba de Cybersource (Banco General te da la lista).
3. Revisa en `/admin > Pedidos` que el pedido quedó **pagado**.
4. Prueba también una tarjeta rechazada y el botón **Cancelar** de la página del banco.

### 8. Pasar a producción
Cuando Banco General apruebe:
1. Crea el perfil igual en el Business Center **de producción** (paso 3) y vuelve a cargar `CLAVE_ACCESO` y `CLAVE_SECRETA` (paso 4).
2. En `pagos/wrangler.toml` cambia `ENTORNO = "pruebas"` por `ENTORNO = "produccion"` y el `PERFIL_ID` por el de producción.
3. `npx wrangler deploy` otra vez.

## Para probar desde la PC
1. En `pagos/wrangler.toml` pon `ORIGENES_EXTRA = "http://localhost:5199"` y publica.
2. Arranca la web con `VITE_PAGOS_URL=https://kireitechnology.<sub>.workers.dev npx vite --port 5199`.

## Sin verificar
- Que la página del banco acepte `LOCALE = "es"`. La documentación solo muestra `en` / `en-us`. Si sale en inglés o da error, cambia `LOCALE` a `es-us` o `en-us` en `wrangler.toml`.
- La comisión de Banco General: no está publicada. Pregúntala en la llamada.
