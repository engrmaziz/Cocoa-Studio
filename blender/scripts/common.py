import bpy, bmesh, math, os, sys
from mathutils import Vector
ROOT = "/workspace/cocoa-studio-by-esha/blender"
def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    d = {}
    for i in range(0, len(a), 2): d[a[i].lstrip("-")] = a[i + 1]
    return d

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = 'METRIC'
    return s

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1,)

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(b.outputs[0], out.inputs[0]); return m, nt, b

def chocolate(name, hexcol, rough=0.28, coat=0.5, bump=0.15, bumpscale=900, sss=0.12, rough_var=0.12):
    """Physically based chocolate: dark albedo, gentle subsurface, glossy coat, micro surface noise."""
    m, nt, b = node_mat(name)
    b.inputs['Base Color'].default_value = srgb(hexcol)
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = (0.6, 0.25, 0.1)
    b.inputs['Subsurface Scale'].default_value = 0.002
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.06
    b.inputs['IOR'].default_value = 1.46
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = bumpscale; n1.inputs['Detail'].default_value = 4
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; n2.inputs['Detail'].default_value = 2
    nt.links.new(tc.outputs['Object'], n1.inputs['Vector']); nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = rough - rough_var / 2; mr.inputs['To Max'].default_value = rough + rough_var / 2
    nt.links.new(n2.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.0002
    nt.links.new(n1.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def basic(name, hexcol, rough=0.5, metal=0.0, coat=0.0, sss=0.0, bump=0.0, bumpscale=200, transmission=0.0):
    m, nt, b = node_mat(name)
    b.inputs['Base Color'].default_value = srgb(hexcol)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Transmission Weight'].default_value = transmission
    if sss: b.inputs['Subsurface Scale'].default_value = 0.003
    if bump:
        tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bumpscale; n.inputs['Detail'].default_value = 6
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.0005
        nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def world(hdri="studio_small_09_2k.hdr", strength=0.6, bg="#0c0705", rot=0.0):
    """HDRI lights and reflects; the camera sees a deep warm-black backdrop instead."""
    w = bpy.data.worlds.new("W"); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(f"{ROOT}/hdri/{hdri}")
    mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = rot
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], env.inputs['Vector'])
    bgh = nt.nodes.new('ShaderNodeBackground'); bgh.inputs['Strength'].default_value = strength
    nt.links.new(env.outputs['Color'], bgh.inputs['Color'])
    bgc = nt.nodes.new('ShaderNodeBackground'); bgc.inputs['Color'].default_value = srgb(bg); bgc.inputs['Strength'].default_value = 1
    lp = nt.nodes.new('ShaderNodeLightPath'); mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs['Fac'])
    nt.links.new(bgh.outputs[0], mix.inputs[1]); nt.links.new(bgc.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])

def area(name, loc, target, size, energy, hexcol="#ffe6c8", shape='RECTANGLE', sy=None):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.color = srgb(hexcol)[:3]
    d.shape = shape; d.size = size
    if sy: d.size_y = sy
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    look(o, target); return o

def look(o, target):
    dvec = Vector(target) - o.location
    o.rotation_euler = dvec.to_track_quat('-Z', 'Y').to_euler()

def camera(loc, target, lens=100, fstop=2.8, focus=None):
    c = bpy.data.cameras.new("Cam"); c.lens = lens; c.sensor_width = 36
    c.dof.use_dof = True; c.dof.aperture_fstop = fstop
    c.dof.focus_distance = focus or (Vector(target) - Vector(loc)).length
    o = bpy.data.objects.new("Cam", c); bpy.context.collection.objects.link(o); o.location = loc; look(o, target)
    bpy.context.scene.camera = o; return o

def cycles(res=(1600, 900), samples=64, mblur=True):
    s = bpy.context.scene; s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.02
    s.cycles.max_bounces = 8; s.cycles.glossy_bounces = 4; s.cycles.transmission_bounces = 4; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = res; s.render.resolution_percentage = 100
    s.render.use_motion_blur = mblur; s.render.motion_blur_shutter = 0.5
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 92
    s.render.threads_mode = 'AUTO'
    s.render.film_transparent = False

def bar_mesh(name, cols=3, rows=6, pw=0.0175, gap=0.0018, base=0.004, ph=0.0042, mat=None, from_row=0, to_row=None):
    """Real-scale chocolate bar (≈6 cm × 11 cm), tapered pieces + bevel."""
    to_row = rows if to_row is None else to_row
    W = cols * pw + (cols + 1) * gap; D = rows * pw + (rows + 1) * gap
    bm = bmesh.new()
    z0 = -D / 2; za = z0 + from_row * (pw + gap) + (0 if from_row == 0 else gap / 2); zb = z0 + to_row * (pw + gap) + (gap if to_row == rows else gap / 2)
    def box(cx, cy, cz, sx, sy, sz, taper=1.0):
        verts = []
        for dz in (-1, 1):
            k = taper if dz > 0 else 1.0
            for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                verts.append(bm.verts.new((cx + dx * sx / 2 * k, cy + dy * sy / 2 * k, cz + dz * sz / 2)))
        f = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        for idx in f: bm.faces.new([verts[i] for i in idx])
    box(0, (za + zb) / 2, base / 2, W, zb - za, base)
    for r in range(from_row, to_row):
        for c in range(cols):
            box(-W / 2 + gap + pw / 2 + c * (pw + gap), z0 + gap + pw / 2 + r * (pw + gap), base + ph / 2 - 0.0002, pw, pw, ph, taper=0.84)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bv = o.modifiers.new("bevel", 'BEVEL'); bv.width = 0.0007; bv.segments = 3; bv.limit_method = 'ANGLE'
    o.modifiers.new("ws", 'WEIGHTED_NORMAL')
    if mat: o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    return o, W, D, base + ph

def set_surface(hexcol="#1a110c", rough=0.45, size=2.0):
    """A dark slate/stone surface with a curved seamless back."""
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, 0)); fl = bpy.context.object; fl.name = "Floor"
    m = basic("Slate", hexcol, rough=rough, bump=0.25, bumpscale=120, coat=0.15)
    fl.data.materials.append(m); return fl

def render_frames(outdir, start, end, step=1):
    s = bpy.context.scene; os.makedirs(outdir, exist_ok=True)
    for f in range(start, end + 1, step):
        p = f"{outdir}/f{f:04d}.jpg"
        if os.path.exists(p): continue
        s.frame_set(f); s.render.filepath = p; bpy.ops.render.render(write_still=True)
        print("RENDERED", p, flush=True)
