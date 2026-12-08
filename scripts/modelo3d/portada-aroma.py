# Frascos de la portada de Aroma: el de Kirei cuadrado y ámbar (scripts/modelo3d/frasco.glb, de frasco.py) y uno redondo,
# rosado con tapa dorada, hecho aquí; los dos con la etiqueta AROMA y el logo de Kirei (logo-etiqueta.png).
# Luz ámbar de estudio, fondo transparente. Saca "Productos/hero aroma/frascos-blender.png" con los dos lado a lado;
# luego scripts/modelo3d/aroma-capas.py los separa y los pasa a public/aroma/.
# Uso: blender -b -P scripts/modelo3d/portada-aroma.py -- <carpeta_del_proyecto>
# Vista previa rápida: MUESTRAS=16 ESCALA=40 (porcentaje de la resolución).
import bpy, sys, math, os
from mathutils import Vector

RAIZ = sys.argv[sys.argv.index('--') + 1]
AQUI = os.path.join(RAIZ, 'scripts', 'modelo3d')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def hexa(h):  # sRGB -> lineal
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)

def mat(nombre, color, metal=0.0, rugoso=0.5, trans=0.0, ior=1.45):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    q = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    q.inputs['Base Color'].default_value = (*hexa(color), 1)
    q.inputs['Metallic'].default_value = metal; q.inputs['Roughness'].default_value = rugoso
    q.inputs['Transmission Weight'].default_value = trans; q.inputs['IOR'].default_value = ior
    return m

def cilindro(lados, radio, alto, z, material, bisel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=lados, radius=radio, depth=alto, location=(0, 0, z + alto / 2))
    o = bpy.context.object
    if bisel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bisel; m.segments = 8; m.limit_method = 'ANGLE'
    o.data.materials.append(material); bpy.ops.object.shade_smooth()
    return o

def etiqueta(ancho, alto, y, z):
    # Igual que la del frasco de Kirei (frasco.py): placa marino, AROMA en blanco y el logo debajo.
    marino = mat('Etiqueta2', '#0B1F33', 0.0, 0.35); blanco = mat('Blanco2', '#FFFFFF', 0.0, 0.4)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, y, z)); placa = bpy.context.object
    placa.scale = (ancho, 0.006, alto); bpy.ops.object.transform_apply(scale=True); placa.data.materials.append(marino)
    bpy.ops.object.text_add(location=(0, y - 0.005, z + alto * 0.08), rotation=(math.radians(90), 0, 0))
    t = bpy.context.object; t.data.body = 'AROMA'; t.data.size = ancho * 0.24; t.data.extrude = 0.0015
    t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.data.space_character = 1.25; t.data.materials.append(blanco)
    bpy.ops.object.convert(target='MESH'); texto = bpy.context.object
    logo = bpy.data.materials.new('Logo2'); logo.use_nodes = True
    N = logo.node_tree.nodes; q = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    img = N.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(os.path.join(AQUI, 'logo-etiqueta.png'))
    logo.node_tree.links.new(img.outputs['Color'], q.inputs['Base Color']); logo.node_tree.links.new(img.outputs['Alpha'], q.inputs['Alpha'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, y - 0.0045, z - alto * 0.28), rotation=(math.radians(90), 0, 0))
    plano = bpy.context.object; plano.scale = (ancho * 0.8, ancho * 0.8 * 408 / 1712, 1)
    bpy.ops.object.transform_apply(scale=True); plano.data.materials.append(logo)
    return [placa, texto, plano]

def redondo():
    vidrio = mat('Vidrio2', '#FFFFFF', 0.0, 0.02, trans=1.0, ior=1.5)
    rosa = mat('Rosa', '#F0407E', 0.0, 0.05, trans=1.0, ior=1.34)
    oro = mat('Oro', '#E0B062', 1.0, 0.18)
    return [cilindro(96, 0.3, 0.98, 0, vidrio, 0.1), cilindro(96, 0.255, 0.74, 0.06, rosa, 0.06),
            cilindro(48, 0.09, 0.07, 0.98, oro), cilindro(8, 0.16, 0.38, 1.05, oro, 0.025),
            *etiqueta(0.34, 0.22, -0.305, 0.46)]

def cuadrado():
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, 'frasco.glb'))
    return [o for o in bpy.context.selected_objects if o.type == 'MESH']

def frasco(hacer, x, giro):
    piezas = hacer()
    raiz = bpy.data.objects.new('Frasco', None); sc.collection.objects.link(raiz)
    for o in piezas: o.parent = raiz
    raiz.location = (x, 0, 0); raiz.rotation_euler = (0, 0, math.radians(giro))
frasco(redondo, -0.75, -12)
frasco(cuadrado, 0.75, -20)

# --- Luz ámbar de estudio: contraluz naranja para que el vidrio brille en el borde ---
def luz(nombre, pos, energia, tam, color, mira=(0, 0, 0.6)):
    l = bpy.data.lights.new(nombre, 'AREA'); l.energy = energia; l.size = tam; l.color = hexa(color)
    o = bpy.data.objects.new(nombre, l); sc.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
luz('Clave', (2.6, -3.0, 3.6), 520, 2.4, '#FFE2BF', mira=(0, 0, 0.8))
luz('Relleno', (-3.4, -2.4, 1.6), 180, 3.0, '#FFD6B0')
luz('Contra', (-0.4, 3.2, 2.8), 1400, 2.4, '#FF8A2A')
luz('Borde', (3.4, 2.0, 1.0), 520, 1.4, '#F7931E')
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (*hexa('#8A3A10'), 1)
sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.7
# Piso de madera oscura invisible para la cámara: da el reflejo cálido de abajo en el vidrio.
bpy.ops.mesh.primitive_plane_add(size=12); piso = bpy.context.object
piso.data.materials.append(mat('Piso', '#4A2A16', 0.0, 0.7)); piso.visible_camera = False

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 85; cam.location = (0, -9.4, 1.5)
cam.rotation_euler = (Vector((0, 0, 0.7)) - cam.location).to_track_quat('-Z', 'Y').to_euler()

sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('MUESTRAS', 192)); sc.cycles.use_denoising = True
sc.cycles.max_bounces = 12; sc.cycles.transmission_bounces = 12
sc.render.film_transparent = True; sc.render.resolution_x = 2000; sc.render.resolution_y = 1100
sc.render.resolution_percentage = int(os.environ.get('ESCALA', 100))
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = True
    sc.cycles.device = 'GPU'
except Exception as e: print('sin GPU', e)
sc.render.filepath = os.path.join(RAIZ, 'Productos', 'hero aroma', 'frascos-blender.png')
bpy.ops.render.render(write_still=True)
print('LISTO')
