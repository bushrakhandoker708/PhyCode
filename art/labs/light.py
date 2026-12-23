"""Shared steps for rooms whose light is calculated with Cycles: models of scans, a second map, the bake and the test pictures.
Places are written as on the page: x, y up, z towards the camera side, so Blender's y is -z."""
import bpy, os, math
import numpy as np
from mathutils import Matrix, Vector
P = lambda x, y, z: Vector((x, -z, y))

def cycles(samples=160):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'NONE'):
        try: p.compute_device_type = kind; p.get_devices(); break
        except Exception: pass
    for d in p.devices: d.use = d.type != 'CPU'
    s.cycles.device = 'GPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0
    return s
def pick(*items):
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in items: o.select_set(True)
    bpy.context.view_layer.objects.active = items[0]
def scan(path, most=None, height=None):
    """One mesh from a downloaded model, standing on the ground, with its long side as it was."""
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update()
    ms = [o for o in new if o.type == 'MESH']
    for o in ms: m = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(m); o.matrix_world = Matrix()
    for o in new:
        if o not in ms: bpy.data.objects.remove(o)
    pick(*ms)
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.data.uv_layers[0].name = "UVMap"
    for a in o.data.color_attributes: a.data.foreach_set('color', [1.0] * (4 * len(a.data)))
    tris = sum(len(q.vertices) - 2 for q in o.data.polygons)
    if most and tris > most: q = o.modifiers.new('d', 'DECIMATE'); q.ratio = most / tris; bpy.ops.object.modifier_apply(modifier='d')
    v = [q.co for q in o.data.vertices]; lo = [min(q[i] for q in v) for i in range(3)]; hi = [max(q[i] for q in v) for i in range(3)]; k = height / (hi[2] - lo[2]) if height else 1
    o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    print("SCAN", os.path.basename(path), tris, [round((hi[i] - lo[i]) * k, 2) for i in range(3)]); return o
def put(o, x, z, turn=0, lift=0):
    q = o.copy(); bpy.context.collection.objects.link(q); q.matrix_world = Matrix.Translation(P(x, lift, z)) @ Matrix.Rotation(turn, 4, 'Z'); return q
def picture(m, folder, size=None, tint=None, bump=1.0):
    """Gives a material the maps of a Poly Haven texture. The size of a tile is set by `grain`."""
    t = m.node_tree; b = t.nodes["Principled BSDF"]
    def image(name, colour):
        n = t.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(os.path.join(folder, name)); n.image.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'; return n
    d = image("Diffuse.jpg", True)
    if tint:
        x = t.nodes.new("ShaderNodeMix"); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*tint, 1); t.links.new(d.outputs[0], x.inputs[6]); t.links.new(x.outputs[2], b.inputs["Base Color"])
    else: t.links.new(d.outputs[0], b.inputs["Base Color"])
    n = image("nor_gl.jpg", False); k = t.nodes.new("ShaderNodeNormalMap"); k.inputs[0].default_value = bump; t.links.new(n.outputs[0], k.inputs[1]); t.links.new(k.outputs[0], b.inputs["Normal"])
def grain(o, k=1.0, shift=0.0):
    """Lays a wood or wall picture on an object: the grain runs along its longest side, k tiles for each metre."""
    me = o.data; uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap"); size = o.dimensions; long = max(range(3), key=lambda i: size[i])
    for p in me.polygons:
        n = max(range(3), key=lambda i: abs(p.normal[i])); axes = [i for i in range(3) if i != n]
        if long in axes: axes.sort(key=lambda i: i != long)
        for l in p.loop_indices: c = me.vertices[me.loops[l].vertex_index].co; uv.data[l].uv = (c[axes[0]] * k + shift, c[axes[1]] * k + shift * .37)
    return o
def bake(o, size, path, strength):
    s = bpy.context.scene; img = bpy.data.images.new("light", *size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    ms = {q.material for q in o.material_slots}
    for m in ms: t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = img; m.node_tree.nodes.active = t; t.name = "bake"
    pick(o); s.render.bake.margin = 5; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True)
    for m in ms: m.node_tree.nodes.remove(m.node_tree.nodes["bake"])
    a = np.array(img.pixels[:], dtype=np.float32).reshape(size[1], size[0], 4)[..., :3]; print("BAKE", os.path.basename(path), "mean", a.mean((0, 1)).round(3), "p99", round(float(np.percentile(a, 99)), 3), "max", round(float(a.max()), 2))
    b = np.ones((size[1], size[0], 4), np.float32); b[..., :3] = np.sqrt(np.clip(a / strength, 0, 1)); q = bpy.data.images.new("png", *size, alpha=False); q.colorspace_settings.name = 'Non-Color'; q.pixels = b.ravel(); q.filepath_raw = path; q.file_format = 'PNG'; q.save()
def second_map(o):
    me = o.data; me.uv_layers.new(name="Light"); me.uv_layers.active_index = len(me.uv_layers) - 1; pick(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0008); bpy.ops.object.mode_set(mode='OBJECT')
def one(items, name):
    for o in items:
        o.data = o.data.copy(); m = o.matrix_world.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix()
        if not o.data.uv_layers: o.data.uv_layers.new(name="UVMap")
    pick(*items); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o
def save(items, path):
    for o in items:
        if o.type == 'MESH':
            for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    pick(*items); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_animations=False, use_selection=True)
def look(path, at, to, lens=28, size=(1100, 600), exposure=1.0, samples=40):
    s = bpy.context.scene; cam = s.camera or bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    if not s.camera: bpy.context.collection.objects.link(cam); s.camera = cam
    cam.data.clip_start = .01; s.render.resolution_x, s.render.resolution_y = size; s.view_settings.view_transform = 'AgX'; s.view_settings.exposure = exposure; s.cycles.samples = samples
    cam.location = at; cam.data.lens = lens; cam.rotation_euler = (to - at).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = path; bpy.ops.render.render(write_still=True)
