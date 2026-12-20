# Arquitectura

La tienda es una aplicación de una sola página (SPA) en React. No tiene servidor propio: el navegador habla directo con Firebase, y las reglas de Firestore deciden qué puede leer o escribir cada persona.

## Vista general

```mermaid
flowchart LR
  cliente["Cliente en el navegador"]
  admin["Dueño en /admin"]

  subgraph hosting["Firebase Hosting"]
    web["Tienda compilada: dist/"]
  end

  subgraph firebase["Firebase"]
    auth["Authentication: correo y Google"]
    db[("Firestore")]
    reglas{{"firestore.rules"}}
  end

  cloudinary["Cloudinary: fotos subidas"]
  whatsapp["WhatsApp de la tienda"]

  cliente -->|abre| web
  admin -->|abre| web
  web -->|inicia sesión| auth
  web -->|lee y escribe| reglas
  reglas -->|permite o rechaza| db
  web -->|sube fotos, solo admin| cloudinary
  web -->|mensaje con el pedido o la cita| whatsapp
```

## Capas del código

```mermaid
flowchart TD
  paginas["src/pages: una por ruta"]
  componentes["src/components: piezas de pantalla"]
  contexto["src/context: datos, carrito y cuenta compartidos"]
  servicios["src/services: única puerta a Firebase y Cloudinary"]
  lib["src/lib: lógica pura y probada"]
  datos["src/data: textos, precios y productos locales"]

  paginas --> componentes
  paginas --> contexto
  componentes --> contexto
  contexto --> servicios
  componentes --> lib
  servicios --> lib
  servicios --> datos
  componentes --> datos
```

| Carpeta | Qué hay |
| --- | --- |
| `src/pages` | Inicio, Catálogo, Producto, Carrito, Checkout, Aroma, Anime, Reparaciones, Ayuda, Contacto, Legal, Cuenta, Admin y 404 |
| `src/components/admin` | Panel: productos, pedidos, citas, clientes y comentarios |
| `src/components/cuenta` | Acceso, Mis pedidos, perfil, favoritos, direcciones y seguridad |
| `src/components/tienda` | Tarjetas, detalle, carrito, comentarios y precios |
| `src/components/ui` | Piezas reutilizables: fotos, campos, esqueletos de carga, pantallas de estado |
| `src/components/layout` | Encabezado, pie, navegación móvil, límite de errores y aviso de conexión |
| `src/context` | `DatosContext` (productos), `CarritoContext`, `CuentaContext` |
| `src/services` | `tienda.js` decide si los datos vienen de Firestore o de `src/data/` |
| `src/lib` | Totales, validaciones, armado de pedidos y citas, formato de precios |
| `src/data` | Textos de la tienda, tarifas, productos y textos legales |
| `tests/` | Pruebas de lógica; `tests/reglas/` prueba `firestore.rules` |
| `public/` | Archivos que se copian tal cual: logo, fuentes, íconos, `robots.txt`, `sitemap.xml` |
| `Productos/`, `reparaciones/` | Fotos originales de productos y servicios |

La compilación (`scripts/compilar.mjs`) va a `dist/`, que es lo que publica Firebase Hosting (único destino, con `.github/workflows/deploy.yml`). Copia las fotos originales de productos y su WebP sin pérdida (`Productos/optimizadas/`), las copias livianas de reparaciones y perfumes (`web/`), una página por producto (`producto/<id>/index.html`) con su vista previa para WhatsApp y redes, y genera `sitemap.xml` y `robots.txt` con `SITIO.url`. Colecciones nuevas: `configuracion` (datos comerciales, la edita el admin), `categorias` y `costos` (solo admin). Los pedidos guardan además `pagoEstado`, `historial`, `terminos`, `aceptadoEn` y `factura`.

## Base de datos

```mermaid
erDiagram
  USUARIOS ||--o{ PEDIDOS : "hace (opcional)"
  USUARIOS ||--o{ COMENTARIOS : escribe
  PRODUCTOS ||--o{ COMENTARIOS : recibe
  CONTADORES ||--|| PEDIDOS : numera
  USUARIOS ||--o| ADMINS : "puede tener acceso"

  PRODUCTOS {
    string id
    string nombre
    string categoriaId
    int precioCentavos
    int stock
    string estado "publicado o borrador"
    list fotos
    list variantes
  }
  USUARIOS {
    string uid
    string nombre
    string telefono
    list direcciones
    list favoritos
    timestamp creadoEn
  }
  PEDIDOS {
    string id "KT-1001"
    int numero
    string uid "null sin cuenta"
    string estado
    map cliente
    list items
    int totalCentavos
    timestamp creadoEn
  }
  CONTADORES {
    int ultimo
  }
  ADMINS {
    string uid "id del documento"
    string nombre
    string correo
    timestamp agregadoEn
  }
  CITAS {
    string nombre
    string telefono
    string servicio
    string estado
    timestamp creadoEn
  }
  COMENTARIOS {
    string productoId
    string uid
    string nombre "nombre e inicial"
    string texto
    string estado "pendiente, publicado u oculto"
    timestamp creadoEn
  }
```

Los precios se guardan en centavos (enteros) para evitar errores de redondeo.

## Flujo de un pedido

```mermaid
sequenceDiagram
  actor C as Cliente
  participant W as Tienda
  participant F as Firestore
  participant WA as WhatsApp

  C->>W: Confirma el pedido en Checkout
  W->>F: Transacción: sube contadores/pedidos y crea pedidos/KT-número
  alt Otro cliente tomó el mismo número
    F-->>W: permission-denied
    W->>F: Reintenta con el número siguiente (hasta 8 veces)
  end
  F-->>W: Pedido guardado
  W->>WA: Abre el chat con el resumen del pedido
  W-->>C: Pantalla de éxito con el número y botón para abrir WhatsApp otra vez
  Note over W,C: Si guardar falla, el carrito no se vacía y se muestra el error con opción de reintentar
```

Después, el dueño cambia el estado en `/admin > Pedidos` (recibido, confirmado, enviado, entregado o cancelado) y el cliente con cuenta lo ve en Mis pedidos.

### Pago con tarjeta

Opcional, solo si existe `VITE_PAGOS_URL`. El pedido nace `pendiente` con `pago: 'tarjeta'`; el servidor de `pagos/` (Cloudflare Worker) firma el total leído de Firestore, el cliente paga en la página de Cybersource y el aviso firmado del banco cambia `pagoEstado` a `pagado` o `rechazado`. Detalle y pasos en [PAGOS-TARJETA.md](PAGOS-TARJETA.md).

## Flujo de un comentario

```mermaid
stateDiagram-v2
  [*] --> pendiente: el cliente con cuenta lo envía
  pendiente --> publicado: el admin lo aprueba
  pendiente --> oculto: el admin lo rechaza
  publicado --> oculto: el admin lo retira
  oculto --> publicado: el admin lo vuelve a mostrar
  pendiente --> [*]: borrado por el autor o el admin
  publicado --> [*]: borrado por el autor o el admin
  oculto --> [*]: borrado por el autor o el admin
```

Solo los comentarios `publicado` se ven en la tienda. Al eliminar su cuenta, el cliente borra todos sus comentarios.

## Rutas

| Ruta | Página |
| --- | --- |
| `/` | Inicio |
| `/tecnologia/:categoria?` | Catálogo |
| `/buscar/:q?` | Búsqueda |
| `/producto/:slug` | Detalle del producto |
| `/carrito`, `/checkout` | Carrito y compra |
| `/aroma` | Aroma (perfumes). Muestra "Próximamente" hasta que haya productos en la categoría `aroma` |
| `/anime` | Zona Anime |
| `/reparaciones` | Servicios y citas |
| `/ayuda/:seccion?` | Preguntas frecuentes |
| `/contacto` | Canales de contacto |
| `/legal/:doc?` | Privacidad, términos, envíos y devoluciones |
| `/cuenta/:seccion?/:id?` | Cuenta del cliente |
| `/admin` | Panel de administración |

Las rutas no usan `#`. Firebase Hosting responde `index.html` a cualquier ruta (`rewrites` en `firebase.json`) y por eso `vite.config.js` usa `base: '/'`: con rutas relativas, recargar `/producto/x` buscaría los archivos en `/producto/assets/`.

## Sistema visual

Manual de marca del dueño (noviembre 2026). Los tokens viven en `src/styles/tokens.css` y `tests/contraste.test.js` verifica cada par texto/fondo y las combinaciones permitidas del manual.

- **Paleta (solo esta):** naranja Kirei `#F7931E` (hover `#E5850F`), azul marino `#0B1F33` (medio `#16324F`, noche `#071524`), negro `#111111`; neutros blanco, papel `#F7F5F1`, arena `#EFECE6`, borde `#DDD8CF`, gris texto `#4A4A4A`, gris lema `#666666`; apoyo durazno `#FDEBD3`, cobre `#9A5200`, niebla `#B7C4D3`, hielo `#E4E9EF`, plata `#D8D8D8`; estados éxito, error, info y aviso. Nada de verde, morado, ciruela ni dorado.
- **Proporción 60-30-10:** neutros de fondo, azul marino de marca, naranja solo en botones principales, precios y detalles. Botón naranja con texto negro (nunca blanco). Texto naranja chico sobre fondo claro: cobre.
- **Tipografía:** solo Poppins. 600 en títulos y botones, 400 en textos, 300 en frases grandes.
- **Temas por sección** (una clase en el contenedor que remapea los tokens de rol):
  - `tema-taller` (Reparaciones): marino noche, acentos naranja, texto blanco y niebla.
  - `tema-aroma` (Aroma): papel y durazno, títulos en marino, líneas y etiquetas en cobre, tarjetas blancas con borde fino y la foto sobre arena.
- **Excepciones a propósito:** el logo de Google en el botón de acceso conserva sus colores oficiales, y los marcos metálicos de los teléfonos de la portada y los materiales de la laptop 3D son materiales del dibujo, no colores de marca.
- **Imagen para compartir:** `scripts/og/og.html` con fotos reales (tecnología, perfumes y reparación); se regenera con `node scripts/og/generar.mjs`.
- **Logos (`public/marca/`):** los originales son `kirei-logo-fondo-claro.svg`, `kirei-logo-fondo-oscuro.svg`, `kirei-icono.svg` y `kirei-icono-naranja.svg`. De ellos sale el juego de tamaños fijos, que se regenera con `node scripts/marca.mjs` si cambian los originales:

  | Archivo | Qué es | Para qué |
  | --- | --- | --- |
  | `kirei-logo-64x64.svg` | Ícono naranja, cuadrado | Avatar, favicon grande, firmas |
  | `kirei-logo-120x40.svg` | Logo completo | Espacios chicos: firmas de correo, facturas |
  | `kirei-logo-200x67.svg` | Logo completo | Encabezados, documentos |
  | `kirei-logo-300x100.svg` | Logo completo | Afiches, presentaciones |
  | `kirei-logo-1024x1024.png` | Ícono sobre blanco | Foto de perfil en redes, WhatsApp Business, app |

  Se publican en `https://kirie-technology-93481.web.app/marca/<archivo>`.

## Portada y entrada de las páginas

La portada (`src/pages/Inicio.jsx`) presenta lo que Kirei hace y vende; los productos y los precios viven en cada sección (`/tecnologia`, `/aroma`, `/anime`).

- `HeroKirei`: carrusel de productos (datos en `INICIO.hero`). Frase, cifras y botón a la izquierda; al centro el producto sobre un podio 3D (render de Blender: `scripts/modelo3d/podio.py` hace `public/hero/podio.webp` y `src/data/heroPodio.json`, que dice dónde queda la tapa), con un halo del tono y una palabra gigante detrás; a la derecha el nombre y el contador 01/02. Sin precio, colores, etiqueta ni flechas (pedido del dueño): pasa sola cada 4 s, también con movimiento reducido. El producto son piezas sin fondo (`heroPiezas.json`, de `scripts/hero-piezas.py`) que flotan cada una a su ritmo, siguen al mouse según su cercanía, llevan un reflejo que las barre y entran escalonadas con rebote. Solo CSS más un bucle corto de requestAnimationFrame para el paralaje; sin WebGL. Pasa cada 4 s y se detiene con el mouse encima o el foco dentro. Con movimiento reducido todo queda quieto.
- `QueHacemos`: Tecnología, Reparaciones, Aroma y Anime.
- `Conceptos`: Reparación, Mejoras y Tienda en tres filas tipográficas grandes. La laptop en 3D no está en la portada: vive solo en `/reparaciones`.
- `Aparece` (`src/components/ui`): la entrada de marca (sube desde un desenfoque de 8 px, escalonada 0,15 s). La usan las cabeceras de todas las páginas.

Para agregar otra sección de la tienda (por ejemplo, otra línea de productos): una entrada en `SECCIONES` y otra en `CATEGORIAS` de `src/data/catalogos.js`, un archivo de página como `src/pages/Aroma.jsx`, la ruta en `src/App.jsx`, el enlace en `Header.jsx` y `NavMovil.jsx`, y la ruta en el sitemap de `scripts/compilar.mjs`.

## Laptop 3D del taller (`/reparaciones`)

`src/components/reparaciones/laptop/`, tres archivos con una responsabilidad cada uno:

- `secuencia.js`: el guion, datos puros. Qué pieza sale, hacia dónde (mm), cuándo sale y cuándo vuelve. `estado(t)` devuelve la posición de todo en el segundo `t`. No importa three, así que se prueba en `tests/taller-aroma.test.js`.
- `escena.js`: three. Carga `public/modelos/laptop.glb`, pone luz de estudio (`RoomEnvironment`), aplica el estado a los nodos por nombre y mueve la cámara. Es el único archivo que importa three y se carga con `import()` cuando la sección se acerca a la pantalla: el resto de la web no lo descarga.
- `LaptopTaller.jsx`: el componente. Reproduce el guion solo y en bucle, sin controles (el dueño los pidió fuera). La pantalla se enciende con el logo de Kirei (`public/marca/kirei-logo-fondo-oscuro.svg`). Fuera de pantalla o con la pestaña oculta no dibuja. Con movimiento reducido arranca quieta en la vista desarmada. Si WebGL falla, deja un mensaje y los pasos en texto.

Hay dos modelos: `laptop.glb` (detallado, para escritorio) y `laptop-ligero.glb` (menos polígonos, para celular); los dos traen las leyendas del teclado ANSI de la Framework (el CAD trae las teclas sin leyenda; `construir.py` las ubica por fila y columna). Arrastrar de lado gira la vista y al soltar vuelve sola.

El orden del desarme es el real del equipo: cinco tornillos por debajo, sale la cubierta del teclado y debajo están batería, memoria, SSD, WiFi, disipador con ventilador, placa y altavoces.

**De dónde sale el modelo.** Chasis, pantalla, teclado (78 teclas), trackpad, tarjetas de expansión y batería (4 celdas) son el CAD oficial de Framework Laptop 13, publicado con licencia CC BY 4.0 (https://github.com/FrameworkComputer/Framework-Laptop-13). La licencia obliga a dar crédito: está en Términos, sección de propiedad intelectual (`src/data/textos.js`), y no se debe quitar de ahí. El CAD publicado no trae la placa ni lo que va sobre ella, así que placa base, CPU, disipador, ventilador, RAM, SSD, WiFi, altavoces y tornillos están modelados en `scripts/modelo3d/construir.py` con las medidas de sus estándares (SO-DIMM 69,6 x 30 mm, M.2 2280 y 2230) y la distribución del equipo real. No son una réplica de la placa de Framework y la web lo dice.

**Regenerar el modelo** (solo si se cambia): convertir los STEP del repositorio de Framework con `scripts/modelo3d/step2obj.cjs` (usa `occt-import-js`, que se instala aparte y no es dependencia del proyecto), correr `blender -b -P scripts/modelo3d/construir.py -- <carpeta> <salida.glb>` con Blender 5.3 y pasar el resultado por `gltf-transform optimize --compress quantize`. Se cuantiza y no se usa Draco ni Meshopt a propósito: sus descompresores son WebAssembly y la política de seguridad de `firebase.json` (`script-src 'self'`) los bloquearía.

## Aroma (`/aroma`)

Página propia (`src/pages/Aroma.jsx`, piezas en `src/components/aroma/`) con el tema `tema-aroma`: portada, familias olfativas, catálogo con filtro, ingredientes, recomendador y cierre.

- **Perfumes:** son productos de la categoría Aroma. Los 29 del dueño están en `src/data/productos.js`, con sus fotos en `perfumes/` (copias livianas con `scripts/fotos-web.py`, igual que `Productos/`) y sin precio hasta que lo mande: sin precio, su página pide consultar por WhatsApp (el mismo de toda la web, `SITIO.whatsapp`; Aroma ya no tiene número propio) y no deja agregarlos al carrito. En la tabla de datos llevan las filas `Familia` (Gourmand y dulces, Frutales, Florales, Frescas y acuáticas, Orientales y amaderadas), `Para` (Mujer u Hombre), `Tamaño` (por ejemplo `100 ml`) e `Intensidad` (Suave o Intensa, solo si la descripción lo dice). `datosPerfume` en `src/lib/aroma.js` las lee para los filtros y el recomendador. Los que se creen en `/admin` funcionan igual si llevan esas filas.
- **Portada:** `src/components/aroma/PortadaAroma.jsx`, sin WebGL. Fondo ámbar, "PERFUMES" enorme (el h1 se lee "Aroma: perfumes") y dos frascos sobre un tronco que cruza abajo; los frascos tapan un poco las letras. Al pasar el mouse o el dedo por el tronco le brota musgo, que se apaga solo en ~1 s (un canvas pinta `tronco-musgo.webp` con una máscara de pincel); sin pasar no hay musgo. Capas en `public/aroma/`: `tronco.webp`, `tronco-musgo.webp`, `frasco-kirei.webp` (ámbar, cuadrado) y `frasco-rosa.webp` (redondo, rosado); los dos llevan la etiqueta AROMA con el logo de Kirei. El tronco viene del proyecto PLanta del dueño (`Productos/hero aroma/log-bare.webp` y `log-moss.webp`); los frascos los renderiza `scripts/modelo3d/portada-aroma.py` en Blender 5.3 (el cuadrado sale de `scripts/modelo3d/frasco.glb`, que exporta `frasco.py`). `scripts/modelo3d/aroma-capas.py` gira, recorta y entona el tronco y separa los frascos. Con movimiento reducido no hay musgo ni animaciones. Los frascos son decorativos, no productos en venta.
- **Sin foto:** un perfume sin foto se dibuja con `Frasco.jsx` (silueta, color de su familia e iniciales).
- **Recomendador:** `recomendar` puntúa cada perfume del catálogo visible con las cuatro respuestas y devuelve los de mayor puntaje. No hay azar.
- El ícono de Aroma (`src/components/ui/IconoAroma.jsx`) es el único propio; el resto son Bootstrap Icons.
