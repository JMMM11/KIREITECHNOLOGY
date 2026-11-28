# Crea copias livianas (JPG) de las fotos de Productos/, reparaciones/ y perfumes/ en su subcarpeta web/,
# con el nombre completo del original (incluye la extensión). Los originales no se tocan. Lee JPG, PNG, WEBP y AVIF.
# Correr después de agregar fotos: python scripts/fotos-web.py
# Anchos: 640 y 1280 para todas; 960 y 1920 para las de portada (principal*). Debe coincidir con src/lib/fotos.js.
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

print(f'Copias nuevas o actualizadas: {hechas}')
