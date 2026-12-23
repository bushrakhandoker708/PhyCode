"""Pictures of real tree models for the far tree line. blender -b --factory-startup -P trees.py -- <out.png> <sky.hdr> <tree.gltf>... (two views of each)"""
import bpy, sys, math
from mathutils import Vector
out, hdr, *files = sys.argv[sys.argv.index("--") + 1:]
n = 0
for f in files:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
    pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)]); c = (lo + hi) / 2; size = max(hi - lo) * 1.02
    s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.eevee.taa_render_samples = 16; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 512; s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; e = w.node_tree.nodes.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(hdr); w.node_tree.links.new(e.outputs[0], w.node_tree.nodes["Background"].inputs[0]); w.node_tree.nodes["Background"].inputs[1].default_value = .6
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", 'SUN')); sun.data.energy = 2.2; bpy.context.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = size
    for a in (0, 100):
        d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), .06)).normalized(); cam.location = Vector((c.x, c.y, lo.z + size / 2)) + d * size * 3; cam.data.clip_end = size * 9
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sun.rotation_euler = (math.radians(45), 0, math.radians(a + 90 - 50))
        s.render.filepath = f"{out}-{n}.png"; bpy.ops.render.render(write_still=True); n += 1
