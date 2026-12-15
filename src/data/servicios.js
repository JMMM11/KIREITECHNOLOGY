// Servicios de reparación tomados de los diseños de la tienda. El precio depende del trabajo: se cotiza por WhatsApp.
// Fotos: originales del dueño en la carpeta reparaciones/. Cada grupo tiene la suya; un servicio puede tener una propia.
const r = (archivo, ancho, alto) => ({ src: `reparaciones/${archivo}`, ancho, alto });
// Flyers de la tienda: llevan texto, se muestran enteros (sin recortar). Al de reparación se le quitó la franja de contacto.
const flyer = (archivo, ancho, alto, alt) => ({ ...r(archivo, ancho, alto), entera: true, alt });
export const FOTOS_REPARACION = {
  portada: r('reparación.jpg', 1024, 1024),
  inicio: r('1_Foto.1742718335.jpg', 861, 646),
};

export const GRUPOS_SERVICIO = [
  {
    id: 'piezas', nombre: 'Piezas y reparación', foto: flyer('flyer-reparacion.jpg', 1254, 1076, 'Reparación de computadoras: cambio de pantalla, batería, teclado, reparación y reemplazo de sistema'),
    servicios: [
      { id: 'diagnostico', nombre: 'Diagnóstico avanzado', detalle: 'Revisamos tu equipo y te decimos qué tiene.', foto: FOTOS_REPARACION.inicio },
      { id: 'hardware-software', nombre: 'Reparación de hardware y software', detalle: 'Fallas de piezas o del sistema.' },
      { id: 'pantalla', nombre: 'Cambio de pantalla', detalle: 'Pantallas rotas o con fallas.', foto: r('pantalla-rota.png', 1170, 780) },
      { id: 'bateria', nombre: 'Cambio de batería', detalle: 'Cuando ya no aguanta la carga.' },
      { id: 'teclado', nombre: 'Cambio de teclado', detalle: 'Teclas que no responden.' },
    ],
  },
  {
    id: 'sistema', nombre: 'Sistema y mantenimiento', foto: flyer('flyer-sistema.jpg', 1254, 1254, 'Actualización de sistema operativo: reinstalación de Windows 10 y 11'),
    servicios: [
      { id: 'windows', nombre: 'Instalación de Windows 10 / 11', detalle: 'Instalación rápida y segura para laptops y PCs.' },
      { id: 'actualizacion', nombre: 'Actualización de computadoras', detalle: 'Ponemos al día tu sistema Windows.' },
      { id: 'antivirus', nombre: 'Eliminación de virus y antivirus', detalle: 'Limpieza e instalación de antivirus.', foto: r('virus.png', 1200, 1200) },
      { id: 'mantenimiento', nombre: 'Mantenimiento preventivo', detalle: 'Limpieza interna para que no se caliente.', foto: r('limpieza.jpg', 638, 481) },
    ],
  },
];

export const SERVICIOS = GRUPOS_SERVICIO.flatMap((g) => g.servicios);
