# Bar snap: one bar cut by a single displaced fracture surface (boolean) so both halves share the exact same broken face,
# then a slow-motion snap with keyframed ballistic crumbs. Cycles + motion blur.
import bpy, sys, os, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
from common import *
A = args(); W, H = [int(x) for x in A.get("size", "960x540").split("x")]; CAM = A.get("cam", "wide")
s = reset(); s.render.fps = 24; s.frame_start = 1; s.frame_end = 72
world("studio_small_09_2k.hdr", strength=0.3, bg="#060302")
dark = chocolate("Dark", "#1f0d06", rough=0.28, coat=0.45)
frac = basic("Fracture", "#2a140a", rough=0.75, bump=0.9, bumpscale=2500)
def half(side):
    bar, Wd, D, T = bar_mesh(f"Half{side}", mat=dark)
    # fracture cutter: displaced grid at y≈0, solidified toward one side
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=60, size=1, location=(0, 0, 0))
    g = bpy.context.object; g.scale = (0.09, 0.03, 1); bpy.ops.object.transform_apply(scale=True)
    g.rotation_euler = (math.radians(90), 0, 0); bpy.ops.object.transform_apply(rotation=True)
    for v in g.data.vertices:
        p = v.co
        n = noise.fractal(Vector((p.x * 900, p.z * 900, 3.1)), 0.6, 2.2, 5) * 0.00045 + math.sin(p.x * 140) * 0.0003
        v.co.y = n
    import bmesh
    bm = bmesh.new(); bm.from_mesh(g.data)
    for f in bm.faces: f.normal_update()
    sgn = 1 if side == 'A' else -1
    ret = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    nv = [e for e in ret['geom'] if isinstance(e, bmesh.types.BMVert)]
    for v in nv: v.co.y = sgn * 0.2
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(g.data); bm.free(); g.data.update()
    g.data.materials.append(frac); g.hide_render = True
    bpy.context.view_layer.objects.active = bar
    bo = bar.modifiers.new("cut", 'BOOLEAN'); bo.object = g; bo.operation = 'DIFFERENCE'; bo.solver = A.get('solver','EXACT'); bo.material_mode = 'TRANSFER'
    bar['cutter'] = g.name
    return bar
hA = half('A'); hB = half('B')   # A keeps y<0 (cutter extends +y), B keeps y>0
if A.get('dbg2'):
    dg = bpy.context.evaluated_depsgraph_get(); me = hA.evaluated_get(dg).to_mesh(); print('DBG early', len(me.vertices), max(v.co.y for v in me.vertices))
for h in (hA, hB):
    bpy.context.view_layer.objects.active = h
    if len(h.material_slots) < 2: h.data.materials.append(frac)
root = bpy.data.objects.new("Root", None); bpy.context.collection.objects.link(root)
root.location = (0, 0, 0.03); root.rotation_euler = (math.radians(-8), 0, math.radians(-62))
pv = {}
for h, sgn in ((hA, -1), (hB, 1)):
    e = bpy.data.objects.new(f"P{h.name}", None); bpy.context.collection.objects.link(e); e.parent = root
    h.parent = e; bpy.data.objects[h['cutter']].parent = e; pv[h.name] = (e, sgn)
# animation (slow motion feel): still → snap at f20 → halves open, drift apart and turn
SNAP = 20
for h, (e, sgn) in [(hA, pv[hA.name]), (hB, pv[hB.name])]:
    for f, ang, dy, dz in ((1, 0, 0, 0), (SNAP, 0, 0, 0), (SNAP + 6, 9, 0.0015, 0.0006), (SNAP + 30, 14, 0.008, 0.0015), (72, 18, 0.013, 0.002)):
        e.rotation_euler = (math.radians(-sgn * ang), 0, math.radians(sgn * ang * 0.15)); e.location = (0, sgn * dy, dz)
        e.keyframe_insert("rotation_euler", frame=f); e.keyframe_insert("location", frame=f)
    for fc in e.animation_data.action.fcurves:
        for k in fc.keyframe_points: k.interpolation = 'BEZIER'; k.easing = 'EASE_OUT'
for f, r in ((1, -62), (72, -56)):
    root.rotation_euler = (math.radians(-8), 0, math.radians(r)); root.keyframe_insert("rotation_euler", frame=f)
# crumbs: irregular shards born on the break line, ballistic arcs in slow motion (g scaled by slow-mo factor²)
random.seed(7); slow = 0.12; g = 9.81 * slow * slow / (24 * 24)
cr_mat = [dark, frac]
for i in range(90):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
    c = bpy.context.object; c.name = f"Crumb{i}"
    sz = random.uniform(0.0003, 0.0013) * (2.5 if i < 8 else 1)
    for v in c.data.vertices: v.co *= random.uniform(0.6, 1.3)
    c.scale = (sz * random.uniform(0.7, 1.4), sz * random.uniform(0.5, 1.2), sz * random.uniform(0.4, 1.0))
    c.data.materials.append(random.choice(cr_mat)); c.parent = root
    p0 = Vector((random.uniform(-0.03, 0.03), random.uniform(-0.001, 0.001), random.uniform(0.002, 0.0085)))
    v0 = Vector((random.uniform(-0.25, 0.25), random.uniform(-1, 1), random.uniform(0.2, 1.6))) * 0.0012
    w = Vector((random.uniform(-1, 1) for _ in range(3))) * 0.25
    c.location = p0; c.keyframe_insert("location", frame=1); c.keyframe_insert("location", frame=SNAP)
    c.hide_render = True; c.keyframe_insert("hide_render", frame=1); c.hide_render = False; c.keyframe_insert("hide_render", frame=SNAP + 1)
    for f in range(SNAP + 1, 73):
        t = f - SNAP; c.location = p0 + v0 * t + Vector((0, 0, -g * t * t * 0.5 * 2400))
        c.rotation_euler = w * t
        c.keyframe_insert("location", frame=f); c.keyframe_insert("rotation_euler", frame=f)
fl = set_surface("#070403", rough=0.3, size=3); fl.hide_render = True   # floating product shot: pure dark void
for m in bpy.data.materials:
    if m.name == "Slate":
        b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Coat Weight"].default_value = 0.15; b.inputs["Roughness"].default_value = 0.55; b.inputs["Base Color"].default_value = srgb("#040201")
area("Key", (-0.22, -0.2, 0.26), (0, 0, 0.03), 0.22, 4.5, "#fff1e0")
area("Rim", (0.2, 0.3, 0.12), (0, 0, 0.03), 0.45, 13, "#ffb877", sy=0.08)
area("Top", (0.03, 0.05, 0.5), (0, 0, 0.03), 0.3, 1.5, "#ffffff")
area("Kick", (0.25, -0.15, 0.05), (0, 0, 0.03), 0.15, 2, "#ffd9b0")
cams = {"wide": dict(loc=(0.0, -0.34, 0.12), target=(0, 0, 0.03), lens=62, fstop=5.0),
        "macro": dict(loc=(-0.05, -0.15, 0.06), target=(0, 0, 0.035), lens=100, fstop=2.8),
        "tall": dict(loc=(0.0, -0.40, 0.13), target=(0, 0, 0.03), lens=88, fstop=5.6)}
c = cams[CAM]; camera(c["loc"], c["target"], c["lens"], c["fstop"])
s.view_settings.exposure = float(A.get("exp", "-0.4"))
cycles((W, H), int(A.get("samples", "48")))
if A.get("dbg"): exec(open("/tmp/dbg.py").read()); raise SystemExit
fr = A.get("frames", "1-72"); a, b = (fr.split("-") + [fr])[:2]
render_frames(A.get("out", f"{ROOT}/renders/snap_{CAM}_{W}"), int(a), int(b), int(A.get("step", "1")))
