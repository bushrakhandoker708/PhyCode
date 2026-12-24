"""Builds the car that can crash. blender -b --factory-startup -P crash_car.py -- <car.glb> <folder with nets.json> <out.glb>
The front skin is cut into bonnet, bumper cover and two wings, a simple structure is put behind it, and every front part gets one
shape per depth in nets.json (morph targets d1..d6). The net carries the bumper cover and its trim; bonnet and wings fold along lines that are set here, and lamps ride on the wings. Illustration only."""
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

step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
# Where the metal folds: lines across the bonnet, and lines up the wings. The panels are cut along them, so the folds are straight.
CREASES = [lambda y: 1.73 + .05 * y, lambda y: 1.88 + .06 * y, lambda y: 2.05 - .08 * y]
FOLDS = [lambda z: 1.47 + .12 * (z - .7), lambda z: 1.66 - .1 * (z - .7), lambda z: 1.86 + .2 * (z - .7), lambda z: 2.06 - .15 * (z - .7)]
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
part = bm.faces.layers.int.new("part"); NAMES = ["", "bonnet", "bumper", "wing_l", "wing_r", "lamp_l", "lamp_r", "trim", "inner", "mirror_l", "mirror_r"]
shell = []; cuts = []
for isl in islands():
    xs = [v.co.x for f in isl for v in f.verts]; ys = [v.co.y for f in isl for v in f.verts]; zs = [v.co.z for f in isl for v in f.verts]; lo, hi, name = min(xs), max(xs), mats[isl[0].material_index]
    mid = (sum(ys) / len(ys), sum(zs) / len(zs))
    if .6 < lo and hi < .95 and min(abs(y) for y in ys) > .84 and min(zs) > .65:
        for f in isl: f[part] = 9 if ys[0] > 0 else 10  # the mirrors shake on their own feet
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
    if name in ("bonnet", "wing_l", "wing_r"):
        for c in CREASES if name == "bonnet" else FOLDS:
            a, b = (Vector((c(0), 0, .7)), Vector((c(1), 1, .7))) if name == "bonnet" else (Vector((c(0), 0, 0)), Vector((c(1), 0, 1))); no = (b - a).cross(Vector((0, 0, 1) if name == "bonnet" else (0, 1, 0)))
            bmesh.ops.bisect_plane(b2, geom=b2.verts[:] + b2.edges[:] + b2.faces[:], dist=.002, plane_co=a, plane_no=no.normalized())
        bmesh.ops.triangulate(b2, faces=[f for f in b2.faces if len(f.verts) > 3])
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
    """The bonnet never goes through the windscreen."""
    at, n, _, far = glass.find_nearest(p)
    if far > .3 or (p - at).dot(n) >= .02 or (p - at - n * (p - at).dot(n)).length > .03: return p
    return p + n * (.02 - (p - at).dot(n))
AXLE = 1.375  # the middle of the arch: as much room before the tyre as behind it
def axle(d): return AXLE - max(0, d - .4) * .1
def off_wheel(p, was, d, inwards=False):
    """The front wheel stays round. Panels, trim and pipes that come to it bend around it. The same axle rule is in worlds/brake.ts."""
    if abs(p.y) < .62: return p
    r = Vector((p.x - axle(d), 0, p.z - .384)); far = r.length; q = Vector((was.x - AXLE, 0, was.z - .384)).length
    keep = min(.425, q)  # what was nearer from the start belongs to the wheel's own place
    if far >= keep or far < 1e-6: return p
    if inwards: return Vector((p.x, math.copysign(.6, p.y), p.z))  # liners and pipes go to the inner side of the wheel, out of sight
    p = p + r * (keep / far - 1); wall = NOSE - d - .01
    if p.x > wall:
        p.x = wall; up = math.sqrt(max(0, keep ** 2 - (wall - axle(d)) ** 2)); p.z = .384 + math.copysign(max(up, abs(p.z - .384)), p.z - .384 if p.z < .3 else 1)
    return p
def line(x, xs, ys):
    """Straight pieces between corners: metal creases, it does not flow."""
    if x <= xs[0]: return ys[0]
    for a, b, u, v in zip(xs, xs[1:], ys, ys[1:]):
        if x <= b: return u + (v - u) * (x - a) / (b - a)
    return ys[-1]
def bonnet(p, d):
    """Hinged at the windscreen, held at the front edge. It stands up as a roof with one main crease, and the front half creases again."""
    hinge = max(1.44, 1.64 - .6 * p.y ** 2); front = 2.213
    if p.x <= hinge: return p.copy()
    t = min(1, d / .68); edge = min(front, NOSE - d - .05); gap = max(.15, edge - 1.58); long = .633 * (1 - .1 * t)
    high = math.sqrt(max(0, long ** 2 - gap ** 2)) / 2 * (1 - .22 * (p.y / .62) ** 2) * (1 + .13 * p.y) * (.4 + .6 * min(1, d / .4))
    xs = [hinge, *(max(hinge + .02 * (i + 1), c(p.y)) for i, c in enumerate(CREASES)), front]
    q = p.copy(); q.x = hinge + (p.x - hinge) * (max(edge, hinge + .05) - hinge) / (front - hinge)
    q.x += .05 * t * line(p.x, xs, [0, .1, 1, -.5, 0]); q.z += high * line(p.x, xs, [0, .52, 1, .36, 0])
    q.z += .035 * t * line(abs(p.y), [0, .24, .5, .7], [-1, .5, -.35, 0]) * line(p.x, xs, [0, .6, .2, 1, .6])
    q.x = min(q.x, NOSE - d - .012); return off_glass(q)
def wing(p, d):
    """Shorter from the nose backwards. What is squeezed goes outwards and up in a few sharp folds over the wheel."""
    side = math.copysign(1, p.y); u = max(0, min(1, (p.x - 1.2) / (NOSE - 1.2))); q = p.copy(); q.x -= d * u ** 1.35
    t = min(1, d / .55); xs = [1.2, *(c(p.z) for c in FOLDS), NOSE]; odd = 1 if side > 0 else .8
    q.y += side * .115 * t * odd * line(p.x, xs, [0, .75, -.15, 1, .1, .5]); q.z += .085 * t * odd * line(p.x, xs, [0, .1, .75, .2, .5, 0]) * step(p.z, .55, .75)
    q.x = min(q.x, NOSE - d - .012); return q
def bound(f, wheel=True): return lambda rest: [[off_wheel(f(p, d), p, d, True) if wheel else f(p, d) for p in rest] for d in DEPTHS]
def by_net(net, inwards=False):
    def make(rest):
        got = [net.bind(p) for p in rest]; states = []
        for i, d in enumerate(DEPTHS):
            pts = []
            for p, g in zip(rest, got):
                q = net.move(g, i)
                if (q - p).length > 1.1: q = field(p, d)
                pts.append(off_wheel(q, p, d, inwards))
            states.append(pts)
        return states
    return make
def rigid(f, loose):
    """A lamp keeps its shape, more or less. It follows the panel around it, turns with it, and comes loose."""
    def make(rest):
        c = sum(rest, Vector()) / len(rest); states = []
        for d in DEPTHS:
            t = min(1, d / .5); go = f(c, d); R = Matrix.Rotation(loose * t, 3, 'Y') @ Matrix.Rotation(math.copysign(.35 * t, c.y), 3, 'Z'); pts = [go + R @ (p - c) * (1 - .25 * t) for p in rest]
            over = max(p.x for p in pts) - (NOSE - d - .03); states.append([off_wheel(p - Vector((max(0, over), 0, .02 * t)), Vector((3, 0, 0)), d) for p in pts])
        return states
    return make
shape(parts["bonnet"], bound(bonnet, False)); shape(parts["bumper"], by_net(nets["bumper"]))
for s in "lr": shape(parts["wing_" + s], lambda rest: [[off_wheel(wing(p, d), p, d) for p in rest] for d in DEPTHS]); shape(parts["lamp_" + s], rigid(wing, .5 if s == "l" else .28))
shape(parts["trim"], by_net(nets["bumper"], True)); shape(parts["inner"], bound(field)); shape(parts["frame"], bound(lambda p, d: field(p, d, .012, .07))); shape(parts["engine"], bound(block(1.7)))
# A fold is a sharp edge, so that light breaks on it. Where no fold is made, the panel stays smooth.
for name in ("bonnet", "bumper", "wing_l", "wing_r"):
    m = parts[name].data; b = bmesh.new(); b.from_mesh(m); at = m.shape_keys.key_blocks["d5"].data; b.edges.ensure_lookup_table(); n = 0
    def normal(f): c = [at[v.index].co for v in f.verts]; return (c[1] - c[0]).cross(c[2] - c[0])
    for e in b.edges:
        if len(e.link_faces) != 2: continue
        x, y = (normal(f) for f in e.link_faces)
        if x.length > 1e-9 and y.length > 1e-9 and x.angle(y) > math.radians(24): m.edges[e.index].use_edge_sharp = True; n += 1
    b.free(); print("CREASES", name, n)
for o in parts.values(): o.parent = body
for k in ("mirror_l", "mirror_r"): print("MIRROR", len(parts.pop(k).data.polygons))
for o in [x for x in bpy.data.objects if x.type == "MESH" and not x.name.startswith("wheel")]:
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
    for i in (0, 2, 4, 5, 6):
        for o in parts.values():
            for k in range(1, len(DEPTHS) + 1): o.data.shape_keys.key_blocks[k].value = float(k == i)
        d = DEPTHS[i - 1] if i else 0
        for w in ("wheel_1", "wheel_2"): x = bpy.data.objects[w]; x.location.x = x.get("x0", x.location.x); x["x0"] = x.location.x; x.location.x = axle(d)
        for n, l in (("a", (4.7, -3.1, 1.9)), ("s", (1.5, -5, .9))):
            cam.location = l; cam.rotation_euler = (Vector((1.45, 0, .5)) - Vector(l)).to_track_quat('-Z', 'Y').to_euler(); scene.render.filepath = f"{folder}/car-{n}-{i}.png"; bpy.ops.render.render(write_still=True)
