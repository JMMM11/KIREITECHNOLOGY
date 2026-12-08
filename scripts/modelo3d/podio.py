# Podio 3D del hero de la portada: dos escalones oscuros y brillantes con aros de luz morada.
# Renderiza una imagen con fondo transparente (public/hero/podio.webp) y escribe en src/data/heroPodio.json
# dónde queda el centro de la tapa (en % de la imagen) para apoyar el producto encima.
# Uso: blender -b -P scripts/modelo3d/podio.py -- <carpeta_del_proyecto>
#      y luego: python -c "from PIL import Image; Image.open('scripts/modelo3d/_podio.png').save('public/hero/podio.webp', quality=92, alpha_quality=100, method=6)"
import bpy, sys, math, json, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

RAIZ = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def hexa(h):  # sRGB -> lineal
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c) + (1,)

def material(nombre, color, rugosidad=0.3, metal=0.0, emision=None, fuerza=0.0, capa=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = hexa(color)
    b.inputs['Roughness'].default_value = rugosidad
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = capa
    if emision:
        b.inputs['Emission Color'].default_value = hexa(emision)
        b.inputs['Emission Strength'].default_value = fuerza
    return m

def cilindro(r, alto, z, mat, bisel=0.02):
    bpy.ops.mesh.primitive_cylinder_add(vertices=192, radius=r, depth=alto, location=(0, 0, z))
    o = bpy.context.object
    mod = o.modifiers.new('bisel', 'BEVEL'); mod.width = bisel; mod.segments = 4; mod.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o

def aro(r, grosor, z, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=grosor, major_segments=256, minor_segments=16, location=(0, 0, z))
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o

cuerpo = material('cuerpo', '#1A0D33', rugosidad=0.22, metal=0.55, capa=0.6)
tapa = material('tapa', '#3A1670', rugosidad=0.12, metal=0.2, emision='#7A34E0', fuerza=0.9, capa=1.0)
luz_alta = material('luz_alta', '#FFFFFF', emision='#B98CFF', fuerza=10)
luz_media = material('luz_media', '#FFFFFF', emision='#9A5CFF', fuerza=8)
luz_baja = material('luz_baja', '#FFFFFF', emision='#6A3BD6', fuerza=5)

# Escalón de abajo, ancho y bajo; escalón de arriba con la tapa de vidrio morado.
cilindro(1.22, 0.14, 0.07, cuerpo, 0.03)
cilindro(1.0, 0.2, 0.24, cuerpo, 0.025)
cilindro(0.9, 0.02, 0.345, tapa, 0.008)
aro(0.985, 0.013, 0.34, luz_alta)     # borde de la tapa
aro(1.205, 0.011, 0.142, luz_media)   # borde del escalón de abajo
aro(1.23, 0.008, 0.004, luz_baja)     # línea en la base
aro(0.6, 0.004, 0.357, luz_media)     # aro fino dentro de la tapa

# Luces: clave suave desde arriba al frente y dos de contorno moradas atrás.
def luz_area(nombre, pos, energia, color, tam):
    d = bpy.data.lights.new(nombre, 'AREA'); d.energy = energia; d.color = hexa(color)[:3]; d.size = tam
    o = bpy.data.objects.new(nombre, d); sc.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector((0, 0, 0.3)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
luz_area('clave', (0, -3, 4), 220, '#D9C4FF', 4)
luz_area('contorno_izq', (-3, 2.5, 1.5), 400, '#8C52F2', 2)
luz_area('contorno_der', (3, 2.5, 1.5), 400, '#9485FA', 2)

# Cámara un poco por encima, como las fotos del producto.
cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 85
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam)
dist, alt = 11.0, math.radians(11)
cam.location = (0, -dist * math.cos(alt), 0.25 + dist * math.sin(alt))
cam.rotation_euler = (Vector((0, 0, 0.22)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.camera = cam

w = sc.world = bpy.data.worlds.new('mundo'); w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 128; sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = 1600, 520
sc.render.resolution_percentage = 200   # nitidez en pantallas 2x
# Recorte a la zona del podio (sin márgenes vacíos). x de izquierda a derecha, y de abajo hacia arriba.
BORDE = (340 / 1600, 1260 / 1600, 1 - 460 / 520, 1 - 120 / 520)
sc.render.use_border = True; sc.render.use_crop_to_border = True
sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = BORDE
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'

png = os.path.join(RAIZ, 'scripts', 'modelo3d', '_podio.png')
sc.render.filepath = png; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
bpy.ops.render.render(write_still=True)

# Centro de la tapa en % de la imagen recortada (y desde arriba) y su ancho, para colocar el producto.
x0, x1, y0, y1 = BORDE
c = world_to_camera_view(sc, cam, Vector((0, 0, 0.355)))
izq = world_to_camera_view(sc, cam, Vector((-0.9, 0, 0.355)))
der = world_to_camera_view(sc, cam, Vector((0.9, 0, 0.355)))
datos = {
    'proporcion': round((x1 - x0) * 1600 / ((y1 - y0) * 520), 4),
    'tapaY': round((y1 - c.y) / (y1 - y0) * 100, 2),
    'tapaAncho': round((der.x - izq.x) / (x1 - x0) * 100, 2),
}
with open(os.path.join(RAIZ, 'src', 'data', 'heroPodio.json'), 'w', encoding='utf-8') as f:
    json.dump(datos, f, indent=2)
print('PODIO', datos, png)
