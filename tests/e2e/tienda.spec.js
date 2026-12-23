// Flujos completos de cliente en un navegador real, sin Firebase (productos de src/data/). npm run test:e2e
import { expect, test } from '@playwright/test';

// Errores de consola o archivos que no cargan hacen fallar la prueba: la tienda no debe tener ninguno.
test.beforeEach(async ({ page }, info) => {
  info.errores = [];
  page.on('pageerror', (e) => info.errores.push(`excepción: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') info.errores.push(`consola: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('wa.me')) info.errores.push(`${r.status()} ${r.url()}`); });
});
test.afterEach(async ({}, info) => { expect(info.errores, 'errores en la página').toEqual([]); });

const precio = (page) => page.getByRole('main').locator('p').filter({ hasText: /^\$|^Desde \$/ }).first();

test('la portada carga con sus secciones y el carrusel de marcas', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kirei Technology');
  // Carrusel del hero: sin flechas, pasa solo cada 7 s y el botón lleva a la ficha del producto que se ve.
  const hero = page.getByRole('region', { name: 'Productos destacados' });
  await expect(hero.getByText('Audífonos inalámbricos Pokémon Gengar y Vulpix')).toBeVisible();
  await expect(hero.getByRole('link', { name: 'Ver producto' })).toHaveAttribute('href', '/producto/audifonos-pokemon-gengar-vulpix');
  await expect(hero.getByRole('button', { name: /Producto (anterior|siguiente)/ })).toHaveCount(0);
  await expect(hero.getByText('Bocina Bluetooth Pokémon Gengar y Vulpix')).toBeVisible({ timeout: 10000 });
  await expect(hero.getByRole('link', { name: 'Ver producto' })).toHaveAttribute('href', '/producto/bocina-gengar');
  await expect(page.getByRole('heading', { name: 'Marcas con las que trabajamos.' })).toBeVisible();
  const cinta = page.getByRole('list', { name: 'Marcas' });
  // La cinta nunca está quieta (es infinita): se llega a ella por su título.
  await page.locator('#marcas-titulo').scrollIntoViewIfNeeded();
  // Los 8 logos con nombre (la copia repetida para el bucle está oculta a lectores de pantalla).
  await expect(cinta.getByRole('img')).toHaveCount(8);
  await expect(cinta.getByRole('img', { name: 'Lenovo' })).toHaveCount(1);
  // La cinta se mueve sola y sigue aunque el mouse pase por encima (sin botón de pausa).
  const posicion = () => cinta.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  await expect(page.getByRole('button', { name: /Pausar|Reanudar/ })).toHaveCount(0);
  await cinta.hover({ force: true });   // force: la cinta nunca está quieta
  const antes = await posicion();
  await page.waitForTimeout(600);
  expect(await posicion()).not.toBe(antes);
  // Ninguna página debe moverse de lado en el celular.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});

test('el buscador encuentra productos y avisa cuando no hay resultados', async ({ page }) => {
  await page.goto('/tecnologia');
  const campo = page.getByRole('main').getByRole('searchbox', { name: 'Buscar productos' });
  await campo.fill('lenovo');
  await expect(page.getByRole('main').getByRole('heading', { level: 3 })).toHaveCount(2);
  await campo.fill('zzzz-no-existe');
  await expect(page.getByText('No encontramos productos con esos filtros.')).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(campo).toHaveValue('');
});

test('el carrito usa el color elegido', async ({ page }) => {
  await page.goto('/producto/heart-buds');
  await expect(precio(page)).toHaveText('$25.00');
  await page.getByTitle('Rosado').click();
  await expect(precio(page)).toHaveText('$25.00');
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await page.goto('/carrito');
  await expect(page.getByRole('main')).toContainText('Heart Buds');
  await expect(page.getByRole('main')).toContainText('Rosado');
  await expect(page.getByRole('main')).toContainText('$25.00');
});

test('los productos de entrega inmediata no dicen que son por pedido', async ({ page }) => {
  await page.goto('/producto/heart-buds');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Audífonos inalámbricos Heart Buds');
  await expect(page.getByText(/Producto por pedido/)).toHaveCount(0);
});

test('checkout: se puede pedir con PayPal y el mensaje lo dice', async ({ page, context }) => {
  await page.goto('/producto/heart-buds');
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await page.goto('/checkout');
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Ana Pérez');
  await page.locator('input[type="tel"]').fill('6123 4567');
  await page.getByRole('button', { name: /Continuar a entrega/ }).click();
  await page.getByRole('button', { name: /Continuar a pago/ }).click();
  await page.getByRole('radio', { name: /PayPal/ }).check();
  await expect(page.getByText(/solicitud de pago de PayPal por WhatsApp/)).toBeVisible();
  await page.getByRole('checkbox', { name: /acepto que Kirei Technology/i }).check();
  await page.getByRole('checkbox', { name: /Acepto los términos y condiciones/i }).check();
  await context.route(/wa.me|whatsapp.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }));
  const whatsapp = context.waitForEvent('page');
  await page.getByRole('button', { name: /Enviar pedido de .* por WhatsApp/ }).click();
  expect(decodeURIComponent((await whatsapp).url())).toContain('Pago: PayPal');
  await expect(page.getByRole('heading', { name: /Pedido .* recibido/ })).toBeVisible();
});

test('checkout: valida los datos, bloquea contra entrega bajo el mínimo y confirma el pedido', async ({ page, context }) => {
  await page.goto('/producto/heart-buds');
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await page.goto('/checkout');
  const continuar = page.getByRole('button', { name: /Continuar a entrega/ });
  await continuar.click();
  await expect(page.locator('legend', { hasText: 'Tus datos' })).toBeVisible();
  await expect(page.locator('.error-campo').first()).toBeVisible();
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Ana Pérez');
  await page.locator('input[type="tel"]').fill('6123 4567');
  await continuar.click();
  await page.getByRole('button', { name: /Continuar a pago/ }).click();
  await expect(page.getByRole('radio', { name: /Contra entrega/ })).toBeDisabled();
  await expect(page.getByText(/Búscanos como @kireitechnology/)).toBeVisible();
  const enviar = page.getByRole('button', { name: /Enviar pedido de \$25\.00 por WhatsApp/ });
  await enviar.click();
  await expect(page.getByText('Marca la casilla para que podamos usar tus datos en este pedido.')).toBeVisible();
  await page.getByRole('checkbox', { name: /acepto que Kirei Technology/i }).check();
  await expect(page.getByText('Para comprar, acepta los términos y condiciones.')).toBeVisible();
  await page.getByRole('checkbox', { name: /Acepto los términos y condiciones/i }).check();
  // Transferencia: muestra cómo pagar sin inventar datos bancarios (sin configurar, se piden por WhatsApp).
  await page.getByRole('radio', { name: /Transferencia bancaria/ }).check();
  await expect(page.getByText('Te enviamos los datos de la cuenta por WhatsApp al confirmar tu pedido.')).toBeVisible();
  // WhatsApp no se abre de verdad: la prueba no sale a internet, solo revisa el mensaje armado.
  await context.route(/wa.me|whatsapp.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }));
  const whatsapp = context.waitForEvent('page');
  await enviar.click();
  const ventana = await whatsapp;
  const url = decodeURIComponent(ventana.url());
  expect(url).toContain('wa.me/50761560839');
  expect(url).toContain('1 x Audífonos inalámbricos Heart Buds (Rojo): $25.00');
  expect(url).toContain('Pago: Transferencia bancaria');
  await ventana.close();
  await expect(page.getByRole('heading', { name: /Pedido .+ recibido\./ })).toBeVisible();
  await expect(page.getByText(/Pago por transferencia:/)).toBeVisible();
  await page.goto('/carrito');
  await expect(page.getByText('Tu carrito está vacío.')).toBeVisible();
});

test('los enlaces directos y las rutas que no existen responden bien', async ({ page }) => {
  await page.goto('/producto/mevaden-132-dorado');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Reloj inteligente MEVADEN 1.32" dorado');
  await page.goto('/anime');   // los Pokémon de tecnología también salen en Anime
  await expect(page.getByRole('heading', { name: 'Bocina Bluetooth Pokémon Gengar y Vulpix' })).toBeVisible();
  await page.goto('/legal/privacidad');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Política de privacidad');
  // Sin responsable ni RUC configurados, los documentos legales se marcan como borrador y no inventan datos.
  // Devoluciones tiene página propia; la dirección vieja lleva a la nueva y el pie la enlaza.
  await page.goto('/legal/devoluciones');
  await expect(page).toHaveURL(/\/devoluciones$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Política de devoluciones y garantía');
  await expect(page.getByText(/dentro de los 7 días siguientes a la entrega, si el producto está sin usar y en su empaque/)).toBeVisible();
  await expect(page.getByText(/Los perfumes abiertos no tienen devolución/)).toBeVisible();
  await expect(page.getByText(/El reembolso se hace por transferencia bancaria/)).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Devoluciones' })).toHaveAttribute('href', '/devoluciones');
  await page.goto('/legal/terminos');
  await expect(page.getByText(/Borrador en revisión/)).toBeVisible();
  await expect(page.getByText(/operada por \[pendiente: nombre del responsable\], con RUC \[pendiente\]/)).toBeVisible();
  await expect(page.getByText(/Transferencia bancaria: los datos de la cuenta/)).toBeVisible();
  await page.goto('/ayuda/por-pedido');
  await expect(page.getByText('Búscanos en Yappy como @kireitechnology.', { exact: false })).toBeVisible();
  await page.goto('/producto/no-existe');
  await expect(page.getByRole('heading', { name: 'Este producto ya no está.' })).toBeVisible();
  await page.goto('/esta-pagina-no-existe');
  await expect(page.getByRole('heading', { name: 'Aquí no hay señal.' })).toBeVisible();
});

test('Aroma muestra los perfumes con filtros y recomendador', async ({ page }) => {
  await page.goto('/');
  // Menú de escritorio o barra del teléfono: Aroma siempre está a un toque.
  await expect(page.getByRole('link', { name: 'Aroma' }).first()).toBeVisible();
  await page.goto('/aroma');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('PERFUMES');
  // Los perfumes del dueño, con filtro por género y por familia.
  await page.getByRole('group', { name: 'Filtrar por género' }).getByRole('button', { name: 'Hombre' }).click();
  await page.getByRole('group', { name: 'Filtrar por familia' }).getByRole('button', { name: 'Frescas y acuáticas' }).click();
  await expect(page.getByRole('heading', { level: 3, name: 'Voyage Intense' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Eclaire' })).toHaveCount(0);
  // Sin precios: es una exhibición, y el pedido va al WhatsApp de la tienda.
  await expect(page.getByText(/Precio/)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Pedir por WhatsApp' }).first()).toHaveAttribute('href', /wa\.me\/50761560839/);
  // Recomendador: hombre, fresco, intenso y acuático lleva a Voyage Intense.
  for (const opcion of ['Hombre', 'Frescos', 'Intensas', 'Frescas y acuáticas']) await page.getByRole('radio', { name: opcion, exact: true }).check();
  await expect(page.getByRole('status').getByRole('link', { name: /Voyage Intense/ })).toBeVisible();
  // La página de un perfume tampoco muestra precio y pide al WhatsApp de la tienda.
  await page.goto('/producto/lattafa-eclaire');
  await expect(page.getByText(/Precio/)).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Pedir por WhatsApp al \+507 6156-0839/ })).toHaveAttribute('href', /wa\.me\/50761560839/);
});

test('la laptop 3D vive solo en reparaciones, carga y se reproduce sola', async ({ page }) => {
  // La animación avanza con los cuadros que alcanza a dibujar: con todas las pruebas a la vez el CPU va lento.
  test.slow();
  await page.goto('/');
  await expect(page.locator('#taller-titulo')).toHaveCount(0);            // en la portada no hay laptop
  await expect(page.getByRole('heading', { level: 3, name: 'Reparación' })).toBeVisible();
  await page.goto('/reparaciones');
  await page.locator('#taller-titulo').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-fase="lista"]')).toHaveCount(1, { timeout: 60_000 });
  await expect(page.locator('[data-fase] canvas')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Pausar|Reproducir|Reiniciar/ })).toHaveCount(0);   // sin controles: es automática
  // Avanza sola: del diagnóstico (0 a 5 s) pasa al desarme.
  await expect(page.locator('li[aria-current="step"]')).toContainText('Desarme', { timeout: 45_000 });
  await expect(page.getByText('El precio depende de lo que necesite tu equipo.')).toBeVisible();
});

test('con movimiento reducido la laptop 3D queda quieta y desarmada', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('http://localhost:' + (process.env.PUERTO ?? '5190') + '/reparaciones');
  await page.locator('#taller-titulo').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-fase="lista"]')).toHaveCount(1, { timeout: 60_000 });
  await page.waitForTimeout(1200);
  await expect(page.locator('li[aria-current="step"]')).toContainText('Reparación y mejora');
  await ctx.close();
});
