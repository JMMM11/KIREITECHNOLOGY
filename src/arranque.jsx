// La configuración comercial vista en la visita anterior (teléfono, tarifas, datos legales) se aplica antes de
// cargar el resto: así los textos de ayuda y legales, que se arman al cargar, salen ya con los datos al día.
import { aplicarConfiguracion, leerGuardada } from './lib/configuracion.js';

const guardada = leerGuardada();
if (guardada) aplicarConfiguracion(guardada);
import('./montar.jsx');
