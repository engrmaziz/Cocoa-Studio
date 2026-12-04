import bpy, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from common import *
A = args(); RES = int(A.get("res", "64")); CAM = A.get("cam", "wide")
W, H = [int(x) for x in A.get("size", "960x540").split("x")]
bpy.ops.wm.open_mainfile(filepath=A.get("blend", f"{ROOT}/pour_r{RES}.blend"))
s = bpy.context.scene
world("studio_small_09_2k.hdr", strength=0.25, bg="#060302")
dom = bpy.data.objects["Domain"]
for p in dom.data.polygons: p.use_smooth = True          # smooth-shade the generated fluid surface
sm = dom.modifiers.new("relax", 'SMOOTH'); sm.factor = 0.5; sm.iterations = 2
for m in bpy.data.materials:
    if m.name.startswith("Molten"):
        b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = srgb("#1a0a04")
        b.inputs["Subsurface Weight"].default_value = 0.08; b.inputs["Coat Weight"].default_value = 0.6
for m in bpy.data.materials:
    if m.name.startswith("Slate"): m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=srgb("#040201"); m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value=0.5; m.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value=0.0; m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value=0.18; m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value=0.65
area("Key", (-0.26, -0.2, 0.3), (0, 0, 0.05), 0.25, 6, "#fff1e0")
area("Rim", (0.16, 0.3, 0.26), (0, 0, 0.05), 0.4, 14, "#ffb877", sy=0.08)
area("Top", (0.05, 0.05, 0.55), (0, 0, 0.03), 0.25, 2, "#ffffff")
area("Kick", (0.3, -0.1, 0.06), (0, 0, 0.03), 0.15, 2, "#ffd9b0")
cams = {
  "wide": dict(loc=(0.0, -0.36, 0.13), target=(0.0, 0.0, 0.03), lens=70, fstop=5.6),
  "macro": dict(loc=(0.09, -0.16, 0.06), target=(0.0, 0.0, 0.02), lens=90, fstop=4.0),
  "tall": dict(loc=(0.0, -0.40, 0.11), target=(0.0, 0.0, 0.055), lens=55, fstop=5.6),
}
c = cams[CAM]; camera(c["loc"], c["target"], c["lens"], c["fstop"])
cycles((W, H), int(A.get("samples", "48")))
fr = A.get("frames", "40"); a, b = (fr.split("-") + [fr])[:2]
render_frames(A.get("out", f"{ROOT}/renders/pour_{CAM}_r{RES}_{W}"), int(a), int(b), int(A.get("step", "1")))
