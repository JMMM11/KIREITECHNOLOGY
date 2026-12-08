"""Corta las fotos sin fondo del hero en piezas sueltas (cada audífono, el estuche, cada bocina).

Uso:  python scripts/hero-piezas.py
Lee:  Productos/hero 4k/Hero <nombre> sin fondo.webp   (recorte con fondo transparente, 4000 px)
      Productos/hero 4k/Hero <nombre> profundidad.png (mapa gris: blanco = cerca), para ordenar las piezas
Deja: public/hero/<nombre>-<n>.webp    una imagen por pieza, con transparencia
      src/data/heroPiezas.json        dónde va cada pieza dentro del grupo (en %) y qué tan cerca está

Las piezas son las manchas sueltas del recorte; las que miden menos del 1 % del total se descartan (polvo del recorte).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / 'Productos' / 'hero 4k'
NOMBRES = ['audifonos', 'bocinas']
LADO_MAX = 1400   # px del lado mayor de cada pieza en la web (se ve nítida a 2x)
MARGEN = 12       # px de aire alrededor de cada pieza para que el borde suave no se corte


def manchas(mascara):
    """Etiqueta las manchas sueltas (vecinos en cruz). Sin scipy: en esta PC su DLL está bloqueada."""
    alto, ancho = mascara.shape
    etiquetas = np.zeros((alto, ancho), np.int32)
    n = 0
    for y0 in range(alto):
        for x0 in np.flatnonzero(mascara[y0] & (etiquetas[y0] == 0)):
            if etiquetas[y0, x0]:
                continue
            n += 1
            pila = [(y0, x0)]
            etiquetas[y0, x0] = n
            while pila:
                y, x = pila.pop()
                for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= yy < alto and 0 <= xx < ancho and mascara[yy, xx] and not etiquetas[yy, xx]:
                        etiquetas[yy, xx] = n
                        pila.append((yy, xx))
    return etiquetas, n


def piezas(nombre):
    img = Image.open(ORIGEN / f'Hero {nombre} sin fondo.webp').convert('RGBA')
    rgba = np.array(img)
    # Se buscan las manchas en chico (1/8) y cerrando huecos finos, para no partir una pieza en dos.
    chico = img.getchannel('A').resize((img.width // 8, img.height // 8), Image.BILINEAR).point(lambda v: 255 if v > 24 else 0)
    chico = chico.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    etiquetas, cuantas = manchas(np.array(chico) > 0)
    tamanos = np.bincount(etiquetas.ravel())[1:]
    grande = np.array(Image.fromarray(etiquetas.astype(np.uint8)).resize(img.size, Image.NEAREST))
    prof = np.array(Image.open(ORIGEN / f'Hero {nombre} profundidad.png').convert('L').resize(img.size)) / 255

    cajas = []
    for k in range(1, cuantas + 1):
        if tamanos[k - 1] < tamanos.sum() * 0.01:
            continue
        ys, xs = np.nonzero(grande == k)
        y0, y1 = max(ys.min() - MARGEN, 0), min(ys.max() + 1 + MARGEN, img.height)
        x0, x1 = max(xs.min() - MARGEN, 0), min(xs.max() + 1 + MARGEN, img.width)
        # Máscara de la pieza un poco más ancha (en chico) para no cortar su borde suave al agrandarla.
        suya = Image.fromarray(((etiquetas == k) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
        dentro = np.array(suya.resize(img.size, Image.NEAREST))[y0:y1, x0:x1] > 0
        recorte = rgba[y0:y1, x0:x1].copy()
        recorte[:, :, 3] = np.where(dentro, recorte[:, :, 3], 0)   # solo esta pieza, sin trozos de la vecina
        cajas.append({'x0': x0, 'y0': y0, 'x1': x1, 'y1': y1, 'img': Image.fromarray(recorte),
                      'cerca': float(prof[y0:y1, x0:x1][dentro & (recorte[:, :, 3] > 128)].mean())})

    # Caja del grupo: todas las piezas juntas. Las posiciones quedan en % de esa caja.
    gx0, gy0 = min(c['x0'] for c in cajas), min(c['y0'] for c in cajas)
    gx1, gy1 = max(c['x1'] for c in cajas), max(c['y1'] for c in cajas)
    gw, gh = gx1 - gx0, gy1 - gy0
    salida = []
    for n, c in enumerate(sorted(cajas, key=lambda c: (c['y0'], c['x0']))):
        archivo = f'hero/{nombre}-{n + 1}.webp'
        pieza = c['img']
        escala = min(1, LADO_MAX / max(pieza.size))
        pieza = pieza.resize((round(pieza.width * escala), round(pieza.height * escala)), Image.LANCZOS)
        pieza.save(RAIZ / 'public' / archivo, quality=90, method=6, alpha_quality=100)
        salida.append({
            'src': archivo, 'ancho': pieza.width, 'alto': pieza.height,
            'x': round((c['x0'] - gx0) / gw * 100, 2), 'y': round((c['y0'] - gy0) / gh * 100, 2),
            'w': round((c['x1'] - c['x0']) / gw * 100, 2), 'cerca': round(c['cerca'], 3),
        })
    return {'proporcion': round(gw / gh, 4), 'piezas': salida}


if __name__ == '__main__':
    datos = {n: piezas(n) for n in NOMBRES}
    for n, d in datos.items():
        assert 1 <= len(d['piezas']) <= 6, f'{n}: {len(d["piezas"])} piezas, revisar el recorte'
        print(n, d['proporcion'], [(p['src'], p['w'], p['cerca']) for p in d['piezas']])
    (RAIZ / 'src' / 'data' / 'heroPiezas.json').write_text(json.dumps(datos, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    sys.exit(0)
