# Traspaso de sesión (7 dic 2026)

Para la próxima sesión de Claude: leer este archivo y `KIREI.md` (contexto completo del proyecto), mirar los archivos de la sección 3 y seguir desde la sección 6.

## 1. Objetivo

Cambiar la portada de los "teléfonos 3D" (al dueño le parecía complicada) por un carrusel de productos estilo vitrina:

- Info a la izquierda: etiqueta, título, frase, cifras en una tarjeta de vidrio, precio y botón "Ver producto".
- Producto a la derecha en 2.5D: la foto se mueve según su mapa de profundidad.
- Referencia del dueño: landing de audífonos "HeadPhone" de Han Nguyen (fondo morado oscuro, cifras grandes, precio y botón).
- Productos: audífonos Pokémon Gengar y bocina Pokémon Gengar/Vulpix. Las fotos y los mapas de profundidad salieron de los dos HTML que mandó el dueño.

## 2. Cómo va todo

- Hecho y probado, falta el commit y el push del dueño.
- Pruebas: `npm test` 73 de 73, `npx playwright test` 18 de 18 (escritorio y celular), `npm run build` sin errores.
- Revisado con capturas a 1440 x 900 y 390 x 844: las dos diapositivas se ven bien.

## 3. Archivos que toca

| Archivo | Qué es |
|---|---|
| `src/components/inicio/HeroKirei.jsx` | El carrusel: estado, pasa solo cada 7 s, pausa con mouse o foco, flechas y barras de progreso. |
| `src/components/inicio/HeroKirei.module.css` | Diseño. Corte a 900 px: en celular la foto va arriba y la info debajo. |
| `src/components/inicio/escenaProfundidad.js` | Nuevo. WebGL puro (sin three): shader de paralaje con mapa de profundidad y fundido entre diapositivas. |
| `src/data/textos.js` | `INICIO.hero`: una entrada por diapositiva. Reemplaza a `INICIO.destacado`. |
| `public/hero/*.webp` | Fotos 1376 x 768 y sus mapas de profundidad (sin pérdida). |
| `tests/e2e/tienda.spec.js` | La prueba de la portada ahora revisa el h1 nuevo, la flecha y el enlace al producto. |
| `KIREI.md`, `docs/ARQUITECTURA.md` | Explican el hero nuevo. |

Borrados porque solo servían al hero viejo:

- `TelefonosHero.jsx`, `TelefonosHero.module.css` y `escenaTelefonos.js`.
- `public/destacado/`.
- `scripts/fotos-destacado.py`.

## 4. Qué ha cambiado

- La portada ya no carga three: la escena nueva es un solo shader de WebGL puro.
- Los datos salen del producto real (`useDatos`, con `productos.js` de respaldo). El nombre, el precio y el enlace `/producto/<slug o id>` siguen solos a Firestore.
- Las cifras de cada diapositiva son reales:
  - Bocina: 5 W, 6 h, BT 5.4, 197 g.
  - Audífonos: no tienen cifras técnicas en los datos, así que muestran "Sin cables", "Estuche" y "2 diseños". No se inventaron números.
- Accesibilidad:
  - Región "Productos destacados" con diapositivas etiquetadas.
  - Botones de 44 px.
  - Pausa con el foco.
  - Con movimiento reducido no pasa solo ni se mueve.
  - Sin WebGL se ve la foto fija.
- El h1 de la portada ahora es "Kirei Technology · Tecnología sin complicarte en Panamá".

## 5. Qué falló y por qué (DESCARTADO)

- **DESCARTADO:** `loseContext()` al destruir la escena.
  - React en modo estricto monta el componente dos veces y vuelve a usar el mismo `<canvas>`. Con el contexto perdido, el lienzo quedaba en blanco.
  - Ahora `destruir()` solo borra texturas y programa.
- **DESCARTADO:** espacios de 18, 20 y 28 px.
  - `tests/espacios.test.js` exige múltiplos de 8 en padding, margin y gap.
- **DESCARTADO:** Playwright con su Chromium propio, porque no está instalado. Usar `channel: 'chrome'`, como en `playwright.config.js`.
- **DESCARTADO:** `waitUntil: 'networkidle'`. Nunca llega, por las escuchas de Firebase. Usar `'load'`.
- **No es un error:** en Chrome sin GPU (pruebas) el fundido tarda varios segundos. Avanza por cuadro y el render por software es lento. Con GPU dura 1,1 s.

## 6. Siguiente paso

1. El dueño corre los comandos git que se le dieron (commit y push a main). El deploy publica solo.
2. Revisar en el celular real que la foto 2.5D se vea fluida. Si va lenta en teléfonos viejos, bajar los pasos del bucle del shader de 8 a 4 (`escenaProfundidad.js`).
3. Para agregar otro producto al carrusel:
   - Foto 1376 x 768, con el producto a la derecha y fondo oscuro a la izquierda.
   - Su mapa de profundidad en gris (blanco = cerca).
   - Las dos en `public/hero/` como .webp.
   - Una entrada nueva en `INICIO.hero`, con cifras ciertas.
4. Pendientes generales del dueño: ver "Pendientes del dueño" en `KIREI.md`.
   - Sigue abierta la pregunta de si se sacan del feed de Google Shopping los 5 productos con personajes con licencia.
   - Ojo: el carrusel nuevo también muestra productos Pokémon.
