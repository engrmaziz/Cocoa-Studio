# Photoreal product stills: import code-built geometry, re-shade with physically based food materials, light like a studio food shoot.
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from common import *
A = args(); IDX = A.get("idx", "01"); W, H = [int(x) for x in A.get("size", "1000x1075").split("x")]
OUT = A.get("out", f"{ROOT}/renders/products")
s = reset()
world("brown_photostudio_02_2k.hdr", strength=0.35, bg="#0b0604", rot=1.2)
bpy.ops.import_scene.gltf(filepath=f"{ROOT}/glb/{IDX}.glb")
imported = list(bpy.context.selected_objects)
objs = [o for o in imported if o.type == 'MESH']
root = bpy.data.objects.new("Root", None); bpy.context.collection.objects.link(root)
for o in imported:
    if o.parent is None: o.parent = root
root.scale = (0.05, 0.05, 0.05)   # 2 three-units → 10 cm, real food scale
root.rotation_euler = (0, 0, math.radians(A.get("rot") and float(A["rot"]) or 25))
bpy.context.view_layer.update()
import mathutils
def bbox():
    bpy.context.view_layer.update()
    pts=[o.matrix_world @ mathutils.Vector(c) for o in objs for c in o.bound_box]
    return [min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts), max(p.y for p in pts), min(p.z for p in pts), max(p.z for p in pts)]
b = bbox(); R = max(b[1]-b[0], b[3]-b[2]) / 2
k = float(A.get("fit", "0.05")) / R          # normalise footprint so every product sits the same on the plinth
root.scale = tuple(v * k for v in root.scale)
b = bbox(); root.location.x -= (b[0]+b[1])/2; root.location.y -= (b[2]+b[3])/2
b = bbox(); R = max(b[1]-b[0], b[3]-b[2]) / 2; HH = b[5]-b[4]
print('FIT', R, HH, flush=True)
def cookie_mat():
    # baked dough: golden-to-toasted colour variation, sugar-crust cracks (voronoi edges), crumbly micro bump
    m, nt, b = node_mat("cookie"); L = nt.links.new
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 9; n1.inputs['Detail'].default_value = 6; n1.inputs['Roughness'].default_value = 0.6
    L(tc.outputs['Object'], n1.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements
    e[0].position = 0.3; e[0].color = srgb("#5c3315"); e[1].position = 0.72; e[1].color = srgb("#a86d34")
    mid = e.new(0.5); mid.color = srgb("#80491f")
    L(n1.outputs['Fac'], cr.inputs['Fac'])
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 3.2
    wp = nt.nodes.new('ShaderNodeVectorMath'); wp.operation = 'MULTIPLY_ADD'; wp.inputs[1].default_value = (0.35, 0.35, 0.35)
    L(n1.outputs['Color'], wp.inputs[0]); L(tc.outputs['Object'], wp.inputs[2]); L(wp.outputs[0], vo.inputs['Vector'])
    crack = nt.nodes.new('ShaderNodeMapRange'); crack.inputs['From Min'].default_value = 0.0; crack.inputs['From Max'].default_value = 0.022
    L(vo.outputs['Distance'], crack.inputs['Value'])
    dark = nt.nodes.new('ShaderNodeMix'); dark.data_type = 'RGBA'; dark.blend_type = 'MULTIPLY'
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0; L(crack.outputs['Result'], inv.inputs[1])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 0.45; L(inv.outputs[0], mul.inputs[0])
    L(mul.outputs[0], dark.inputs['Factor']); L(cr.outputs['Color'], dark.inputs[6]); dark.inputs[7].default_value = srgb("#3a1d0b")
    L(dark.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.88; b.inputs['Subsurface Weight'].default_value = 0.06; b.inputs['Subsurface Scale'].default_value = 0.002
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 900; n2.inputs['Detail'].default_value = 8; L(tc.outputs['Object'], n2.inputs['Vector'])
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'; add.inputs[1].default_value = 0.35
    L(n2.outputs['Fac'], add.inputs[0]); L(crack.outputs['Result'], add.inputs[2])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.9; bp.inputs['Distance'].default_value = 0.004
    L(add.outputs[0], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
    return m
MAT = {
 'dark': lambda: chocolate("dark", "#1f0d06", rough=0.3, coat=0.4),
 'darkGloss': lambda: chocolate("darkGloss", "#1c0b05", rough=0.26, coat=0.55, bump=0.12),
 'milk': lambda: chocolate("milk", "#4a2210", rough=0.3, coat=0.4, sss=0.2),
 'white': lambda: chocolate("white", "#e8d6b6", rough=0.35, coat=0.3, sss=0.35),
 'fudge': lambda: chocolate("fudge", "#5e2f17", rough=0.45, coat=0.15, bump=0.3, bumpscale=400, sss=0.2),
 'caramel': lambda: chocolate("caramel", "#9a5420", rough=0.12, coat=1.0, sss=0.5),
 'cocoaDust': lambda: basic("cocoaDust", "#3b2015", rough=1.0, bump=0.6, bumpscale=1500),
 'gold': lambda: basic("gold", "#e8c27a", rough=0.22, metal=1.0, bump=0.3, bumpscale=300),
 'pistachio': lambda: basic("pistachio", "#7f9a45", rough=0.6, sss=0.3, bump=0.4, bumpscale=400),
 'pistachioCream': lambda: basic("pistachioCream", "#8fab52", rough=0.4, sss=0.3, bump=0.2, bumpscale=300),
 'kunafa': lambda: basic("kunafa", "#d0903a", rough=0.45, sss=0.2),
 'hazelnut': lambda: basic("hazelnut", "#7a4522", rough=0.45, coat=0.2, bump=0.35, bumpscale=250),
 'almond': lambda: basic("almond", "#a46a3a", rough=0.6, bump=0.5, bumpscale=250),
 'bean': lambda: basic("bean", "#4e2416", rough=0.5, bump=0.5, bumpscale=200),
 'strawberry': lambda: basic("strawberry", "#b0101c", rough=0.25, coat=0.6, sss=0.5, bump=0.25, bumpscale=180),
 'seed': lambda: basic("seed", "#d8b24a", rough=0.4),
 'leaf': lambda: basic("leaf", "#2f6a22", rough=0.5, sss=0.3),
 'salt': lambda: basic("salt", "#ffffff", rough=0.08, transmission=0.9),
 'cranberry': lambda: basic("cranberry", "#7a0f20", rough=0.3, coat=0.6, sss=0.4),
 'rose': lambda: basic("rose", "#c97a8a", rough=0.55, sss=0.5),
 'cream': lambda: basic("cream", "#efe3cf", rough=0.6),
 'brownie': lambda: basic("brownie", "#2e1409", rough=0.85, bump=1.0, bumpscale=500),
 'brownieTop': lambda: chocolate("brownieTop", "#24100a", rough=0.3, coat=0.5, bump=0.5, bumpscale=300),
 'cookie': cookie_mat,
}
cache = {}
for o in objs:
    for i, slot in enumerate(o.material_slots):
        m = slot.material
        if not m: continue
        key = m.name.split('.')[0]
        if key in MAT:
            cache.setdefault(key, MAT[key]()); slot.material = cache[key]
        else:
            # textured (painted bonbon shells, paper labels): keep the image, upgrade the surface
            b = m.node_tree.nodes.get('Principled BSDF')
            if b:
                has_img = any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes)
                if o.data.polygons and len(o.data.polygons) > 400 and has_img:
                    b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = 0.05; b.inputs['Roughness'].default_value = 0.2
                else:
                    b.inputs['Roughness'].default_value = 0.65
    for p in o.data.polygons: p.use_smooth = True

# set: slate surface, dark stone plinth with brass rim, warm backdrop
set_surface("#0a0605", rough=0.35, size=3)
bpy.ops.mesh.primitive_cylinder_add(radius=0.075, depth=0.012, location=(0, 0, 0.006), vertices=128); pl = bpy.context.object
pl.data.materials.append(basic("Stone", "#140b07", rough=0.55, coat=0.1, bump=0.15, bumpscale=80))
bv = pl.modifiers.new("b", 'BEVEL'); bv.width = 0.0012; bv.segments = 4
bpy.ops.mesh.primitive_torus_add(major_radius=0.0752, minor_radius=0.0007, location=(0, 0, 0.0122)); tr = bpy.context.object
tr.data.materials.append(basic("Brass", "#d9b26a", rough=0.25, metal=1.0))
for o in objs: pass
root.location.z = 0.0125 - bbox()[4]
bpy.ops.mesh.primitive_plane_add(size=1.6, location=(0, 0.55, 0.3)); bd = bpy.context.object; bd.rotation_euler = (math.radians(90), 0, 0)
bd.data.materials.append(basic("Backdrop", "#2a160c", rough=0.9))

area("Key", (-0.22, -0.22, 0.28), (0, 0, 0.03), 0.3, 4, "#fff0e0")
area("Rim", (0.2, 0.22, 0.12), (0, 0, 0.04), 0.4, 9, "#ffae66", sy=0.06)
area("Top", (0, 0.02, 0.4), (0, 0, 0), 0.4, 3, "#ffffff")
area("Glow", (0, 0.5, 0.2), (0, 0.55, 0.25), 0.6, 1.2, "#d08a48")   # paints a warm pool on the backdrop
area("Fill", (0.3, -0.25, 0.05), (0, 0, 0.03), 0.3, 1.2, "#ffe2c4")
Rv = max(R, HH * 0.9); d = Rv * float(A.get("dist", "6.2")); el = math.radians(float(A.get("el", "27")))
tz = 0.0125 + HH * 0.42
camera((0, -d * math.cos(el), tz + d * math.sin(el)), (0, 0, tz), lens=85, fstop=float(A.get("f", "4.0")))
s.view_settings.exposure = float(A.get("exp", "-0.8"))
cycles((W, H), int(A.get("samples", "96")), mblur=False)
os.makedirs(OUT, exist_ok=True)
s.render.filepath = f"{OUT}/{IDX}.jpg"; bpy.ops.render.render(write_still=True); print("RENDERED", IDX, flush=True)
