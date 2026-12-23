"""Folds the front panels of the test car. blender -b --factory-startup -P crash_panels.py -- <car.glb> <folder>
Each panel gets a regular net on its surface. The nets are sheets that a flat wall pushes together, solved by Blender's cloth
solver, so the folds are not drawn by hand. The places of the nets at five depths are written to nets.json; crash_car.py bends
the real panels with them. An illustration: the stiffness is chosen for the eye and is not that of a real car."""
import bpy, sys, math, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
src, out = sys.argv[sys.argv.index("--") + 1:][:2]
NOSE = 2.335
DEPTHS = [.12, .27, .43, .6, .8]
FRAMES = 160
# How high the bonnet stands. 0.8 gives the lower fold of car-crash-low.glb.
RISE = 1.8
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
body = bpy.data.objects["body"]; me = body.data; me.transform(body.matrix_world); body.matrix_world.identity(); body.hide_render = True; mats = [m.name for m in me.materials]
skin = [p for p in me.polygons if mats[p.material_index].startswith("Paint") and p.center.x > .9]
tree = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(p.vertices) for p in skin])
scene = bpy.context.scene

def net(name, us, vs, ray, pin, keep=lambda p: True):
    pts, at = [], {}
    for i, u in enumerate(us):
        for j, v in enumerate(vs):
            o, d = ray(u, v); hit, n, _, _ = tree.ray_cast(Vector(o), Vector(d).normalized(), 2.5)
            if hit and keep(hit): at[i, j] = len(pts); pts.append(hit)
    faces = []
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if all(k in at for k in q):
                f = [at[k] for k in q]
                if max((pts[f[a]] - pts[f[a - 1]]).length for a in range(4)) < .11: faces.append(f)
    used = sorted({i for f in faces for i in f}); new = {o: n for n, o in enumerate(used)}
    m = bpy.data.meshes.new(name); m.from_pydata([pts[i] for i in used], [], [[new[i] for i in f] for f in faces]); m.update()
    o = bpy.data.objects.new(name, m); scene.collection.objects.link(o)
    g = o.vertex_groups.new(name="pin")
    for v in m.vertices:
        w = pin(v.co)
        if w > 0: g.add([v.index], w, 'REPLACE')
    print("NET", name, len(m.vertices), len(faces), "pinned", sum(pin(v.co) > 0 for v in m.vertices))
    return o
span = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]
# The bonnet: seen from above. Its hinges sit at the windscreen.
def hood_edge(x): return .66 - (x - 1.3) * .28
bonnet = net("bonnet", span(1.3, 2.31, 30), span(-.68, .68, 40), lambda x, y: ((x, y, 2), (0, 0, -1)), lambda p: 1 if p.x < 1.56 and p.z > .6 else 0, lambda p: abs(p.y) < hood_edge(p.x) and p.z > .6)
# The bumper: around the front, from one wheel to the other.
bumper = net("bumper", span(-1.33, 1.33, 62), span(.13, .6, 14), lambda a, z: ((1.35 + 3 * math.cos(a) * .9, 3 * math.sin(a), z), (-math.cos(a) * .9, -math.sin(a), 0)), lambda p: .3 if p.x < 1.82 else 0, lambda p: p.x > 1.6)
wings = [net("wing_" + n, span(1.05, 2.26, 36), span(-.25, 1.25, 22), lambda x, a, s=s: ((x, s * (.3 + 1.4 * math.cos(a)), .48 + 1.4 * math.sin(a)), (0, -s * math.cos(a), -math.sin(a))), lambda p: 1 if p.x < 1.16 else 0, lambda p, s=s: abs(p.y) > hood_edge(p.x) and (p.z > .6 or p.x < 1.6)) for n, s in (("l", 1), ("r", -1))]
nets = [bonnet, bumper, *wings]

def solid(name, lo, hi):
    m = bpy.data.meshes.new(name); c = [(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    m.from_pydata(c, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); o = bpy.data.objects.new(name, m); scene.collection.objects.link(o)
    k = o.modifiers.new("c", 'COLLISION'); o.collision.thickness_outer = .012; o.collision.cloth_friction = 6; o.collision.damping = .6; o.collision.use_culling = False
    return o
wall = solid("wall", (0, -3, -1), (.6, 3, 3))
bay = solid("bay", (1.2, -.55, .1), (1.5, .55, .66))
solid("road", (0, -3, -.4), (4, 3, .07))
START = 8
for f in range(1, FRAMES + 1):
    k = max(0, min(1, (f - START) / (FRAMES - START))); wall.location.x = NOSE + .015 - DEPTHS[-1] * k; wall.keyframe_insert("location", index=0, frame=f)

def step(x, a, b): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def guide(name, p, d):
    """Where the car holds the sheet when the front is pushed in by d: the mounts behind it fold up, the front first."""
    u = max(0, min(1, (p.x - NOSE + 1.15) / 1.15)); q = p.copy(); q.x -= d * u ** 1.6
    if name == "bonnet":
        k = max(0, min(1, (p.x - 1.5) / .72)); roof = 1 - abs(2 * k - 1) ** 1.3
        run = .72; short = min(.97, d * .92 / run); q.z += roof * run / 2 * math.sqrt(max(0, 1 - (1 - short) ** 2)) * RISE * (1 + .1 * math.sin(p.y * 3 + 1))
        q.x += .05 * step(d, .1, .5) * roof
    elif name == "bumper": q.z -= .03 * step(d, 0, .4) * (1 if p.z < .35 else -.6)
    else: q.y += math.copysign(1, p.y) * d * .2 * math.sin(math.pi * max(0, min(1, (p.x - 1.2) / 1.0))) * step(p.z, .9, .6)
    q.x = min(q.x, NOSE - d - .02); return q
import random
random.seed(7)
for o in nets:
    # No sheet is perfect. Small faults decide where it folds first, and the two sides differ.
    ph = [random.uniform(0, 6) for _ in range(4)]
    for v in o.data.vertices:
        if v.co.x > 1.6:
            q = .003 * (math.sin(v.co.x * 11 + ph[0] + v.co.y * 3) + math.sin(v.co.y * 5.3 + ph[1] + v.co.z * 4))
            # The bonnet has a groove across it, where it is made to fold upwards.
            if o is bonnet: q += .022 * math.exp(-((v.co.x - 1.84 - .05 * v.co.y) / .1) ** 2)
            v.co += v.normal * (q if v.normal.z > 0 or o is not bonnet else -q)
    # The mounts hold every sheet a little, and its fixed edge fully.
    o.shape_key_add(name="rest"); N = 9; rest = [v.co.copy() for v in o.data.vertices]
    for i in range(1, N):
        k = o.shape_key_add(name=f"g{i}"); d = DEPTHS[-1] * i / (N - 1)
        for v, c in zip(rest, k.data): c.co = guide(o.name, v, d)
        for j, w in ((i - 1, 0), (i, 1), (i + 1, 0)):
            k.value = w; k.keyframe_insert("value", frame=START + (FRAMES - START) * j / (N - 1))
    ac = o.data.shape_keys.animation_data.action
    for l in ac.layers:
        for st in l.strips:
            for b in st.channelbags:
                for fc in b.fcurves:
                    for q in fc.keyframe_points: q.interpolation = 'LINEAR'
    g = o.vertex_groups["pin"]; hold = {"bonnet": .16, "bumper": .03}.get(o.name, .22)
    for v in o.data.vertices:
        if not v.groups: g.add([v.index], hold, 'REPLACE')
    c = o.modifiers.new("cloth", 'CLOTH'); s = c.settings; heavy = o is bumper
    s.quality = 14; s.mass = .35; s.air_damping = 4; s.vertex_group_mass = "pin"; s.pin_stiffness = 6
    s.tension_stiffness = s.compression_stiffness = 160; s.shear_stiffness = 60; s.bending_stiffness = 130 if not heavy else 110
    s.tension_damping = s.compression_damping = s.shear_damping = 25; s.bending_damping = 6
    s.effector_weights.gravity = 0
    k = c.collision_settings; k.collision_quality = 5; k.distance_min = .008; k.use_self_collision = True; k.self_distance_min = .012; k.self_friction = 5
    c.point_cache.frame_start = 1; c.point_cache.frame_end = FRAMES
# A look at it.
scene.render.engine = 'BLENDER_WORKBENCH'; scene.display.shading.color_type = 'OBJECT'; scene.display.shading.show_cavity = True; scene.render.resolution_x, scene.render.resolution_y = 900, 560
for o, c in zip(nets, [(.8, .6, .2, 1), (.3, .5, .8, 1), (.4, .75, .4, 1), (.75, .4, .4, 1)]): o.color = c; [setattr(p, "use_smooth", True) for p in o.data.polygons]
for o in bpy.data.objects:
    if o.name.startswith("wheel") or o is wall: o.hide_render = True
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); scene.collection.objects.link(cam); scene.camera = cam; cam.data.lens = 50
def look(f):
    for n, l in (("a", (4.6, -3, 2.1)), ("s", (1.7, -4.5, .8))):
        cam.location = l; cam.rotation_euler = (Vector((1.6, 0, .5)) - Vector(l)).to_track_quat('-Z', 'Y').to_euler(); scene.render.filepath = f"{out}/net-{n}-{f}.png"; bpy.ops.render.render(write_still=True)
want = {round(START + (FRAMES - START) * d / DEPTHS[-1]): d for d in DEPTHS}
first = {o.name: [list(v.co) for v in o.data.vertices] for o in nets}
data = {o.name: {"faces": [list(p.vertices) for p in o.data.polygons], "rest": first[o.name], "at": []} for o in nets}
for f in range(1, FRAMES + 1):
    scene.frame_set(f)
    if f == 1 or f in list(want)[::2]: look(f)
    dg = bpy.context.evaluated_depsgraph_get()
    if f in want:
        for o in nets:
            e = o.evaluated_get(dg).data; pts = [list(v.co) for v in e.vertices]; data[o.name]["at"].append(pts)
            top = max(p[2] for p in pts); far = max(p[0] for p in pts); print("AT", want[f], o.name, "highest", round(top, 3), "front", round(far, 3), "wall", round(wall.location.x, 3), "widest", round(max(abs(p[1]) for p in pts), 3))
json.dump({"depths": DEPTHS, "nets": data}, open(out + "/nets.json", "w"))
