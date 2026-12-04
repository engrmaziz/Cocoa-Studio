# Molten chocolate pours onto a bar and pools on slate. Mantaflow viscous liquid + Cycles.
import bpy, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from common import *
A = args(); MODE = A.get("mode", "bake"); RES = int(A.get("res", "96")); END = int(A.get("end", "120"))
CACHE = f"{ROOT}/cache_pour_r{RES}"
s = reset(); s.frame_start, s.frame_end = 1, END; s.render.fps = 24

floor = set_surface()
dark = chocolate("DarkBar", "#1f0e07", rough=0.3, coat=0.35)
bar, W, D, H = bar_mesh("Bar", mat=dark); bar.rotation_euler[2] = 0.35
liquid_mat = chocolate("Molten", "#2a1107", rough=0.07, coat=0.9, bump=0.0, sss=0.18, rough_var=0.04)

# domain: 18 × 16 cm footprint, 16 cm tall
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.08)); dom = bpy.context.object; dom.name = "Domain"; dom.scale = (0.18, 0.16, 0.16)
bpy.ops.object.transform_apply(scale=True)
fm = dom.modifiers.new("Fluid", 'FLUID'); fm.fluid_type = 'DOMAIN'; d = fm.domain_settings
d.domain_type = 'LIQUID'; d.resolution_max = RES; d.cache_directory = CACHE; d.cache_type = 'ALL' if MODE == 'bake' else 'ALL'
d.cache_frame_start, d.cache_frame_end = 1, END
d.use_mesh = True; d.mesh_scale = 2; d.mesh_smoothen_pos = 2; d.mesh_smoothen_neg = 2; d.use_speed_vectors = True
d.use_viscosity = True; d.viscosity_value = 1.5
d.time_scale = float(A.get("ts", "0.5")); d.timesteps_max = int(A.get("tsmax", "2")); d.timesteps_min = 1
d.viscosity_base = 5.0; d.viscosity_exponent = 3
d.surface_tension = 0.2
d.use_adaptive_timesteps = True; d.cfl_condition = 3.0
d.particle_radius = 1.3
dom.data.materials.append(liquid_mat)
dom.hide_render = False

# effectors
for o in (bar,):
    m = o.modifiers.new("Fluid", 'FLUID'); m.fluid_type = 'EFFECTOR'; m.effector_settings.effector_type = 'COLLISION'; m.effector_settings.surface_distance = 0.0005

# inflow: a ~1.2 cm nozzle, 12 cm above the bar, swaying slightly so the stream folds
bpy.ops.mesh.primitive_cylinder_add(radius=0.0042, depth=0.01, location=(0.01, 0.0, 0.145)); inf = bpy.context.object; inf.name = "Inflow"
m = inf.modifiers.new("Fluid", 'FLUID'); m.fluid_type = 'FLOW'; fs = m.flow_settings
fs.flow_type = 'LIQUID'; fs.flow_behavior = 'INFLOW'; fs.use_initial_velocity = True; fs.velocity_coord = (0, 0, -0.35); fs.use_plane_init = False
inf.hide_render = True
fs.use_inflow = True
fs.keyframe_insert("use_inflow", frame=1); fs.use_inflow = False; fs.keyframe_insert("use_inflow", frame=int(END * 0.72))
for f, x, y in ((1, 0.012, 0.0), (int(END * 0.3), -0.004, 0.012), (int(END * 0.55), -0.018, -0.006), (int(END * 0.72), 0.0, -0.012)):
    inf.location = (x, y, 0.145); inf.keyframe_insert("location", frame=f)

if MODE == "bake":
    bpy.context.view_layer.objects.active = dom; dom.select_set(True)
    with bpy.context.temp_override(object=dom, active_object=dom):
        bpy.ops.fluid.bake_all()
    bpy.ops.wm.save_as_mainfile(filepath=f"{ROOT}/pour_r{RES}.blend")
    print("BAKED", flush=True)
