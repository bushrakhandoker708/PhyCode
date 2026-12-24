"""The lake for the two water labs: bed, rocks, wreck, barrels, cannon, water sampler, air bag and a boat hull.
blender -b --factory-startup -P art/labs/water.py -- <folder with the Poly Haven models> <folder for the results>
Places are written as on the page: x, y up (0 is the surface), z towards the camera."""
import bpy, bmesh, math, os, random, sys
from mathutils import Matrix, Vector, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from light import P, pick, scan
raw, out = sys.argv[sys.argv.index('--') + 1:]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
BED = -11
def height(x, z):
    """Flat under the subject, with sand waves and higher ground further out."""
    far = math.hypot(x, z * 1.1); k = min(1, max(0, (far - 3) / 9))
    h = noise.noise(Vector((x * .11, z * .11, 3))) * 2.1 + noise.noise(Vector((x * .32, z * .32, 9))) * .45
    return BED + k * h + .035 * math.sin(x * 2.4 + 1.6 * noise.noise(Vector((x * .5, z * .5, 1))) * 3 + z * .7) * (.4 + k) + max(0, far - 24) * .12
def material(name, colour, rough, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*colour, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; return m
def solid(name, make, m, smooth=True):
    me = bpy.data.meshes.new(name); b = bmesh.new(); make(b); b.normal_update(); b.to_mesh(me); b.free(); me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = smooth
    return o
def tube(a, b, r, m, sides=14, name="tube"):
    a, b = P(*a), P(*b); d = b - a
    def make(q): bmesh.ops.create_cone(q, cap_ends=True, segments=sides, radius1=r, radius2=r, depth=d.length)
    o = solid(name, make, m); o.matrix_world = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); return o
def hoop(y, R, r, m, name="hoop"):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=56, minor_segments=10, location=P(0, y, 0)); o = bpy.context.object; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def join(items, name):
    for o in items: o.data = o.data.copy()
    pick(*items); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(items) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; return o
def edges(o, w):
    q = o.modifiers.new("b", "BEVEL"); q.width = w; q.segments = 2; q.limit_method = 'ANGLE'; q.angle_limit = .7; pick(o); bpy.ops.object.modifier_apply(modifier="b"); return o
def write(name, items):
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in items: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + ".glb"), use_selection=True, export_yup=True, export_apply=True, export_animations=False)
    print("MADE", name, sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in items))
gltf = lambda n: os.path.join(raw, n, n + ".gltf")
def parts(path):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in old]; keep = []
    for o in new:
        if o.type == 'MESH' and o.data.materials: m = o.matrix_world.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix(); keep.append(o)
    for o in new:
        if o not in keep: bpy.data.objects.remove(o)
    return {o.name: o for o in keep}
def thin(o, most):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > most: q = o.modifiers.new('d', 'DECIMATE'); q.ratio = most / n; pick(o); bpy.ops.object.modifier_apply(modifier='d')
    return o
def middle(o):
    v = [q.co for q in o.data.vertices]; c = [(min(q[i] for q in v) + max(q[i] for q in v)) / 2 for i in range(3)]; o.data.transform(Matrix.Translation((-c[0], -c[1], -c[2]))); return o
still = []
# The bed: a round net, fine in the middle.
sand = material("sand", (.8, .8, .8), 1)
def bed(b):
    uv = b.loops.layers.uv.new("UVMap"); rows = []
    for i in range(66):
        r = .35 * i + .0105 * i * i; rows.append([b.verts.new(P(r * math.cos(a), height(r * math.cos(a), r * math.sin(a)), r * math.sin(a))) for a in (2 * math.pi * k / 168 for k in range(168))] if i else [b.verts.new(P(0, height(0, 0), 0))])
    for i in range(65):
        for k in range(168):
            q = (k + 1) % 168; f = [rows[i][k % len(rows[i])], rows[i + 1][k], rows[i + 1][q], rows[i][q % len(rows[i])]]
            f = [v for j, v in enumerate(f) if v not in f[:j]]; g = b.faces.new(f)
            for l in g.loops: l[uv].uv = (l.vert.co.x, l.vert.co.y)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
ground = solid("bed", bed, sand)
if ground.data.polygons[0].normal.z < 0: ground.data.flip_normals()
still.append(ground)
# Rocks
rocks = [middle(thin(o, 850)) for o in parts(gltf("rock_moss_set_01")).values()]
big = middle(thin(scan(gltf("namaqualand_boulder_02")), 3000))
def lay(o, x, z, size, turn, sink=.15, tilt=0):
    q = o.copy(); bpy.context.collection.objects.link(q); q.matrix_world = Matrix.Translation(P(x, height(x, z) + sink * size, z)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Scale(size, 4); still.append(q)
for x, z, s, t in ((-4.6, -3.4, 2.1, .4), (5.4, -5.2, 2.6, 2.2), (-8.6, -1.5, 2.9, 1.2), (3.3, 1.9, .8, 4), (9.5, -9, 3.6, 5.1)): lay(big, x, z, s, t, .22)
for i in range(64):
    a = random.uniform(0, 6.283); r = 2.7 + 21 * random.random() ** 1.25; x, z = r * math.cos(a), r * math.sin(a); s = random.uniform(.12, .55) * (1 + r * .06) * (2.1 if random.random() < .16 and r > 7 else 1)
    lay(random.choice(rocks), x, z, s, random.uniform(0, 6.28), .12, random.uniform(-.25, .25))
# The wreck lies on its side, half in the sand. Rigging and sails are gone.
ship = parts(gltf("ship_pinnace"))
hull = [thin(ship["ship_pinnace_" + n], k) for n, k in (("hull", 8000), ("deck", 4000), ("aft", 7500), ("details", 7000), ("interior", 1500))]
for n in ("rigging", "sails"): bpy.data.objects.remove(ship["ship_pinnace_" + n])
for o in hull: o.matrix_world = Matrix.Translation(P(-3.5, BED - .4, -15.5)) @ Matrix.Rotation(1.95, 4, 'Z') @ Matrix.Rotation(-.09, 4, 'X') @ Matrix.Rotation(.46, 4, 'Y') @ Matrix.Scale(.66, 4)
still += hull
barrels = parts(gltf("wooden_barrels_01")); one = middle(thin(barrels["wooden_barrels_01_barrel01"], 4200)); broken = middle(thin(barrels["wooden_barrels_01_piece01"], 3000)); staves = middle(barrels["wooden_barrels_01_piece04"])
for o, x, z, s, t, k in ((one, -2.9, -1.9, 1, .5, 1.5), (one, 3.8, -3.1, 1, 2, .35), (broken, 1.9, -2.5, 1, 1, .1), (staves, .9, -1.6, 1, .6, 0), (staves, -1.6, 1.4, 1, 2.1, .05), (one, -6.3, -5.6, 1, 4, 1.4)): lay(o, x, z, s, t, .14, k)
write("lake", still)
# The cannon, with its middle at zero.
gun = parts(gltf("cannon_01")) if os.path.exists(gltf("cannon_01")) else parts(os.path.join(raw, "..", "cannon_01", "cannon_01.gltf"))
gun = join([o for n, o in gun.items() if "ball" not in n], "cannon"); thin(gun, 15000); middle(gun); gun.data.transform(Matrix.Rotation(math.pi / 2, 4, 'Z')); write("cannon", [gun])
# A water sampler as on research ships: a steel cage with grey bottles round a sensor.
steel, grey, dark, yellow = material("steel", (.62, .64, .64), .32, 1), material("pvc", (.34, .37, .38), .5), material("rubber", (.02, .02, .022), .7), material("paint_yellow", (.78, .42, .03), .45)
bits = []
for y in (-.5, .06, .52): bits.append(hoop(y, .44, .016, steel)); bits.append(hoop(y, .2, .012, steel))
for k in range(8):
    a = k * math.pi / 4; c, s = math.cos(a), math.sin(a); bits.append(tube((c * .44, -.5, s * .44), (c * .44, .52, s * .44), .013, steel))
    for y in (-.5, .06, .52): bits.append(tube((c * .2, y, s * .2), (c * .44, y, s * .44), .01, steel))
    if k % 2 == 0: bits.append(tube((c * .44, .52, s * .44), (0, .86, 0), .011, steel))
for k in range(12):
    a = (k + .5) * math.pi / 6; x, z = .325 * math.cos(a), .325 * math.sin(a)
    bits += [edges(tube((x, -.36, z), (x, .38, z), .058, grey, 24), .006), edges(tube((x, -.41, z), (x, -.355, z), .064, dark, 24), .008), edges(tube((x, .375, z), (x, .43, z), .064, dark, 24), .008), tube((x * 1.17, -.2, z * 1.17), (x * 1.17, .22, z * 1.17), .007, steel, 8), hoop(0, .0605, .005, steel)]
    bits[-1].location = P(x, .2, z)
bits += [edges(tube((0, -.48, 0), (0, .3, 0), .085, yellow, 32), .01), edges(tube((0, .3, 0), (0, .46, 0), .07, dark, 32), .01), edges(tube((.1, -.52, .1), (.1, -.2, .1), .035, steel, 20), .005)]
bpy.ops.mesh.primitive_torus_add(major_radius=.05, minor_radius=.012, location=P(0, .9, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(steel); bits.append(bpy.context.object)
for q in range(4): bits.append(edges(tube((.44 * math.cos(q * math.pi / 2 + .39), -.56, .44 * math.sin(q * math.pi / 2 + .39)), (.44 * math.cos(q * math.pi / 2 + .39), -.5, .44 * math.sin(q * math.pi / 2 + .39)), .04, dark, 16), .01))
write("sampler", [join(bits, "sampler")])
# The air bag: twelve cloth panels, each a little round between its seams. It holds one cubic metre.
cloth, web = material("cloth_yellow", (.9, .5, .02), .55), material("web", (.05, .05, .055), .8)
def side(u):
    """From the open mouth (0) to the top (1): radius and height."""
    t = (.14 + .86 * u) * math.pi; r = math.sin(t) ** .9; y = -math.cos(t); return max(r, 0) * (1 - .22 * (1 - u) ** 1.5), y * (1.22 if y < 0 else .92)
def bag(b):
    rows = []; N, K = 40, 144
    for i in range(N + 1):
        r, y = side(i / N); row = []
        for k in range(K):
            a = 2 * math.pi * k / K; puff = 1 + .035 * abs(math.sin(a * 6)) * min(1, r * 1.6) + .006 * math.sin(a * 12 + i * .9) * (1 - i / N); row.append(b.verts.new(P(r * puff * math.cos(a), y, r * puff * math.sin(a))))
        rows.append(row)
    for i in range(N):
        for k in range(K): b.faces.new([rows[i][k], rows[i][(k + 1) % K], rows[i + 1][(k + 1) % K], rows[i + 1][k]])
    bmesh.ops.remove_doubles(b, verts=rows[N], dist=.01)
skin = solid("bag", bag, cloth)
v = 0; me = skin.data; me.calc_loop_triangles()
low = min(q.co.z for q in me.vertices)
for t in me.loop_triangles: a, b_, c = [me.vertices[i].co - Vector((0, 0, low)) for i in t.vertices]; v += a.dot(b_.cross(c)) / 6
k = abs(v) ** (-1 / 3); print("BAG volume", v, "scale", k)
if v < 0: me.flip_normals()
belts = []
for n in range(12):
    a = 2 * math.pi * n / 12
    def belt(b):
        rows = []
        for i in range(34):
            r, y = side(i / 33); r = r * 1.003 + .004; w = .02; d = Vector((math.cos(a), math.sin(a))); e = Vector((-d.y, d.x)) * w; rows.append([b.verts.new(P(r * d.x + s * e.x, y, r * d.y + s * e.y)) for s in (-1, 1)])
        for i in range(33): b.faces.new([rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]])
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
    o = solid("belt", belt, web); f = o.data.polygons[16]
    if f.normal.dot(P(math.cos(a), 0, math.sin(a))) < 0: o.data.flip_normals()
    belts.append(o); r, y = side(0); belts.append(tube((r * math.cos(a), y, r * math.sin(a)), (0, y - .75, 0), .008, web, 6))
r0, y0 = side(0); belts.append(hoop(y0, r0, .02, web)); top = join([skin] + belts, "airbag")
top.data.transform(Matrix.Translation((0, 0, -(y0 - .75)))); top.data.transform(Matrix.Scale(k, 4)); write("airbag", [top])
print("BAG height", max(q.co.z for q in top.data.vertices))
# The hull of the small boat above, seen from under water.
def boat(b):
    rows = []
    for i in range(41):
        u = i / 40; w = 1.15 * (1 - u ** 3.2) ** .8; d = .62 * (1 - u ** 4)
        rows.append([b.verts.new(P(-2.9 + 6 * u, -d * math.cos(t) ** .8 + .35 if math.cos(t) > 0 else .35, w * math.sin(t))) for t in (math.pi * (k / 20 - .5) for k in range(21))])
    for i in range(40):
        for k in range(20): b.faces.new([rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]])
    b.faces.new(rows[0]); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.002); bmesh.ops.recalc_face_normals(b, faces=b.faces)
h = solid("hull", boat, material("hull_white", (.55, .57, .56), .5)); write("hull", [h])
