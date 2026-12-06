# Copias livianas de las fotos del producto destacado para la pantalla del teléfono 3D de la portada.
# Los originales de Productos/ pesan 1-2 MB cada uno y el teléfono los muestra a ~300 px: aquí se recortan en cuadrado
# (las verticales, centradas un poco abajo, donde suele estar el producto) y se guardan a 900 px en WebP de alta calidad.
# Uso: python scripts/fotos-destacado.py "Productos/foto 1.png" "Productos/foto 2.png" ...
# Escribe public/destacado/1.webp, 2.webp... (en ese orden) y borra las que sobren. Luego pon esas rutas en INICIO.destacado.fotos.
import sys, os, glob
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO = os.path.join(RAIZ, 'public', 'destacado')
LADO = 900

os.makedirs(DESTINO, exist_ok=True)
for viejo in glob.glob(os.path.join(DESTINO, '*.webp')):
    os.remove(viejo)
for i, ruta in enumerate(sys.argv[1:], 1):
    im = Image.open(os.path.join(RAIZ, ruta)).convert('RGB')
    w, h = im.size
    l = min(w, h)
    x, y = (w - l) // 2, int((h - l) * 0.6)
    im = im.crop((x, y, x + l, y + l)).resize((LADO, LADO), Image.LANCZOS)
    salida = os.path.join(DESTINO, f'{i}.webp')
    im.save(salida, 'WEBP', quality=90, method=6)
    print(salida, os.path.getsize(salida) // 1024, 'KB')
