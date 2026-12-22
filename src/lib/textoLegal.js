// Los documentos legales como texto simple, para editarlos en /admin > Configuración sin tocar código.
// Formato: "## " al inicio = subtítulo, "- " = punto de una lista, línea en blanco = párrafo nuevo.
// LEGAL (src/data/textos.js) los guarda como lista: texto = párrafo o subtítulo, arreglo = lista.
export const aTextoLegal = (parrafos) =>
  parrafos.map((p) => (Array.isArray(p) ? p.map((li) => `- ${li}`).join('\n') : p)).join('\n\n');

export function deTextoLegal(texto) {
  const items = [];
  let parrafo = null;
  let lista = null;
  const cerrar = () => {
    if (parrafo) items.push(parrafo.join(' '));
    if (lista) items.push(lista);
    parrafo = lista = null;
  };
  for (const linea of String(texto).split(/\r?\n/).map((l) => l.trim())) {
    if (!linea) cerrar();
    else if (linea.startsWith('## ')) { cerrar(); items.push(linea); }
    else if (linea.startsWith('- ')) { if (parrafo) cerrar(); (lista ??= []).push(linea.slice(2).trim()); }
    else { if (lista) cerrar(); (parrafo ??= []).push(linea); }
  }
  cerrar();
  return items;
}
