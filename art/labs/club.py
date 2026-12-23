"""The billiard club: a carom table under its lamp, lit with Cycles. blender -b --factory-startup -P club.py -- <scans> <out> <look | set | floor | cloth | env | parts>
The table is original work after the usual match size: 2.84 by 1.42 m of cloth, 0.78 m high. The furniture is CC0 from Poly Haven."""
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from light import *
scans, out, job = sys.argv[sys.argv.index("--") + 1:]
T = lambda n: os.path.join(scans, n); F = lambda n: os.path.join(out, n)
reset(); s = cycles()
R = .03075; TOP = .78; HX, HZ = 1.42, .71
wood, green, brass, ivory, black, wall, dado, shade, bulb, trim = mat("club_walnut", "6b4630", 0, .38), mat("club_cloth", "1f5c40", 0, .95), mat("club_brass", "b08a45", 1, .3), mat("club_ivory", "e6dcc2", 0, .35), mat("club_black", "17150f", 0, .5), mat("club_wall", "4b5a45", 0, .8), mat("club_dado", "5a3a26", 0, .45), mat("club_shade", "1d4a35", 0, .3), mat("club_bulb", "ffe2b0", 0, .4, 30), mat("club_trim", "e0d6bd", 0, .6)
picture(wood, T("black_walnut_veneer_02"), tint=(.42, .3, .22), bump=.5); picture(dado, T("black_walnut_veneer_02"), tint=(.34, .23, .16), bump=.6); picture(wall, T("painted_plaster_wall"), tint=(.2, .27, .2), bump=.8)
def plank(name, size, at, m, k=1.4, rot=(0, 0, 0), bevel=.006, parent=None): plank.n += .37; return grain(box(name, size, at, m, parent, rot, bevel), k, plank.n)
plank.n = 0

if job == "parts":
    # What moves: the cue, with its tip at the origin and pointing along +X.
    c = empty("cue"); maple, tip, blue = mat("maple", "d9b885", 0, .28), mat("tip", "3f6d8f", 0, .9), mat("ferrule", "efe8d6", 0, .3)
    lathe("tip", [(0, 0), (.0045, -.001), (.0058, -.004), (.0058, -.009)], (0, 0, 0), tip, 'x', c, 24); lathe("ferrule", [(.0058, -.009), (.006, -.034)], (0, 0, 0), blue, 'x', c, 24)
    lathe("shaft", [(.006, -.034), (.0066, -.25), (.0095, -.7)], (0, 0, 0), maple, 'x', c, 28); lathe("joint", [(.0098, -.7), (.0102, -.703), (.0102, -.72), (.0099, -.723)], (0, 0, 0), brass, 'x', c, 28)
    lathe("butt", [(.0099, -.723), (.0125, -1.02), (.0145, -1.36), (.0146, -1.4), (.012, -1.41), (0, -1.411)], (0, 0, 0), mat("butt", "2c1812", 0, .22), 'x', c, 28)
    for x in (-.76, -.98, -1.0, -1.3): ring("band", .0104 + (-x - .74) * .0066, .0011, (x, 0, 0), blue, 'x', c, 28, 8)
    for i in range(4):
        a = math.tau * i / 4; extrude("point", [(0, -.007), (0, .007), (.2, 0)], .0012, (-.975, .0118 * math.cos(a), .0118 * math.sin(a)), maple, (a - math.pi / 2, 0, 0), c, 0)
    ms = [o for o in bpy.data.objects if o.type == 'MESH']; pick(*ms); bpy.ops.object.join(); save([bpy.context.view_layer.objects.active, c], F("cue.glb")); sys.exit()

# Lamps. One long lamp makes the pool of light on the cloth, and small warm ones keep the room from black.
def lamp(name, at, size, energy, color=(1, .84, .62), spread=140, rot=(0, 0, 0)):
    a = bpy.data.lights.new(name, 'AREA'); a.shape = 'DISK' if not isinstance(size, tuple) else 'RECTANGLE'
    if isinstance(size, tuple): a.size, a.size_y = size
    else: a.size = size
    a.spread = math.radians(spread); a.energy = energy; a.color = color; o = bpy.data.objects.new(name, a); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot
def bulbs(at, energy):
    a = bpy.data.lights.new("bulb", 'POINT'); a.energy = energy; a.color = (1, .72, .42); a.shadow_soft_size = .05; o = bpy.data.objects.new("bulb", a); bpy.context.collection.objects.link(o); o.location = at

still = set(bpy.data.objects)
# The table: bed, cushions with their slope, rails with sights, apron, turned legs.
for sz in (-1, 1): plank("rail", (2 * HX + .42, .135, .045), P(0, TOP + .02, sz * (HZ + .05 + .0675)), wood, bevel=.012, k=1.1)
for sx in (-1, 1): plank("rail end", (.135, 2 * HZ + .1, .045), P(sx * (HX + .05 + .0675), TOP + .02, 0), wood, bevel=.012, k=1.1)
nose = [(0, 0), (.003, -.01), (.014, -.039), (.056, -.039), (.056, 0), (.05, .0045)]
def cushion(long, at, rot): extrude("cushion", [(x, y) for x, y in nose], long, at, green, rot, None, .0015)
for sz in (-1, 1): cushion(2 * HX + .1, P(0, TOP + .039, sz * HZ), (math.pi / 2, 0, math.pi / 2) if sz < 0 else (math.pi / 2, 0, -math.pi / 2))
for sx in (-1, 1): cushion(2 * HZ + .1, P(sx * HX, TOP + .039, 0), (math.pi / 2, 0, 0) if sx > 0 else (math.pi / 2, 0, math.pi))
for i in range(1, 8):
    for sz in (-1, 1): cyl("sight", .0055, .002, P(-HX + i * 2 * HX / 8, TOP + .0428, sz * (HZ + .118)), ivory, seg=20, bevel=0)
for i in range(1, 4):
    for sx in (-1, 1): cyl("sight", .0055, .002, P(sx * (HX + .118), TOP + .0428, -HZ + i * 2 * HZ / 4), ivory, seg=20, bevel=0)
for sz in (-1, 1): plank("apron", (2 * HX + .32, .035, .17), P(0, TOP - .09, sz * (HZ + .13)), wood); plank("bead", (2 * HX + .36, .05, .022), P(0, TOP - .182, sz * (HZ + .13)), wood, bevel=.009)
for sx in (-1, 1): plank("apron", (.035, 2 * HZ + .26, .17), P(sx * (HX + .13), TOP - .09, 0), wood); plank("bead", (.05, 2 * HZ + .3, .022), P(sx * (HX + .13), TOP - .182, 0), wood, bevel=.009)
box("slate", (2 * HX + .2, 2 * HZ + .2, .04), P(0, TOP - .035, 0), black)
for sx in (-1, 0, 1):
    for sz in (-1, 1):
        x, z = sx * (HX - .06), sz * (HZ - .02); plank("block", (.17, .17, .16), P(x, TOP - .2, z), wood, bevel=.012)
        o = lathe("leg", [(.075, .5), (.08, .485), (.06, .47), (.052, .45), (.075, .42), (.082, .36), (.07, .27), (.05, .17), (.046, .13), (.064, .115), (.066, .1), (.05, .085), (.056, .05), (.06, .02), (.05, 0), (0, 0)], P(x, .0, z), wood, seg=40); grain(o, 1.3, x + z)
        cyl("foot", .062, .02, P(x, .01, z), brass)
bpy.ops.mesh.primitive_plane_add(size=1, location=P(0, TOP, 0)); cloth = bpy.context.object; cloth.scale = (2 * HX + .12, 2 * HZ + .12, 1); bpy.ops.object.transform_apply(scale=True); cloth.data.materials.append(green)
# The lamp over the table: a brass bar with three green glass shades.
bar = 1.78
cyl("bar", .013, 1.9, P(0, bar + .22, 0), brass, 'x')
for x in (-.75, .75): cyl("rod", .008, 3.1 - bar - .22, P(x, (3.1 + bar + .22) / 2, 0), brass); cyl("rose", .05, .03, P(x, 3.085, 0), brass)
for x in (-.78, 0, .78):
    lathe("shade", [(.03, .2), (.045, .185), (.1, .15), (.17, .075), (.2, .0), (.196, .0), (.165, .07), (.095, .143), (.03, .18)], P(x, bar, 0), shade, seg=56); lathe("lip", [(.2, .0), (.203, -.006), (.196, -.006), (.196, .0)], P(x, bar, 0), brass, seg=56, close=True)
    lathe("lining", [(.194, .002), (.163, .068), (.094, .14), (.02, .172)], P(x, bar - .002, 0), trim, seg=48); cyl("cap", .034, .05, P(x, bar + .215, 0), brass); lathe("bulb", [(0, .02), (.022, .03), (.034, .055), (.03, .09), (.014, .125)], P(x, bar, 0), bulb, seg=24)
    lamp("over", P(x, bar + .012, 0), .3, 12, (1, .87, .7), 150)
# The room: 9.2 by 7 m, panelled to the height of a chair back.
X, ZB, ZF, H = 4.6, -3.3, 3.7, 3.1
def side(name, long, at, turn, m, h, k): o = box(name, (long, .1, h), at, m, rot=(0, 0, turn), bevel=0); return grain(o, k)
walls = [(2 * X, P(0, 0, ZB - .05), 0), (2 * X, P(0, 0, ZF + .05), math.pi), (ZF - ZB, P(X + .05, 0, (ZB + ZF) / 2), -math.pi / 2), (ZF - ZB, P(-X - .05, 0, (ZB + ZF) / 2), math.pi / 2)]
for long, at, turn in walls:
    side("wall", long + .2, at + Vector((0, 0, H / 2)), turn, wall, H, .4); e = empty("panels", at); e.rotation_euler.z = turn
    plank("skirting", (long, .035, .14), (0, -.065, .07), dado, parent=e); plank("top", (long, .06, .035), (0, -.075, 1.1), dado, parent=e, bevel=.01); plank("field", (long, .012, .95), (0, -.055, .6), dado, parent=e, bevel=0, k=.9); plank("cornice", (long, .1, .1), (0, -.09, H - .05), trim, parent=e, bevel=.03)
    n = round(long / .62); w = long / n
    for i in range(n + 1): plank("stile", (.09, .028, .93), (-long / 2 + i * w, -.066, .6), dado, parent=e)
    for z in (.18, 1.04): plank("cross", (long, .027, .09), (0, -.066, z), dado, parent=e)
    for i in range(n): plank("panel", (w - .17, .02, .68), (-long / 2 + (i + .5) * w, -.062, .61), dado, parent=e, bevel=.012, k=1.2)
bpy.ops.mesh.primitive_plane_add(size=1, location=P(0, H, (ZB + ZF) / 2), rotation=(math.pi, 0, 0)); ceiling = bpy.context.object; ceiling.scale = (2 * X, ZF - ZB, 1); ceiling.data.materials.append(trim)
bpy.ops.mesh.primitive_plane_add(size=1, location=P(0, 0, (ZB + ZF) / 2)); floor = bpy.context.object; floor.scale = (2 * X, ZF - ZB, 1); bpy.ops.object.transform_apply(scale=True); parquet = mat("parquet", "8a6238", 0, .5); floor.data.materials.append(parquet)
picture(parquet, T("herringbone_parquet"), tint=(.6, .5, .42)); grain(floor, .55)
# Furniture and pictures.
g = lambda n: T(f"{n}/{n}.gltf")
chair, clock, land, town, books, plant, stool, side_t = [scan(g(n), m) for n, m in (("ArmChair_01", 5000), ("vintage_grandfather_clock_01", 7000), ("fancy_picture_frame_01", 3000), ("fancy_picture_frame_02", 3500), ("wooden_bookshelf_worn", 6000), ("potted_plant_04", 5500), ("bar_chair_round_01", 4000), ("side_table_01", 2500))]
for x, z, a in ((-2.9, -2.45, .35), (-1.35, -2.5, -.25), (3.75, -1.3, -1.5), (3.75, 1.5, -1.75), (-3.8, 1.6, 1.6)): put(chair, x, z, a)
put(side_t, -2.12, -2.7); put(side_t, 3.95, .1, 1.57); put(clock, -.05, -3.02); put(books, 1.75, -3.02); put(books, -4.32, -.6, math.pi / 2); put(plant, -2.2, -2.72, 1, .55); put(plant, 3.95, .1, 2.2, .55)
for x, z, a in ((2.75, -2.6, .2), (3.3, -2.85, -.4), (-4.1, .7, 1.5)): put(stool, x, z, a)
# Books on the shelves: the levels are found in the scan itself.
levels = {}
for q in books.data.polygons:
    if q.normal.z > .9 and abs(q.center.x) < .5 and abs(q.center.y) < .2: levels[round(q.center.z, 2)] = levels.get(round(q.center.z, 2), 0) + q.area
levels = sorted(z for z, a in levels.items() if a > .08 and z < 1.95); levels = [z for i, z in enumerate(levels) if i == len(levels) - 1 or levels[i + 1] - z > .1]; print("SHELVES", levels)
g3 = np.random.default_rng(8); covers = [mat(f"club_book{i}", c, 0, .55) for i, c in enumerate(("5b2a1e", "2f3b2c", "7a5a2c", "23303d", "6d1f22", "40301f", "8c7a55"))]
def fill(x, z, a):
    e = empty("books", P(x, 0, z)); e.rotation_euler.z = a
    for level in levels:
        u = -.58
        while u < .56:
            if g3.random() < .07: u += g3.uniform(.05, .2); continue
            c = covers[g3.integers(7)]; tall, deep = g3.uniform(.19, .27), g3.uniform(.14, .19)
            for _ in range(int(g3.integers(1, 7))):
                w = g3.uniform(.022, .05)
                if u + w > .6: break
                box("book", (w - .002, deep, tall), (u + w / 2, -.02, level + tall / 2), c, e, bevel=.004, segs=1); u += w
            if u > .5: break
fill(1.75, -3.02, 0); fill(-4.32, -.6, math.pi / 2)
def hang(o, x, y, z, turn=0): put(o, x, z, turn, y)
for o in (land, town): o.data.transform(Matrix.Scale(1.5, 4))
hang(land, -2.15, 1.32, ZB + .05); hang(town, .75, 1.2, ZB + .09); hang(town, X - .09, 1.2, -.95, -math.pi / 2); hang(land, X - .05, 1.32, 1.2, -math.pi / 2); hang(town, -X + .09, 1.2, .9, math.pi / 2)
# A cue rack on the back wall.
e = empty("rack", P(3.0, 0, ZB)); plank("rack board", (.72, .03, .12), (0, -.03, 1.62), dado, parent=e); plank("rack foot", (.72, .09, .05), (0, -.06, 1.18), dado, parent=e); plank("rack clip", (.72, .05, .03), (0, -.055, 1.98), dado, parent=e)
for i in range(6):
    x = -.28 + i * .112; cyl("cue butt", .0145, .7, (x, -.075, 1.2 + .35), mat("club_butt", "2c1812", 0, .25), parent=e, seg=14, r2=.0105, bevel=0); cyl("cue shaft", .0105, .62, (x, -.075, 1.9 + .31), mat("club_maple", "cfa877", 0, .3), parent=e, seg=14, r2=.006, bevel=0)
# Wall lamps with cloth shades.
for x, z, a in ((-3.55, ZB, 0), (-.75, ZB, 0), (2.35, ZB, 0), (X, 2.25, -math.pi / 2), (X, .15, -math.pi / 2), (-X, 2.3, math.pi / 2), (-X, -1.7, math.pi / 2)):
    e = empty("sconce", P(x, 1.95, z)); e.rotation_euler.z = a; cyl("plate", .05, .015, (0, -.012, -.05), brass, 'y', e); pipe("arm", [(0, -.02, -.05), (0, -.12, -.07), (0, -.13, .0)], .006, brass, e); lathe("cloth shade", [(.095, -.01), (.06, .14)], (0, -.13, .02), mat("club_lampshade", "f2c98a", 0, .8, 3.2), 'z', e, 32)
    bpy.context.view_layer.update(); bulbs(e.matrix_world @ Vector((0, -.13, .2)), 17); bulbs(e.matrix_world @ Vector((0, -.15, -.06)), 11)
for q in (chair, clock, land, town, books, plant, stool, side_t): bpy.data.objects.remove(q)
props = [o for o in bpy.data.objects if o not in still and o.type == 'MESH' and o not in (floor, cloth)]
print("CLUB triangles", sum(sum(len(q.vertices) - 2 for q in o.data.polygons) for o in props))
if job == "look":
    for x, m in ((-.55, mat("w", "efe6d0", 0, .06)), (0, mat("r", "a3231a", 0, .06))): lathe("ball", [(R * math.sin(math.pi * i / 24), -R * math.cos(math.pi * i / 24)) for i in range(25)], P(x, TOP + R, 0), m, seg=40)
    look(F("club-look0.png"), P(-1.75, 1.22, .42), P(0, .82, -.05), 30, exposure=.6); look(F("club-look1.png"), P(1.6, 1.6, 2.6), P(-.4, .8, -.8), 24, exposure=.6); look(F("club-look2.png"), P(.1, .95, .75), P(-.1, .8, 0), 32, exposure=.6)
if job == "set": o = one(props, "club"); second_map(o); bake(o, (2048, 2048), F("club-light.png"), 2.0); save([o], F("club.glb"))
if job in ("floor", "cloth"):
    o = floor if job == "floor" else cloth; me = o.data; uv = me.uv_layers.get("Light") or me.uv_layers.new(name="Light"); me.uv_layers.active_index = len(me.uv_layers) - 1; v = [q.co for q in me.vertices]; lo = [min(q[i] for q in v) for i in (0, 1)]; hi = [max(q[i] for q in v) for i in (0, 1)]
    for l in me.loops: c = me.vertices[l.vertex_index].co; uv.data[l.index].uv = ((c.x - lo[0]) / (hi[0] - lo[0]), (c.y - lo[1]) / (hi[1] - lo[1]))
    s.cycles.samples = 256; bake(o, (1024, 768) if job == "floor" else (1024, 512), F(f"club-{job}.png"), 2.0 if job == "floor" else 6.0)
if job == "env":
    c = bpy.data.cameras.new("env"); c.type = 'PANO'
    if hasattr(c, "panorama_type"): c.panorama_type = 'EQUIRECTANGULAR'
    else: c.cycles.panorama_type = 'EQUIRECTANGULAR'
    o = bpy.data.objects.new("env", c); bpy.context.collection.objects.link(o); o.location = P(0, TOP + .06, 0); o.rotation_euler = Vector((1, 0, 0)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o; s.render.resolution_x, s.render.resolution_y = 512, 256; s.cycles.samples = 256; s.render.image_settings.file_format = 'HDR'; s.render.filepath = F("club.hdr"); bpy.ops.render.render(write_still=True)
