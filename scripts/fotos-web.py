# Correr después de agregar fotos: python scripts/fotos-web.py   (los originales nunca se tocan)
# - reparaciones/ y perfumes/: copias livianas JPG en su subcarpeta web/ (anchos 640 y 1280; 960 y 1920 las de
#   portada, principal*). Debe coincidir con src/lib/fotos.js.
# - Productos/: la tienda muestra los originales. Para las PNG crea en optimizadas/ un WebP SIN PÉRDIDA (mismos
#   píxeles, ~45% menos peso) que el navegador usa si puede; si no, usa la PNG. tests/datos.test.js exige que existan.
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
EXT = {'.jpg', '.jpeg', '.png', '.webp', '.avif'}
hechas = 0

# Productos/ no lleva copias: la tienda muestra sus originales.
for carpeta in ('reparaciones', 'perfumes'):
    origen_dir = RAIZ / carpeta
    if not origen_dir.is_dir():
        continue
    destino = origen_dir / 'web'
    destino.mkdir(exist_ok=True)
    for origen in sorted(p for p in origen_dir.iterdir() if p.is_file() and p.suffix.lower() in EXT):
        anchos = (960, 1920) if origen.stem.startswith('principal') else (640, 1280)
        img = None
        for w in anchos:
            salida = destino / f'{origen.name}-{w}.jpg'
            if salida.exists() and salida.stat().st_mtime > origen.stat().st_mtime:
                continue
            if img is None:
                img = Image.open(origen).convert('RGBA')
                fondo = Image.new('RGBA', img.size, 'white')   # las PNG con fondo transparente quedan sobre blanco
                fondo.alpha_composite(img)
                img = fondo.convert('RGB')
            ancho = min(w, img.width)
            alto = round(img.height * ancho / img.width)
            img.resize((ancho, alto), Image.LANCZOS).save(salida, 'JPEG', quality=80, optimize=True)
            hechas += 1

# WebP sin pérdida de las PNG de Productos/ (calidad idéntica al original).
# Solo las que usa algún producto (src/data/productos.js), no capturas ni fotos sueltas.
texto = (RAIZ / 'src' / 'data' / 'productos.js').read_text(encoding='utf8')
usadas = set()
for comilla in ("'", '"'):
    for parte in texto.split('f(' + comilla)[1:]:
        usadas.add(parte.split(comilla, 1)[0])
optimizadas = RAIZ / 'Productos' / 'optimizadas'
optimizadas.mkdir(exist_ok=True)
for origen in sorted(p for p in (RAIZ / 'Productos').iterdir() if p.is_file() and p.suffix.lower() == '.png' and p.name in usadas):
    salida = optimizadas / f'{origen.name}.webp'
    if salida.exists() and salida.stat().st_mtime > origen.stat().st_mtime:
        continue
    Image.open(origen).save(salida, 'WEBP', lossless=True, method=4)
    hechas += 1

print(f'Copias nuevas o actualizadas: {hechas}')
