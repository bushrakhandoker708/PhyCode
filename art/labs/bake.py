"""Light calculated with Cycles for the rooms of the laboratory. blender -b --factory-startup -P bake.py -- <models> <out> <room> [look.png]
Writes <room>-floor.png and, for the first room, hall.glb with a second map and hall-light.png. The page multiplies them with the surfaces."""
import bpy, sys, os, math
from mathutils import Matrix, Vector
models, out, room, *more = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene; s.render.engine = 'CYCLES'
p = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'NONE'):
    try: p.compute_device_type = kind; p.get_devices(); break
    except Exception: pass
for d in p.devices: d.use = d.type != 'CPU'
s.cycles.device = 'GPU'; s.cycles.samples = 256; s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.cycles.sample_clamp_indirect = 4
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .65, .8, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0

def load(name):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(models, name + ".glb")); return [o for o in bpy.data.objects if o not in old]
def copies(name, places, height=None, keep=None):
    """Joins one model and puts linked copies at (x, z of the page, turn, lift)."""
    items = load(name); meshes = [o for o in items if o.type == 'MESH' and (keep is None or any(k in o.name for k in keep))]
    for o in meshes: m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m
    for o in items:
        if o not in meshes: bpy.data.objects.remove(o)
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]; bpy.ops.object.join() if len(meshes) > 1 else None
    o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if height:
        v = [q.co for q in o.data.vertices]; lo = [min(q[i] for q in v) for i in range(3)]; hi = [max(q[i] for q in v) for i in range(3)]; k = height / (hi[2] - lo[2])
        o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    made = []
    for x, z, turn, lift in places:
        q = o.copy(); bpy.context.collection.objects.link(q); q.matrix_world = Matrix.Translation((x, -z, lift)) @ Matrix.Rotation(turn, 4, 'Z'); made.append(q)
    bpy.data.objects.remove(o); return made

def dice(seed):
    while True: seed = seed * 16807 % 2147483647; yield seed / 2147483647
X0, X1 = -54, 12
hall = copies("hall", [(X0 + i * 6, 0, 0, 0) for i in range(11)])
for i in range(11):
    for side in (-1, 1):
        a = bpy.data.lights.new("lamp", 'AREA'); a.shape = 'RECTANGLE'; a.size = 1.42; a.size_y = .26; a.energy = 95; a.color = (1, .86, .68)
        o = bpy.data.objects.new("lamp", a); bpy.context.collection.objects.link(o); o.location = (X0 + i * 6 + 3, side * 2.6, 5.38)
for x in (X0, X1): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0, 4)); bpy.context.object.scale = (.2, 19, 8)
if room == "crash":
    # The same dice as in kinetic-energy.ts.
    r = dice(21); n = lambda: next(r); shelf, box, crate = [], [], []; x = -46
    while x < 9:
        if n() < .62: shelf.append((x, -8.1, 0, 0))
        else:
            crate.append((x, -7.6 + n() * .4, n() * .6, 0))
            if n() < .6: crate.append((x + .1, -7.6, n() * .6, .8))
            box += [(x + 1.15, -7.5, n(), 0), (x + 1.2, -7.55, n(), .42)]
        if n() < .35: a = -6.6 + n() * .5; box.append((x + .4, a, n() * 2, 0))
        if n() < .4: a = 7.4 + n() * .6; crate.append((x, a, n() * .5, 0))
        x += 3.1
    copies("shelves", shelf, 2.3); copies("box", box, .42); copies("crate", crate, .8); copies("barrier", [(4.4, -3.3 + i * 2.1, math.pi / 2, 0) for i in range(4)], .85)
    copies("crash", [(-2 * i, 0, 0, 0) for i in range(27)], keep=["track"]); copies("crash", [(0, 0, 0, 0)], keep=["holder", "absorber", "camera_rig"]); copies("crash", [(-.75, 0, 0, 0)], keep=["gate"])

def bake(o, size, path, strength):
    img = bpy.data.images.new("light", *size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    for slot in o.material_slots:
        m = slot.material; m.use_nodes = True; t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = img; m.node_tree.nodes.active = t
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    s.render.bake.margin = 6; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True)
    import numpy as np
    a = np.array(img.pixels[:], dtype=np.float32).reshape(size[1], size[0], 4)[..., :3]; print("BAKE", path, "mean", a.mean((0, 1)), "p99", np.percentile(a, 99))
    # A square root keeps the dark parts smooth in 8 bits.
    a = np.sqrt(np.clip(a / strength, 0, 1)); q = bpy.data.images.new("png", *size, alpha=False); q.colorspace_settings.name = 'Non-Color'
    b = np.ones((size[1], size[0], 4), np.float32); b[..., :3] = a; q.pixels = b.ravel(); q.filepath_raw = os.path.join(out, path); q.file_format = 'PNG'; q.save()

bpy.ops.mesh.primitive_plane_add(size=1, location=((-56 + 16) / 2, 0, 0)); floor = bpy.context.object; floor.scale = (72, 19, 1); bpy.ops.object.transform_apply(scale=True)
m = bpy.data.materials.new("floor"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.2, .19, .17, 1); m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .8; floor.data.materials.append(m)
if more:
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.collection.objects.link(cam); cam.data.lens = 26; cam.location = (-11, -1.6, 1.75); cam.rotation_euler = (Vector((0, .4, .9)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = cam
    s.render.resolution_x, s.render.resolution_y = 1100, 600; s.view_settings.view_transform = 'AgX'; s.view_settings.exposure = 1; s.render.filepath = more[0]; s.cycles.samples = 64; bpy.ops.render.render(write_still=True); s.cycles.samples = 256
bake(floor, (2048, 512), room + "-floor.png", 1.0)
if room == "crash":
    o = hall[5]; o.data = o.data.copy(); me = o.data
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    me.uv_layers.new(name="Light"); me.uv_layers.active_index = len(me.uv_layers) - 1
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
    bake(o, (2048, 2048), "hall-light.png", .4)
    o.location = (0, 0, 0)
    for l in list(me.color_attributes): me.color_attributes.remove(l)
    for x in list(bpy.data.objects):
        if x is not o: bpy.data.objects.remove(x)
    for slot in o.material_slots:
        for t in [t for t in slot.material.node_tree.nodes if t.type == 'TEX_IMAGE']: slot.material.node_tree.nodes.remove(t)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "hall-lit.glb"), export_format='GLB', export_yup=True, export_animations=False)
