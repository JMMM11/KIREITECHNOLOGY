// Datos fijos de la tienda y valores INICIALES de los comerciales. Teléfono, WhatsApp, Yappy, correo, dirección,
// lema, responsable, RUC, DV, aviso de operación, banco, franja, legal, versiones de privacidad y términos y TARIFAS se editan en /admin > Configuración (Firestore configuracion/tienda)
// y src/lib/configuracion.js los aplica sobre estos objetos al cargar la tienda.
export const SITIO = {
  nombre: 'Kirei Technology',
  // Dirección principal de la tienda, sin "/" al final. Al comprar un dominio, cambia solo esta línea
  // (la usan index.html, el sitemap y robots.txt) y sigue docs/OPERACION.md > Dominio propio.
  url: 'https://kirie-technology-93481.web.app',
  lema: 'POWER UP YOUR BEST SELF',
  telefono: '+507 6156-0839',
  whatsapp: '50761560839',
  correo: '', // [pendiente]: lo pone el dueño en Configuración
  instagram: ['kireitechnology'], // cuentas de Instagram, sin @
  direccion: 'Panamá Oeste', // zona o dirección comercial (Configuración)
  // Datos legales y bancarios: vacíos = [pendiente]. Nunca inventarlos; los llena el dueño en Configuración.
  responsable: '',
  ruc: '',
  dv: '',
  aviso: '', // número del Aviso de Operación (MICI)
  banco: { banco: '', titular: '', tipo: '', numero: '' },
  ubicacion: 'Tienda en línea desde Panamá Oeste',
  ubicacionPendiente: false, // sin local abierto al público: se vende solo en línea
  garantia: 'Garantía de 30 días por defectos de fábrica, con revisión técnica.',
  cobertura: 'Envíos solo dentro de Panamá.',
  pagoEnLinea: 'Yappy',
  yappy: '@kireitechnology', // usuario de Yappy de la tienda (imagen de pedidos del dueño)
  // Cómo se paga un pedido con Yappy, tal como lo explica la tienda.
  pasosPedido: [
    'Escríbenos por WhatsApp con el artículo que te interesa.',
    'Búscanos en Yappy como @kireitechnology.',
    'Abona el 50% del artículo.',
    'Envíanos el comprobante por WhatsApp.',
  ],
  tiempoPorPedido: 'Los productos abonados llegan en 15 días (sin contar fines de semana). El saldo pendiente se paga al entregar el producto. Si no llega en ese plazo, te devolvemos el abono.',
  // Mientras sea true se muestran los estados de ejemplo y un aviso. Al lanzar, poner en false.
  vistaPrevia: false,
  // Versión de la política de privacidad que acepta el cliente. Cámbiala al cambiar la política: queda guardada en cada pedido y cuenta.
  versionPrivacidad: '2026-11',
  // Versión de los términos y condiciones que acepta el cliente en el checkout (se guarda en cada pedido).
  versionTerminos: '2026-11',
  // UID del dueño: el único que da acceso al panel a otras personas. Debe coincidir con firestore.rules.
  duenoUid: 'SiAnST1DF5RATL2pq75ehocMwD73',
  // Franja de Inicio (garantía, retiro, envío, contra entrega). Los montos de envío y contra entrega salen de TARIFAS.
  franja: {
    garantiaValor: 1, garantiaUnidad: 'semana', garantiaTexto: 'de garantía en electrónica',
    retiroTexto: 'por retiro, lo coordinamos por WhatsApp', envioTexto: 'envío a domicilio en Panamá', pagoTexto: 'mínimo para pagar contra entrega',
  },
  // Documentos legales escritos en /admin. Vacío = el texto de src/data/textos.js (LEGAL).
  legal: { privacidad: '', terminos: '', envios: '', devoluciones: '' },
  porPedido: 'Producto por pedido: se reserva abonando el 50% por Yappy (@kireitechnology) y llega en 15 días, sin contar fines de semana. El saldo se paga al entregarlo.',
};

// Montos en centavos. null = por confirmar.
export const TARIFAS = {
  envioDomicilio: 500,
  envioPuntoEncuentro: null,
  contraEntregaMinimo: 3000,
  contraEntregaCargo: 500,
};
