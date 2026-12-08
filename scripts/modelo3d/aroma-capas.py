# Prepara las capas de la portada de Aroma (public/aroma/) desde los originales de "Productos/hero aroma/":
#   - log-bare.webp y log-moss.webp: el tronco sin y con musgo (del proyecto PLanta del dueño, mismo encuadre).
#     Se giran para que queden casi horizontales, se recortan igual, se les da un tono cálido y se guardan como
#     tronco.webp y tronco-musgo.webp.
#   - frascos-blender.png: los dos frascos renderizados por portada-aroma.py. Se separan en frasco-rosa.webp y frasco-kirei.webp.
# Imprime el tamaño del tronco y la altura de su borde de arriba (para apoyar los frascos en PortadaAroma.module.css).
# Uso: python scripts/modelo3d/aroma-capas.py
import os
from PIL import Image, ImageChops

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ORIGEN = os.path.join(RAIZ, 'Productos', 'hero aroma')
SALIDA = os.path.join(RAIZ, 'public', 'aroma')
GIRO = -9      # grados: el tronco sube hacia la derecha; así queda casi horizontal
ANCHO = 2200   # px del tronco en la web

def alfa(im): return im.getchannel('A').point(lambda a: 255 if a > 8 else 0)

def calido(im):
    # Tono ámbar como el fondo: más rojo, menos azul, y más oscuro abajo (luz desde arriba).
    r, g, b, a = im.split()
    r = r.point(lambda v: min(255, int(v * 1.12))); g = g.point(lambda v: int(v * 0.9)); b = b.point(lambda v: int(v * 0.68))
    sombra = Image.linear_gradient('L').resize(im.size).point(lambda v: 255 - int(v * 0.45))
    rgb = ImageChops.multiply(Image.merge('RGB', (r, g, b)), Image.merge('RGB', (sombra,) * 3))
    return Image.merge('RGBA', (*rgb.split(), a))

capas = {n: Image.open(os.path.join(ORIGEN, f'log-{n}.webp')).convert('RGBA').rotate(GIRO, Image.BICUBIC, expand=True)
         for n in ('bare', 'moss')}
caja = alfa(capas['bare']).getbbox()
for n, nombre in (('bare', 'tronco'), ('moss', 'tronco-musgo')):
    im = calido(capas[n].crop(caja))
    im = im.resize((ANCHO, round(im.height * ANCHO / im.width)), Image.LANCZOS)
    im.save(os.path.join(SALIDA, f'{nombre}.webp'), 'WEBP', quality=86, method=6)
print('tronco', im.size)
px = alfa(im).load()
for pct in range(0, 101, 5):
    x = min(im.width - 1, im.width * pct // 100)
    arriba = next((y for y in range(im.height) if px[x, y]), None)
    print(f'  x {pct}%: borde de arriba en y {arriba and round(arriba / im.height * 100, 1)}%')

frascos = Image.open(os.path.join(ORIGEN, 'frascos-blender.png')).convert('RGBA')
m = alfa(frascos); w, h = frascos.size
columnas = [m.crop((x, 0, x + 1, h)).getbbox() is not None for x in range(w)] + [False]
tramos, ini = [], None
for x, hay in enumerate(columnas):
    if hay and ini is None: ini = x
    if not hay and ini is not None: tramos.append((ini, x)); ini = None
assert len(tramos) == 2, tramos
for (a, b), nombre in zip(tramos, ('frasco-rosa', 'frasco-kirei')):
    pieza = frascos.crop((a, 0, b, h)); pieza = pieza.crop(alfa(pieza).getbbox())
    pieza.save(os.path.join(SALIDA, f'{nombre}.webp'), 'WEBP', quality=90, method=6)
    print(nombre, pieza.size)
