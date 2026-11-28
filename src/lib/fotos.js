// Copias livianas de las fotos locales, hechas con scripts/fotos-web.py en la subcarpeta web/ de cada carpeta.
// El nombre incluye la extensión del original: "X (1).png" y "X (1).jpeg" son fotos distintas.
// Las de portada (principal*) tienen anchos más grandes. Los anchos deben coincidir con el script.
export const anchosWeb = (src) => (/(^|\/)principal[^/]*$/.test(src) ? [960, 1920] : [640, 1280]);
// Las fotos de Productos/ se sirven tal cual (el dueño quiere su calidad original); las demás, su copia de web/.
export const rutaFoto = (src, ancho) => (src.startsWith('Productos/') ? src : rutaWeb(src, ancho));
export const rutaWeb = (src, ancho) => src.replace(/^(.*\/)?([^/]+)$/, (_, carpeta = '', nombre) => `${carpeta}web/${nombre}-${ancho}.jpg`);
