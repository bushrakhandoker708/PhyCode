"""The still things of the crash hall and of the cargo hall, lit with Cycles. blender -b --factory-startup -P workshop.py -- <models> <out> <look | set | hall | floor> [cargo]
Places are written as on the page: x along the track, z towards the camera side, so Blender's y is -z. The prop models are CC0 scans of Poly Haven.
set: workshop.glb with a second map and workshop-light.png. hall: hall-lit.glb and hall-light.png. floor: crash-floor.png with tyre marks."""
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Matrix, Vector
from kit import reset, mat, box, cyl, pipe, text, empty
models, out, job, *more = sys.argv[sys.argv.index("--") + 1:]
CARGO = bool(more); NAME = "cargo" if CARGO else "workshop"
reset(); s = bpy.context.scene; s.render.engine = 'CYCLES'
p = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'NONE'):
    try: p.compute_device_type = kind; p.get_devices(); break
    except Exception: pass
for d in p.devices: d.use = d.type != 'CPU'
s.cycles.device = 'GPU'; s.cycles.samples = 160; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0
P = lambda x, y, z: Vector((x, -z, y))

MOST = dict(box=350, crate=1500, barrier=700, rack=900, barrel=700, chest=5000, drill=6000, breaker=2500, extinguisher=3500, desk=3500, laptop=4000, truck=3500, stool=3000)
def pick(*items):
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in items: o.select_set(True)
    bpy.context.view_layer.objects.active = items[0]
def model(name, height=None, keep=None, drop=()):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(models, name + ".glb")); new = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update()
    ms = [o for o in new if o.type == 'MESH' and (keep is None or any(k in o.name or (o.parent and k in o.parent.name) for k in keep)) and not any(k in o.name for k in drop)]
    for o in ms: m = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(m); o.matrix_world = Matrix()
    for o in new:
        if o not in ms: bpy.data.objects.remove(o)
    pick(*ms)
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    if o.data.uv_layers: o.data.uv_layers[0].name = "UVMap"
    # The materials multiply with this layer, so it must stay, but white.
    for a in o.data.color_attributes: a.data.foreach_set('color', [1.0] * (4 * len(a.data)))
    tris = sum(len(q.vertices) - 2 for q in o.data.polygons); most = MOST.get(name, 9e9)
    if tris > most: q = o.modifiers.new('d', 'DECIMATE'); q.ratio = most / tris; pick(o); bpy.ops.object.modifier_apply(modifier='d'); print('LESS', name, tris, '->', most)
    if height:
        v = [q.co for q in o.data.vertices]; lo = [min(q[i] for q in v) for i in range(3)]; hi = [max(q[i] for q in v) for i in range(3)]; k = height / (hi[2] - lo[2])
        o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    return o
def put(o, x, z, turn=0, lift=0):
    q = o.copy(); bpy.context.collection.objects.link(q); q.matrix_world = Matrix.Translation(P(x, lift, z)) @ Matrix.Rotation(turn, 4, 'Z'); return q
def dice(seed):
    while True: seed = seed * 16807 % 2147483647; yield seed / 2147483647

# The room itself, the rails and the absorber. They cast shadows here; the page draws them from their own files.
X0, BAYS = (-28, 8) if CARGO else (-54, 11); END = X0 + BAYS * 6
bay = model("hall"); hall = [put(bay, X0 + i * 6, 0) for i in range(BAYS)]; bpy.data.objects.remove(bay)
for x in (X0, END): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0, 4)); bpy.context.object.scale = (.2, 19, 8); bpy.context.object.data.materials.append(mat("wall", "a3a292", 0, .7))
if not CARGO:
    track = model("crash", keep=["track"]); rig = [put(track, -2 * i, 0) for i in range(24)]; bpy.data.objects.remove(track); rig += [model("crash", keep=["holder", "absorber", "camera_rig"])]
    gate = model("crash", keep=["gate"]); gate.location.x = -.75; rig.append(gate)
bpy.ops.mesh.primitive_plane_add(size=1, location=((X0 + END) / 2 + (1 if not CARGO else 0), 0, 0)); floor = bpy.context.object; floor.scale = (48 if CARGO else 72, 19, 1); bpy.ops.object.transform_apply(scale=True); floor.data.materials.append(mat("floor", "7b7871", 0, .8))
for i in range(BAYS):
    for side in (-1, 1):
        a = bpy.data.lights.new("lamp", 'AREA'); a.shape = 'RECTANGLE'; a.size = 1.42; a.size_y = .26; a.spread = math.radians(105); a.energy = 105 if (i + (side > 0)) % 2 else 34; a.color = (1, .85, .66)
        o = bpy.data.objects.new("lamp", a); bpy.context.collection.objects.link(o); o.location = (X0 + i * 6 + 3, side * 2.6, 5.38)

before = set(bpy.data.objects)
dark, steel, yellow, black, white, grey = mat("set_dark", "24261f", 0, .5), mat("set_steel", "9a9d9d", 1, .4), mat("set_yellow", "c99a28", 0, .55), mat("set_cable", "0f0f10", 0, .6), mat("set_white", "d8d5c8", 0, .6), mat("set_grey", "5d625a", 0, .5)
prop = {n: model(n, h) for n, h in (("box", .42), ("crate", .8), ("barrier", .85), ("rack", None), ("barrel", None), ("chest", None), ("drill", None), ("breaker", None), ("extinguisher", None), ("desk", None), ("laptop", None), ("truck", None), ("stool", None))}
door = model("door", 3.4, drop=("graffiti",))
r = dice(33); n = lambda: next(r)
def rack(x, z, turn=0):
    put(prop["rack"], x, z, turn)
    for level in (.02, .62, 1.24):
        for k in (-.22, .2):
            if n() < .62: put(prop["box"], x + k * math.cos(turn), z - k * math.sin(turn), turn + (n() - .5) * .5, level + .02)
if CARGO:
    # A cargo hall: racks close on the far side, goods waiting, the door behind the winch.
    for x in np.arange(-26, 18, 1.0):
        if int(x) % 6 in (4, 5): continue
        rack(float(x), -4.1)
    for x in (-21.6, -9.6, 2.4, 14.4): put(prop["crate"], x, -4.0, .1); put(prop["crate"], x + .1, -4.0, -.06, .8); put(prop["barrel"], x + 1.0, -4.1, n() * 6)
    for x in range(-24, 18, 8): k = n(); put(prop["crate"], x + k, -8, n()); put(prop["barrel"], x + 2 + k, -7.9, n() * 6); put(prop["barrel"], x + 2.7 + k, -8.1, n() * 6); rack(x + 4.5 + k, -8.2)
    for x in (-3.4, 7.2): put(prop["truck"], x, -2.7, .4 + n())
    for x, z in ((-2.4, -2.6), (-1.95, -2.75), (5.1, -2.9), (10.6, -2.7), (11.1, -2.85)): put(prop["box"], x, z, n() * 1.5)
    put(prop["box"], -2.2, -2.7, .3, .42); put(prop["extinguisher"], 15.6, -2.2, -.4); put(prop["desk"], 13.2, -2.55, .06); put(prop["laptop"], 13.0, -2.6, .25, .79); put(prop["stool"], 13.1, -1.75); put(prop["chest"], 13.7, -2.6, -.1, .79)
    for i in range(3): put(prop["barrier"], 18.2, -3.1 + i * 2.1, math.pi / 2)
    put(door, END - .34, 0, -math.pi / 2); put(prop["breaker"], 2, -8.72, 0, 1.55)
    pipe("supply", [P(16.9, .1, -.3), P(16.2, .012, -1.6), P(14.8, .012, -1.5), P(14.4, .012, -3.4), P(9, .012, -5.6), P(2.2, .012, -7.6), P(2, 1.4, -8.8)], .013, black, None, 4)
    for x, turn, words in ((15.2, -.5, ("WINCH", "KEEP CLEAR")),):
        e = empty("sign", P(x, 0, 1.9)); e.rotation_euler.z = turn - .9
        box("post", (.04, .04, 1.05), (0, 0, .52), dark, e); box("foot", (.42, .3, .03), (0, 0, .015), dark, e); box("board", (.55, .02, .38), (0, -.03, 1.05), yellow, e)
        for k, line in enumerate(words): text("words", line, .075, (0, -.042, 1.11 - k * .12), dark, (math.pi / 2, 0, 0), e)
else:
    # Beside the absorber: the control desk, its cables and the tools.
    put(prop["desk"], -2.6, -3.1, .12); put(prop["laptop"], -2.9, -3.15, .3, .79); put(prop["stool"], -2.5, -2.3); put(prop["chest"], -1.95, -3.15, -.1, .79)
    box("monitor", (.62, .035, .38), P(-2.32, 1.06, -3.3), dark, rot=(0, 0, .25)); box("monitor foot", (.2, .14, .02), P(-2.32, .8, -3.3), dark, rot=(0, 0, .25)); box("monitor neck", (.05, .03, .12), P(-2.32, .86, -3.31), dark)
    put(prop["extinguisher"], -.9, -2.3, -.3); put(prop["drill"], .9, -4.3, .2, .85); box("bench", (1.7, .75, .05), P(1.1, .825, -4.3), grey)
    for x in (.35, 1.85):
        for z in (-4.6, -4.0): box("bench leg", (.06, .06, .8), P(x, .4, z), dark)
    put(prop["truck"], 2.6, -4.6, .5); put(prop["barrel"], 3.3, -3.3, .4); put(prop["barrel"], 3.95, -3.55, 2); put(prop["barrel"], 3.5, -4.0, 4)
    for k, (z, y) in enumerate(((-.4, .02), (-.5, .02), (-.62, .02))): pipe("lead", [P(-.75, .75 - k * .02, -.34), P(-.8, .1, -.5 + k * .03), P(-1.0 - k * .1, .012, -1.0), P(-1.7, .012, -1.5 - k * .12), P(-1.9 + k * .1, .012, -2.5), P(-2.1, .012, -3.5), P(-2.2, .8, -3.55)], .009, black, None, 4)
    pipe("supply", [P(-3.4, .012, -3.4), P(-5, .012, -4.6), P(-4.2, .012, -6.2), P(-6, .012, -7.6), P(-6, 1.2, -8.75)], .013, black, None, 4)
    box("cover", (.9, .26, .035), P(-1.45, .015, -1.35), yellow, rot=(0, 0, .8), bevel=.012)
    # Two work lamps that make the pool of light on the absorber.
    for x, z in ((-1.3, -1.7), (1.6, -2.0)):
        for d in range(0, 360, 120): a = math.radians(d + 20); pipe("lamp leg", [P(x, .75, z), P(x + .5 * math.cos(a), 0, z + .5 * math.sin(a))], .013, dark, None, 3, smooth=False)
        cyl("lamp pole", .016, 1.5, P(x, 1.35, z), steel, seg=12)
        aim = (P(.3, .9, 0) - P(x, 2.1, z)).normalized(); turn = aim.to_track_quat('-Z', 'Y').to_euler()
        box("lamp head", (.42, .3, .1), P(x, 2.1, z) - aim * .06, dark, rot=turn, bevel=.01); box("lamp glass", (.36, .24, .012), P(x, 2.1, z), mat("set_lamp", "fff0d2", 0, .4, 14), rot=turn, bevel=0)
        a = bpy.data.lights.new("work", 'AREA'); a.shape = 'RECTANGLE'; a.size = .36; a.size_y = .24; a.spread = math.radians(95); a.energy = 75; a.color = (1, .9, .76); o = bpy.data.objects.new("work", a); bpy.context.collection.objects.link(o); o.location = P(x, 2.1, z) + aim * .02; o.rotation_euler = turn
    # Signs, barriers and the door behind the absorber.
    for x, z, turn, words in ((-4.4, -1.75, .25, ("TEST AREA", "KEEP CLEAR")), (4.0, -1.5, -.5, ("NO ENTRY", "DURING A TEST"))):
        e = empty("sign", P(x, 0, z)); e.rotation_euler.z = turn
        box("post", (.04, .04, 1.25), (0, 0, .62), dark, e); box("foot", (.42, .3, .03), (0, 0, .015), dark, e); box("board", (.62, .02, .42), (0, -.03, 1.25), yellow, e); box("edge", (.56, .004, .36), (0, -.041, 1.25), dark, e, bevel=0); box("inner", (.54, .004, .34), (0, -.0435, 1.25), yellow, e, bevel=0)
        for k, line in enumerate(words): text("words", line, .085, (0, -.047, 1.31 - k * .13), dark, (math.pi / 2, 0, 0), e)
    for i in range(4): put(prop["barrier"], 5.0, -3.3 + i * 2.1, math.pi / 2)
    put(door, 11.66, -1.5, -math.pi / 2); put(prop["breaker"], -6, -8.72, 0, 1.55)
    # Stores: close behind the rails they make the depth of the picture, and along the wall they fill it.
    for x in range(-46, 10, 7):
        k = n() * .8; rack(x + k, -8.1); rack(x + k + .98, -8.1); put(prop["crate"], x + 2.9 + k, -7.7, n() * .5)
        if n() < .8: put(prop["crate"], x + 3.0 + k, -7.7, n() * .5, .8)
        put(prop["box"], x + 3.9 + k, -7.4, n() * 2); put(prop["barrel"], x + 4.8 + k, -7.9, n() * 6); put(prop["barrel"], x + 5.45 + k, -7.8, n() * 6)
    for x in (-9.5, -17, -26, -35): put(prop["crate"], x, -3.4, .2 + n() * .3); put(prop["crate"], x + 1.05, -3.6, -.1); put(prop["box"], x + .1, -3.4, .4, .8); put(prop["box"], x + 2.1, -3.2, 1.1); put(prop["barrel"], x - 1.1, -3.7, n() * 6)
    for x in (-6.8, -21, -30): put(prop["barrier"], x, -2.6, .06)
# The two end walls, only the side that is seen.
for x, turn in ((END - .12, -1), (X0 + .12, 1)): bpy.ops.mesh.primitive_plane_add(size=1, location=(x, 0, 3.95), rotation=(0, turn * math.pi / 2, 0)); o = bpy.context.object; o.scale = (7.9, 18.6, 1); o.data.materials.append(mat("end_wall", "a3a292", 0, .7))
for q in [*prop.values(), door]: bpy.data.objects.remove(q)
props = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']

def bake(o, size, name, strength, after=None):
    img = bpy.data.images.new("light", *size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    for m in {q.material for q in o.material_slots}: m.use_nodes = True; t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = img; m.node_tree.nodes.active = t; t.name = "bake"
    pick(o); s.render.bake.margin = 5; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True)
    for m in {q.material for q in o.material_slots}: m.node_tree.nodes.remove(m.node_tree.nodes["bake"])
    a = np.array(img.pixels[:], dtype=np.float32).reshape(size[1], size[0], 4)[..., :3]; print("BAKE", name, "mean", a.mean((0, 1)).round(3), "p99", round(float(np.percentile(a, 99)), 3))
    if after: a = after(a)
    b = np.ones((size[1], size[0], 4), np.float32); b[..., :3] = np.sqrt(np.clip(a / strength, 0, 1)); q = bpy.data.images.new("png", *size, alpha=False); q.colorspace_settings.name = 'Non-Color'; q.pixels = b.ravel(); q.filepath_raw = os.path.join(out, name); q.file_format = 'PNG'; q.save()
def second_map(o):
    me = o.data; me.uv_layers.new(name="Light"); me.uv_layers.active_index = len(me.uv_layers) - 1; pick(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0008); bpy.ops.object.mode_set(mode='OBJECT')
def save(o, name):
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    pick(o); bpy.ops.export_scene.gltf(filepath=os.path.join(out, name), export_format='GLB', export_yup=True, export_animations=False, use_selection=True)

if job == "look":
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.collection.objects.link(cam); s.camera = cam; s.render.resolution_x, s.render.resolution_y = 1100, 600; s.view_settings.view_transform = 'AgX'; s.view_settings.exposure = 1.6; s.cycles.samples = 40
    for k, (at, to, lens) in enumerate((((P(-3.4, 1.35, 2.1), P(3, .7, -1.2), 26), (P(9, 1.4, 3), P(15, .7, -1), 26)) if CARGO else ((P(-10.6, 1.2, .9), P(-6, 1.05, -.8), 26), (P(-1.4, 1.35, 1.3), P(-.2, 1, -.6), 26)))): cam.location = at; cam.data.lens = lens; cam.rotation_euler = (to - at).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = os.path.join(out, f"{NAME}-look{k}.png"); bpy.ops.render.render(write_still=True)
    print("SET triangles", sum(sum(len(q.vertices) - 2 for q in o.data.polygons) for o in props))
if job == "set":
    for o in props: o.data = o.data.copy(); m = o.matrix_world.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix()
    pick(*props); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = NAME; second_map(o); bake(o, (2048, 2048), NAME + "-light.png", 1.0); save(o, NAME + ".glb")
if job == "hall":
    for o in props: o.hide_render = True
    o = hall[5]; o.data = o.data.copy(); second_map(o); bake(o, (2048, 2048), "hall-light.png", .4); o.location = (0, 0, 0); save(o, "hall-lit.glb")
if job == "floor":
    def used(a):
        # Tyre marks of a fork lift and old stains, painted into the light. Row 0 is z = +9.5.
        H, W = a.shape[:2]; X = (np.arange(W) + .5) / W * (48 if CARGO else 72) + (X0 if CARGO else -56); Z = 9.5 - (np.arange(H)[:, None] + .5) / H * 19; k = np.ones((H, W), np.float32); g = np.random.default_rng(5); X2 = np.broadcast_to(X, (H, W))
        for _ in range(16):
            z0, bend, long, x0 = g.uniform(-6.5, -1.6), g.uniform(-1.6, 1.6), g.uniform(4, 13), g.uniform(-50, 4)
            for off in (-.45, .45):
                path = z0 + off + bend * np.sin((X - x0) / long * 2.2); along = np.clip((X - x0) / 1.5, 0, 1) * np.clip((x0 + long - X) / 1.5, 0, 1); k *= 1 - .42 * along * np.exp(-((Z - path) / .085) ** 4)
        for _ in range(60):
            x0, z0, rad = g.uniform(-54, 10), g.uniform(-8, 8), g.uniform(.08, .5); k *= 1 - g.uniform(.12, .5) * np.exp(-(((X2 - x0) / rad) ** 2 + ((Z - z0) / rad / .7) ** 2) ** 1.6)
        return a * k[..., None]
    bake(floor, (2048, 768) if CARGO else (3072, 768), "cargo-floor.png" if CARGO else "crash-floor.png", 1.6, used)
