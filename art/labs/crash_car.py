"""Builds the car that can crash. blender -b --factory-startup -P crash_car.py -- <car.glb> <folder with nets.json> <out.glb>
The front skin is cut into bonnet, bumper cover and two wings, a simple structure is put behind it, and every front part gets one
shape per depth in nets.json (morph targets d1..d5). The nets carry the real panels; lamps and trim ride on them. Illustration only."""
import bpy, bmesh, sys, math, json, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
src, folder, out = sys.argv[sys.argv.index("--") + 1:][:3]
NOSE = 2.335; random.seed(3)
N = json.load(open(folder + "/nets.json")); DEPTHS = N["depths"]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
scene = bpy.context.scene; body = bpy.data.objects["body"]; me = body.data; me.transform(body.matrix_world); body.matrix_world.identity()
mats = [m.name for m in me.materials]
def hood_edge(x): return .66 - (x - 1.3) * .28

class Net:
    """Carries a point from the sheet at rest to the sheet at one depth, with its height above the sheet."""
    def __init__(s, d): s.faces = [t for f in d["faces"] for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))]; s.rest = [Vector(p) for p in d["rest"]]; s.at = [s.calm(d["faces"], [Vector(p) for p in a]) for a in d["at"]]; s.tree = BVHTree.FromPolygons(s.rest, s.faces)
    def calm(s, faces, pts):
        # The solver leaves small regular waves, as large as its net. Metal has a few large folds instead.
        near = {}
        for f in faces:
            for a, b in zip(f, f[1:] + f[:1]): near.setdefault(a, set()).add(b); near.setdefault(b, set()).add(a)
        go = [p - q for p, q in zip(pts, s.rest)]
        for _ in range(3): go = [g.lerp(sum((go[j] for j in near[i]), Vector()) / len(near[i]), .5) if i in near else g for i, g in enumerate(go)]
        return [q + g for q, g in zip(s.rest, go)]
    def frame(s, pts, f):
        a, b, c = (pts[i] for i in f); u = b - a; v = c - a; n = u.cross(v); n = n / max(1e-9, n.length); return a, u, v, n
    def bind(s, p):
        w = [(o, 1 / (.004 + dd) ** 2) for _, _, o, dd in s.tree.find_nearest_range(p, s.tree.find_nearest(p)[3] + .05)]
        w = sorted(w, key=lambda q: -q[1])[:8]; t = sum(q[1] for q in w); got = []
        for f, k in w:
            a, u, v, n = s.frame(s.rest, s.faces[f]); r = p - a; m = Matrix((u, v, n)).transposed()
            got.append((f, k / t, m.inverted_safe() @ r))
        return got
    def move(s, got, i):
        q = Vector((0, 0, 0))
        for f, k, c in got: a, u, v, n = s.frame(s.at[i], s.faces[f]); q += k * (a + u * c.x + v * c.y + n * c.z)
        return q
nets = {k: Net(v) for k, v in N["nets"].items()}

def field(p, d, fold=.018, gap=.05):
    """The inside of the front. It gets shorter from the nose backwards, and what is squeezed goes sideways in folds."""
    u = max(0, min(1, (p.x - NOSE + 1.1) / 1.1)); q = p.copy(); q.x -= d * u ** 1.5; s = min(1, 1.5 * d * u ** .5 / 1.1)
    q.y += fold * s * math.sin(p.x * 62 + p.z * 5) + math.copysign(.03 * s, p.y) * abs(math.sin(p.x * 9)); q.z += fold * s * math.sin(p.x * 55 + p.y * 7 + 1)
    q.x = min(q.x, NOSE - d - gap); return q
def block(front):
    """Something solid. It stays as it is and is pushed back when the wall comes to it."""
    def f(p, d): return p - Vector((max(0, d - (NOSE - front - .07)), 0, 0))
    return f

# 1. Which faces belong to which part.
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.00004)
def islands():
    seen = set(); bm.faces.ensure_lookup_table()
    for f0 in bm.faces:
        if f0 in seen: continue
        todo = [f0]; seen.add(f0); got = []
        while todo:
            f = todo.pop(); got.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g not in seen and g.material_index == f0.material_index: seen.add(g); todo.append(g)
        yield got
part = bm.faces.layers.int.new("part"); NAMES = ["", "bonnet", "bumper", "wing_l", "wing_r", "lamp_l", "lamp_r", "trim", "inner"]
shell = []; cuts = []
for isl in islands():
    xs = [v.co.x for f in isl for v in f.verts]; ys = [v.co.y for f in isl for v in f.verts]; zs = [v.co.z for f in isl for v in f.verts]; lo, hi, name = min(xs), max(xs), mats[isl[0].material_index]
    mid = (sum(ys) / len(ys), sum(zs) / len(zs))
    if hi < 1.6: continue
    if name.startswith("Paint 1") and len(isl) > 3000: shell = isl; kind = 0
    elif "Glass" in name and lo < 1.2: kind = 0
    elif 1.9 < lo and hi < 2.25 and .55 < mid[1] < .75 and abs(mid[0]) > .35: kind = 5 if mid[0] > 0 else 6
    elif name.startswith("Paint 2") and mid[1] > .68: kind = 1
    elif lo > 1.7 and mid[1] < .55 and hi > 1.95: kind = 7
    elif lo > 1.55 and mid[1] >= .55: kind = 1 if abs(mid[0]) < .4 else 5 if mid[0] > 0 else 6
    elif name == "Mechanical" and lo > 1.2: kind = -1
    else: kind = 8; cuts += isl if lo < 1.18 else []
    for f in isl: f[part] = kind
    if len(isl) > 60: print("PART", NAMES[kind] or "stays", name, len(isl), [round(v, 2) for v in (lo, hi, min(ys), max(ys), min(zs), max(zs))])
def cut(faces, co, no):
    g = set(faces); r = bmesh.ops.bisect_plane(bm, geom=[*g, *{e for f in g for e in f.edges}, *{v for f in g for v in f.verts}], dist=1e-5, plane_co=co, plane_no=no); return [x for x in r["geom"] if isinstance(x, bmesh.types.BMFace)]
if cuts:
    for f in cut(cuts, (1.18, 0, 0), (1, 0, 0)):
        c = f.calc_center_median()
        if c.x < 1.18: f[part] = 0
        elif mats[f.material_index] == "Mechanical" and c.x > 1.75 and c.z > .2: f[part] = -1
for s in (1, -1): shell = cut(shell, (1.3, s * .66, 0), Vector((.28, s, 0)).normalized())
shell = cut(cut(shell, (0, 0, .6), (0, 0, 1)), (1.6, 0, 0), (1, 0, 0))
for f in shell:
    c = f.calc_center_median(); f[part] = 1 if c.z > .6 and abs(c.y) < hood_edge(c.x) else 2 if c.x > 1.6 and c.z < .6 else 3 if c.y > 0 else 4

# 2. Every part becomes its own object, with small enough triangles to fold.
parts = {}
for i, name in enumerate(NAMES):
    b2 = bm.copy(); k = b2.faces.layers.int["part"]
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if f[k] != i], context='FACES')
    if name in ("bonnet", "bumper", "wing_l", "wing_r"):
        for _ in range(4):
            long = [e for e in b2.edges if e.calc_length() > .034]
            if not long: break
            bmesh.ops.subdivide_edges(b2, edges=long, cuts=1); bmesh.ops.triangulate(b2, faces=[f for f in b2.faces if len(f.verts) > 3])
    for e in b2.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(9) < math.radians(38)
    for f in b2.faces: f.smooth = True
    m = me if i == 0 else bpy.data.meshes.new(name)
    if i:
        for q in me.materials: m.materials.append(q)
    else:
        rest = bpy.data.meshes.new("body"); [rest.materials.append(q) for q in me.materials]; body.data = m = rest
    b2.to_mesh(m); b2.free(); o = body if i == 0 else bpy.data.objects.new(name, m)
    if i: scene.collection.objects.link(o); parts[name] = o
    print("PART", name or "body", len(m.polygons), len(m.vertices))

# 3. The structure behind the skin.
def material(name, colour, metal, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*colour, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough; return m
STEEL = material("Bare steel", (.36, .37, .37), .85, .42); ALU = material("Aluminium", (.55, .56, .56), .9, .38); DARK = material("Black plastic", (.018, .019, .02), 0, .55); PRIMER = material("Primer", (.10, .105, .10), .2, .6)
def box(name, lo, hi, mat, step=.05, bevel=.008, bend=0):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
    for v in b.verts: v.co = Vector([(lo[i] + hi[i]) / 2 + v.co[i] * (hi[i] - lo[i]) for i in range(3)])
    if bevel: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bevel, .3 * min(hi[i] - lo[i] for i in range(3))), segments=2, affect='EDGES')
    if step:
        for ax in range(3):
            n = int((hi[ax] - lo[ax]) / step); no = Vector((0, 0, 0)); no[ax] = 1
            for k in range(1, n):
                co = Vector((0, 0, 0)); co[ax] = lo[ax] + (hi[ax] - lo[ax]) * k / n; bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=co, plane_no=no)
    for v in b.verts: v.co.x -= bend * v.co.y ** 2
    for f in b.faces: f.smooth = True
    for e in b.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(9) < .7
    m = bpy.data.meshes.new(name); b.to_mesh(m); b.free(); m.materials.append(mat); o = bpy.data.objects.new(name, m); scene.collection.objects.link(o); return o
for m in bpy.data.materials:
    # Rubber and rough plastic hardly mirror the place around them.
    if m.name.startswith(("Tire", "Paint 2", "Material_2", "Mechanical", "Black")): m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = .14 if m.name.startswith("Tire") else .28
groups = {"frame": [], "engine": []}
F, G = groups["frame"], groups["engine"]
F.append(box("beam", (2.13, -.66, .33), (2.2, .66, .45), ALU, .05, .012, .17))
for s in (1, -1):
    a, b = sorted((s * .39, s * .49)); F.append(box("rail", (1.2, a, .32), (2.1, b, .45), STEEL, .03, .01))
    a, b = sorted((s * .54, s * .6)); F.append(box("upper", (1.2, a, .56), (1.86, b, .62), PRIMER, .035, .008))
    G.append(box("tower", (1.2, min(s * .5, s * .68), .3), (1.42, max(s * .5, s * .68), .68), PRIMER, 0, .04))
F.append(box("support", (1.98, -.6, .52), (2.03, .6, .56), PRIMER, .05, .008, .1)); F.append(box("lower", (1.98, -.5, .17), (2.04, .5, .22), PRIMER, .05, .008, .1))
F.append(box("radiator", (1.95, -.37, .2), (1.985, .37, .53), ALU, .035, 0))
for k in range(16): z = .215 + k * .02; F.append(box("fin", (1.984, -.36, z), (1.99, .36, z + .009), DARK, .06, 0))
G += [box("block", (1.24, -.34, .18), (1.7, .3, .55), PRIMER, 0, .05), box("cover", (1.26, -.25, .55), (1.66, .22, .63), DARK, 0, .03), box("battery", (1.42, .33, .4), (1.68, .5, .6), DARK, 0, .012), box("tank", (1.5, -.5, .44), (1.7, -.37, .6), ALU, 0, .03), box("wall", (1.16, -.7, .15), (1.2, .7, .68), DARK, 0, .01)]
for k in range(5): G.append(box("rib", (1.29, -.2 + k * .09, .628), (1.63, -.17 + k * .09, .645), PRIMER, 0, .006))
for name, items in groups.items():
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in items: o.select_set(True)
    bpy.context.view_layer.objects.active = items[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; parts[name] = o

# 4. One shape for every depth.
def shape(o, make):
    o.shape_key_add(name="Basis"); rest = [v.co.copy() for v in o.data.vertices]
    states = make(rest)
    for i, pts in enumerate(states):
        k = o.shape_key_add(name=f"d{i + 1}")
        for c, p in zip(k.data, pts): p.x = min(p.x, NOSE - DEPTHS[i] - .004); p.z = max(p.z, .035); c.co = p
glass = [tuple(p.vertices) for p in body.data.polygons if "Glass" in mats[p.material_index] and p.center.x > .2 and p.normal.x > 0 and p.normal.z > .3]
glass = BVHTree.FromPolygons([v.co for v in body.data.vertices], glass)
def off_glass(p):
    """The bonnet lies against the windscreen and never goes through it."""
    at, n, _, far = glass.find_nearest(p)
    if far > .3 or (p - at).dot(n) >= .02 or (p - at - n * (p - at).dot(n)).length > .03: return p
    return p + n * (.02 - (p - at).dot(n))
def by_net(net, fix=None, clear=lambda p: p):
    def make(rest):
        got = [net.bind(p) for p in rest]; states = []
        for i, d in enumerate(DEPTHS):
            pts = []
            for p, g in zip(rest, got):
                q = net.move(g, i); w = fix(p) if fix else 1; q = p + (q - p) * w
                if (q - p).length > 1.1: q = field(p, d)
                pts.append(clear(q) if (q - p).length > .02 else q)
            states.append(pts)
        return states
    return make
def by_field(f): return lambda rest: [[f(p, d) for p in rest] for d in DEPTHS]
def rigid(net, loose):
    """A lamp keeps its shape, more or less. It follows the panel around it, turns with it, and comes loose."""
    def make(rest):
        c = sum(rest, Vector()) / len(rest); axes = [c, c + Vector((-.12, 0, 0)), c + Vector((0, .12, 0)), c + Vector((0, 0, .12))]; got = [net.bind(a) for a in axes]; states = []
        for i, d in enumerate(DEPTHS):
            q = [net.move(g, i) for g in got]; X = (q[0] - q[1]).normalized(); Z = X.cross(q[2] - q[0]).normalized(); R = Matrix((X, Z.cross(X), Z)).transposed()
            t = min(1, d / .5); R = Matrix.Rotation(loose * t, 3, 'Y') @ Matrix.Identity(3).lerp(R, .55); pts = [q[0] + R @ (p - c) * (1 - .25 * t) for p in rest]
            over = max(p.x for p in pts) - (NOSE - d - .03); states.append([p - Vector((max(0, over), 0, .02 * t)) for p in pts])
        return states
    return make
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
shape(parts["bonnet"], by_net(nets["bonnet"], lambda p: step(p.x, 1.3, 1.56), off_glass))
shape(parts["bumper"], by_net(nets["bumper"]))
for s in "lr": shape(parts["wing_" + s], by_net(nets["wing_" + s], lambda p: step(p.x, 1.1, 1.24))); shape(parts["lamp_" + s], rigid(nets["wing_" + s], .5 if s == "l" else .28))
shape(parts["trim"], by_net(nets["bumper"])); shape(parts["inner"], by_field(field)); shape(parts["frame"], by_field(lambda p, d: field(p, d, .012, .07))); shape(parts["engine"], by_field(block(1.7)))
for o in parts.values(): o.parent = body
for o in [body, *parts.values()]:
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    while len(o.data.materials) > 1:
        used = {p.material_index for p in o.data.polygons}; gone = [i for i in range(len(o.data.materials)) if i not in used]
        if not gone: break
        o.data.materials.pop(index=gone[-1])
print("CAR triangles", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_animations=False, export_morph=True, export_morph_normal=True)

# 5. A look at it, with all the shapes at one depth.
if "--look" in sys.argv:
    scene.render.engine = 'BLENDER_WORKBENCH'; sh = scene.display.shading; sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = True; sh.show_shadows = True; scene.render.resolution_x, scene.render.resolution_y = 1100, 640
    for m in bpy.data.materials:
        b = m.node_tree.nodes.get("Principled BSDF") if m.node_tree else None
        if b: m.diffuse_color = b.inputs["Base Color"].default_value
        if m.name.startswith("Paint 1"): m.diffuse_color = (.45, .5, .52, 1)
        if m.name == "Glass": m.diffuse_color = (.1, .13, .14, 1)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); scene.collection.objects.link(cam); scene.camera = cam; cam.data.lens = 52
    for i in (0, 1, 3, 4):
        for o in parts.values():
            for k in range(1, 6): o.data.shape_keys.key_blocks[k].value = float(k == i)
        d = DEPTHS[i - 1] if i else 0
        for w in ("wheel_1", "wheel_2"): x = bpy.data.objects[w]; x.location.x = x.get("x0", x.location.x); x["x0"] = x.location.x; x.location.x -= .12 + max(0, d - .42)
        for n, l in (("a", (4.7, -3.1, 1.9)), ("s", (1.5, -5, .9))):
            cam.location = l; cam.rotation_euler = (Vector((1.45, 0, .5)) - Vector(l)).to_track_quat('-Z', 'Y').to_euler(); scene.render.filepath = f"{folder}/car-{n}-{i}.png"; bpy.ops.render.render(write_still=True)
