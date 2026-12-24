# Programación segura: ISO/IEC 27001 (control 8.28) e ISO/IEC 5055

Regla del dueño (24 dic 2026): **todo cambio de esta web tiene que cumplir este documento.** El CI lo revisa en cada push y, si falla, la web no se publica.

## Qué significa "cumplir" aquí

- **Kirei Technology no tiene la certificación ISO 27001.** La entrega un auditor externo a una empresa, por todo su sistema de gestión (políticas, riesgos, personas, proveedores), no a una página web. No decir en la tienda ni a clientes "certificados ISO 27001".
- **Lo que sí hay:** prácticas alineadas con el control 8.28 del Anexo A, con evidencia en el repositorio.
- **ISO/IEC 5055:2021** mide el código contando debilidades (CWE) en seguridad, fiabilidad, eficiencia y mantenibilidad. Aquí se cubre una parte con herramientas gratis. No es una medición oficial: para eso hace falta una herramienta conforme a la norma.
- El texto completo de las dos normas es de pago. Este documento se hizo con resúmenes públicos, no con el texto oficial.

## Reglas para programar

1. **La pantalla nunca protege.** Todo permiso o precio se valida en `firestore.rules` o en `pagos/`.
2. **Validar lo que entra:** tipo, tamaño y valores permitidos. También lo que viene de Firestore cuando toca archivos o direcciones.
3. **De una respuesta firmada, usar solo los campos firmados** (`leerRespuesta` en `pagos/src/firma.js`).
4. **Nunca** `eval`, `new Function`, `innerHTML` ni `dangerouslySetInnerHTML`.
5. **Ningún secreto en el código, commits, documentos ni chat.** Van en GitHub Secrets o en Cloudflare. Los `VITE_*` son públicos.
6. **Datos personales:** pedir lo mínimo, no escribirlos en la consola ni en el repositorio.
7. **Errores:** mensaje claro al cliente, sin detalles internos. Un `catch` vacío lleva un comentario que diga por qué.
8. **Dependencias:** solo si hacen falta. Acciones de GitHub fijadas por commit y `firebase-tools` por versión.
9. **Cada regla o arreglo de seguridad lleva su prueba**, que debe fallar sin el arreglo.
10. **No apagar una regla para que pase el CI.** Los topes de complejidad de `eslint.config.js` pueden bajar, nunca subir.

## Control 8.28: qué pide y dónde está

| Parte | Cómo se cumple | Evidencia |
| --- | --- | --- |
| Planear | Reglas escritas y leídas en cada sesión | Este documento, `CLAUDE.md`, `docs/SEGURIDAD.md` |
| Programar | Patrones inseguros bloqueados | `eslint.config.js`, `npm run revisar` |
| Verificar | Pruebas, reglas en emulador y análisis de seguridad | `tests/`, `.github/workflows/ci.yml`, `codeql.yml` |
| Componentes de terceros | Dependencias revisadas y actualizadas | `npm audit` en el CI, `.github/dependabot.yml` |
| Mantener | Canal de reporte y revisión semanal | `SECURITY.md`, CodeQL cada lunes |

## ISO/IEC 5055: qué se revisa

| Característica | Debilidades (ejemplos) | Quién lo revisa |
| --- | --- | --- |
| Seguridad | CWE-79 (XSS), CWE-22 (rutas), CWE-345 (datos sin verificar), CWE-798 (claves en el código), CWE-319 (sin cifrar) | ESLint, `tests/seguridad.test.js`, `tests/pagos*.test.js`, CodeQL |
| Fiabilidad | Variables sin usar o sin definir, código inalcanzable, comparaciones dudosas, efectos de React mal declarados | ESLint, CodeQL |
| Eficiencia | Sin regla automática específica. Lo cubren en parte los límites de consultas y de tamaño de fotos | Revisión a mano |
| Mantenibilidad | CWE-1080 (archivos de más de 1000 líneas), CWE-1121 (complejidad mayor de 20), CWE-561 (código muerto) | ESLint |

## Qué detiene la publicación

- **Detiene:** `npm audit` (alta o crítica), `npm run revisar`, `npm test`, reglas de Firestore y compilación.
- La publicación diaria y la manual comprueban antes que el CI de ese commit esté en verde.
- **Solo avisa:** CodeQL. Sus resultados salen en GitHub > Security > Code scanning.

## Revisión del 24 dic 2026

| Hallazgo | Gravedad | Estado |
| --- | --- | --- |
| Pago con tarjeta: se podía marcar un pedido como pagado añadiendo `decision=ACCEPT` a los datos que entrega `/firmar` (CWE-345) | Alta; no explotable hoy porque el servidor no tiene las claves del banco | Corregido y con prueba |
| `websocket-driver` con vulnerabilidades críticas (llega con Firebase) | Crítica según npm | Actualizado |
| La publicación diaria subía código aunque el CI estuviera en rojo | Media | Corregido |
| Al compilar, una foto o dirección con `..` desde el panel podía leer o escribir fuera de su carpeta (CWE-22) | Baja: solo un administrador | Corregido y con prueba |
| Perfil: teléfono sin límite y listas sin comprobar el tipo | Baja | Corregido en `firestore.rules` y con prueba |
| Acciones de GitHub y `firebase-tools` sin versión fija, con la llave de publicación a mano | Baja | Fijadas |
| La CSP permitía un dominio de Apple que ya no se usa | Informativa | Quitado |

### Falta

- **Complejidad mayor de 20 en 6 funciones:** Checkout (46), DetalleProducto (40), PedidosAdmin (30), configuracion (25), Catalogo (24) y Campo (22). Tienen tope para que no crezcan. Dividirlas es un trabajo aparte.
- **La CSP acepta cualquier `*.workers.dev`.** Cambiarlo por la dirección exacta al activar el pago con tarjeta.
- **App Check y límite de intentos:** hoy un script puede crear muchos pedidos o citas falsos. Ver "Controles pendientes" en `SEGURIDAD.md`.
- **Productos:** las reglas no validan la forma del producto, confían en el administrador.
- Contraseña del admin, llave de la cuenta de servicio y verificación en dos pasos (`PENDIENTES.md`, pasos 3 y 4).

## Fuentes

- [ISO/IEC 5055:2021](https://www.iso.org/standard/80623.html) y [CISQ](https://www.it-cisq.org/webinars/iso-5055-automated-source-code-quality-measures)
- [Control 8.28, ISMS.online](https://isms.online/iso-27002/control-8-28-secure-coding) y [Advisera](https://advisera.com/iso27001/control-8-28-secure-coding/)
