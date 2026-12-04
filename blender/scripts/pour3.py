# v3 pour: procedural, art-directed melted chocolate. A continuous glossy ribbon falls from above, thins under gravity,
# lays down viscous coils (rope buckling) that sink and melt into a smooth, slowly spreading, mirror-glossy pool.
# Geometry is rebuilt per frame (no sim noise / no heaps).
import bpy, sys, os, math, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(__file__))
from common import *
A = args(); CAM = A.get("cam", "wide"); W, H = [int(x) for x in A.get("size", "1280x720").split("x")]
N = 96
s = reset(); s.render.fps = 24; s.frame_start = 1; s.frame_end = N
world("studio_small_09_2k.hdr", strength=0.12, bg="#070403")

def melted():
    m, nt, b = node_mat("Melted")
    b.inputs['Base Color'].default_value = srgb("#2c1007")
    b.inputs['Roughness'].default_value = 0.11
    b.inputs['Subsurface Weight'].default_value = 0.18; b.inputs['Subsurface Radius'].default_value = (0.9, 0.3, 0.12); b.inputs['Subsurface Scale'].default_value = 0.0015
    b.inputs['Coat Weight'].default_value = 0.65; b.inputs['Coat Roughness'].default_value = 0.025; b.inputs['IOR'].default_value = 1.47
    tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 140; n.inputs['Detail'].default_value = 2
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.04; bp.inputs['Distance'].default_value = 0.0002
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
MAT = melted()
FL = set_surface("#0b0705", rough=0.32, size=3)
for m in bpy.data.materials:
    if m.name.startswith("Slate"):
        bb = m.node_tree.nodes["Principled BSDF"]; bb.inputs["Base Color"].default_value = srgb("#0b0705"); bb.inputs["Coat Weight"].default_value = 0.0; bb.inputs["Roughness"].default_value = 0.55; bb.inputs["Specular IOR Level"].default_value = 0.25
# props: a broken piece of dark bar resting behind the pool, out of focus
bar_m = chocolate("BarDark", "#210d06", rough=0.3, coat=0.4)
bar, bw, bd, bh = bar_mesh("Bar", rows=6, to_row=3, mat=bar_m)
bar.location = (0.085, 0.07, 0); bar.rotation_euler = (0, 0, math.radians(28))
bar2, *_ = bar_mesh("Bar2", rows=6, from_row=4, mat=bar_m)
bar2.location = (-0.085, 0.095, 0); bar2.rotation_euler = (0, 0, math.radians(-40))

C = Vector((0.0, 0.0, 0.0)); TOP = 0.34; T_LAND = 12.0
H0 = 0.0042                      # pool thickness (viscous chocolate settles ~3 mm)
def pool_R(t):  return 0.0 if t <= T_LAND else 0.0034 * (t - T_LAND) ** 0.62
def ang_noise(a, t): return 1 + 0.07 * noise.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, t * 0.01))) + 0.025 * math.sin(3 * a + 1.1)
def land(t):    # buckling coil: landing point circles the centre, radius breathes slowly
    w = 2 * math.pi / 20.0; rc = 0.0062 * (0.85 + 0.15 * math.sin(t * 0.13))
    return Vector((C.x + rc * math.cos(w * t) + 0.0012 * math.sin(t * 0.05), C.y + rc * math.sin(w * t), 0))
def pool_h(x, y, t):
    R = pool_R(t)
    if R <= 0: return 0.0
    d = math.hypot(x - C.x, y - C.y); a = math.atan2(y - C.y, x - C.x); Re = R * ang_noise(a, t)
    if d >= Re: return 0.0
    q = d / Re; h0 = H0 * min(1.0, R / 0.012)
    base = h0 * max(0.0, 1 - q ** 8) ** 0.5
    mound = 0.0022 * math.exp(-(d / 0.012) ** 2) * min(1.0, (t - T_LAND) / 12)    # gentle swell under the stream
    rip = 0.000015 * math.sin(d * 900 - t * 0.9) * math.exp(-d / 0.02) * (1 - q)
    return base + mound + rip

def build_pool(t):
    R = pool_R(t); me = bpy.data.meshes.new("Pool")
    if R <= 0.0005: return me
    NR, NS = 90, 240; verts = [(C.x, C.y, pool_h(C.x, C.y, t))]; faces = []
    for i in range(1, NR + 1):
        q = (i / NR) ** 0.7
        for j in range(NS):
            a = 2 * math.pi * j / NS; Re = R * ang_noise(a, t) * q * 0.9995
            x, y = C.x + Re * math.cos(a), C.y + Re * math.sin(a); verts.append((x, y, pool_h(x, y, t) if i < NR else 0.00005))
    for j in range(NS): faces.append((0, 1 + j, 1 + (j + 1) % NS))
    for i in range(NR - 1):
        b0, b1 = 1 + i * NS, 1 + (i + 1) * NS
        for j in range(NS): faces.append((b0 + j, b1 + j, b1 + (j + 1) % NS, b0 + (j + 1) % NS))
    me.from_pydata(verts, [], faces); me.update()
    for p in me.polygons: p.use_smooth = True
    return me

def build_ribbon(t):
    """one continuous curve: nozzle → free fall (thinning, gentle sway) → landing → laid coils sinking into the pool"""
    pts = []                      # (co, radius)
    top = Vector((C.x - 0.004 + 0.0015 * math.sin(t * 0.07), C.y + 0.002, TOP))
    rope_r = 0.0031
    if t < T_LAND:                # tip still falling
        tipz = 0.15 - (0.15 - 0.004) * max(0.0, (t - 1) / (T_LAND - 1))
        n = 90
        for k in range(n + 1):
            sfr = k / n; z = TOP + (tipz - TOP) * sfr
            r = 0.0052 - 0.0018 * sfr
            taper = min(1.0, (1 - sfr) / 0.06) ** 0.5 if sfr > 0.94 else 1.0
            pts.append((Vector((top.x, top.y, z)), r * max(0.05, taper)))
        return pts
    L = land(t); Lz = pool_h(L.x, L.y, t) + rope_r * 0.9
    end = Vector((L.x, L.y, Lz)); n = 120
    for k in range(n + 1):
        sfr = k / n
        bend = sfr ** 4                                  # viscous stream bends only just above the pool
        p = top.lerp(Vector((end.x, end.y, top.z)), bend); p.z = TOP + (Lz - TOP) * sfr
        sway = 0.0016 * math.sin(2 * math.pi * (sfr * 1.3 - t / 40)) * 4 * sfr * (1 - sfr)
        p.x += sway; p.y += 0.5 * sway
        r = 0.0052 - 0.0021 * sfr ** 0.7               # gravity thinning
        if sfr > 0.93: r = r + (rope_r - r) * (sfr - 0.93) / 0.07
        pts.append((p, r))
    # laid rope: history of landing points; older coils sink and widen as they melt into the pool
    T_HIST = 26.0; steps = 140
    for k in range(1, steps + 1):
        age = T_HIST * k / steps; tt = t - age
        if tt < T_LAND: break
        P = land(tt); sink = min(1.0, age / T_HIST) ** 1.3
        rr = rope_r * (1 + 0.35 * sink)
        z = pool_h(P.x, P.y, t) + rr * (0.9 - 1.5 * sink)
        pts.append((Vector((P.x, P.y, z)), rr))
    return pts

cu = bpy.data.curves.new("Ribbon", 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 10
cu.use_fill_caps = True; cu.resolution_u = 4
rib = bpy.data.objects.new("Ribbon", cu); bpy.context.collection.objects.link(rib); cu.materials.append(MAT)
pool = bpy.data.objects.new("Pool", bpy.data.meshes.new("P0")); bpy.context.collection.objects.link(pool)
def set_frame(f):
    t = float(f)
    cu.splines.clear(); pts = build_ribbon(t)
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.order_u = 4; sp.use_endpoint_u = True; sp.use_smooth = True
    for i, (co, r) in enumerate(pts): sp.points[i].co = (co.x, co.y, co.z, 1); sp.points[i].radius = r
    old = pool.data; pool.data = build_pool(t); pool.data.materials.append(MAT); bpy.data.meshes.remove(old)

# lighting: big soft key for long liquid highlights, warm rim to separate the stream, top strip for the pool sheen
area("Key", (-0.22, -0.18, 0.26), (0, 0, 0.06), 0.28, 2.2, "#fff1e2")
area("Strip", (0.14, -0.12, 0.2), (0, 0, 0.08), 0.6, 2.5, "#ffffff", sy=0.05)
area("Rim", (0.12, 0.3, 0.22), (0, 0, 0.08), 0.5, 9, "#ffb070", sy=0.08)
area("Top", (0.0, 0.06, 0.45), (0, 0, 0.0), 0.35, 0.6, "#ffe7cf")
bk = area("Back", (0, 0.6, 0.15), (0, 0.6, 0.0), 0.8, 3.0, "#c27a3c"); bk.visible_glossy = False   # warm pool of light on the far floor
cams = {"wide": dict(loc=(0.0, -0.30, 0.115), target=(0.0, 0.0, 0.03), lens=62, fstop=3.5),
        "tall": dict(loc=(0.0, -0.33, 0.12), target=(0.0, 0.0, 0.06), lens=48, fstop=4.0)}
c = cams[CAM]; cam = camera(c["loc"], c["target"], c["lens"], c["fstop"])
cam.data.dof.focus_distance = (Vector(c["loc"]) - Vector((0, 0, 0.012))).length
# slow push-in
for f, k in ((1, 1.0), (N, 0.9)):
    cam.location = Vector(c["target"]) + (Vector(c["loc"]) - Vector(c["target"])) * k; cam.keyframe_insert("location", frame=f)
s.view_settings.exposure = float(A.get("exp", "-0.3"))
cycles((W, H), int(A.get("samples", "40")), mblur=False)
out = A.get("out", f"{ROOT}/renders/pour3_{CAM}_{W}"); os.makedirs(out, exist_ok=True)
fr = A.get("frames", "1-96"); a, b = (fr.split("-") + [fr])[:2]; step = int(A.get("step", "1"))
frames = [int(x) for x in A["list"].split(",")] if "list" in A else range(int(a), int(b) + 1, step)
for f in frames:
    p = f"{out}/f{f:04d}.jpg"
    if os.path.exists(p) and not A.get("force"): continue
    s.frame_set(f); set_frame(f); s.render.filepath = p; bpy.ops.render.render(write_still=True); print("RENDERED", p, flush=True)
