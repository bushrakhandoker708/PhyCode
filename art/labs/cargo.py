"""The light platform, its marked boxes and the winch. blender -b --factory-startup -P cargo.py -- <models> <out.glb>
The platform moves along +X, its tow eye is the origin and the ground is z = 0. The boxes stand on z = 0 of their own node."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import Matrix
models, out = sys.argv[sys.argv.index("--") + 1:]
reset()
alu, dark, rubber, gold, steel, grey, ink, screen, ply, red = mat("aluminium", "c3c6c6", .9, .42), mat("paint_dark", "24261f", 0, .5), mat("rubber", "141415", 0, .8), mat("paint_gold", "c99a28", 0, .5), mat("steel", "a9adb0", 1, .32), mat("paint_grey", "5d625a", 0, .5), mat("ink", "1a1713", 0, .8), mat("screen", "9fe07a", 0, .4, 1.2), mat("ply", "8f6f49", 0, .7), mat("paint_red", "9a2c1c", 0, .45)
L, W, H = 1.1, .7, .2
d = empty("dolly")
box("deck", (L, W, .012), (-L / 2 - .08, 0, H - .006), ply, d, bevel=.002)
for s in (-1, 1): box("side", (L + .03, .03, .045), (-L / 2 - .08, s * (W / 2 + .005), H - .02), alu, d, bevel=.004)
for x in (0, -L): box("end", (.03, W + .04, .045), (x - .08, 0, H - .02), alu, d, bevel=.004)
for x in (-.35, -.8): box("rib", (.03, W, .03), (x, 0, H - .03), alu, d, bevel=.003)
for s in (-1, 1):
    for x in (0, -L): box("corner", (.07, .07, .05), (x - .08 + (-.012 if x == 0 else .012), s * (W / 2 - .008), H - .02), dark, d, bevel=.012)
    pipe("handle", [(-L - .08, s * .26, H), (-L - .13, s * .26, .6), (-L - .16, s * .26, .95)], .014, alu, d, 5)
pipe("grip", [(-L - .16, -.275, .95), (-L - .16, .275, .95)], .017, rubber, d, 5, smooth=False)
box("eye", (.09, .05, .035), (-.03, 0, H - .03), steel, d); ring("eye ring", .018, .005, (.022, 0, H - .03), steel, 'y', d, 24, 8)
for i, (x, s) in enumerate(((-.2, -1), (-.2, 1), (-L + .04, -1), (-L + .04, 1))):
    y = s * (W / 2 - .07)
    box("plate", (.1, .08, .008), (x, y, H - .046), steel, d, bevel=.001)
    for q in (-1, 1): box("fork", (.04, .004, .1), (x, y + q * .022, H - .095), steel, d, bevel=.001)
    w = empty(f"caster_{i + 1}", (x, y, .062), d)
    lathe("tyre", [(.045, -.016), (.057, -.016), (.062, -.011), (.062, .011), (.057, .016), (.045, .016)], (0, 0, 0), rubber, 'y', w, 36, True); cyl("hub", .046, .024, (0, 0, 0), alu, 'y', w, 28)
    for a in range(0, 360, 72): cyl("hole", .008, .0265, (.028 * math.cos(math.radians(a)), 0, .028 * math.sin(math.radians(a))), dark, 'y', w, 12, bevel=0)
    cyl("bolt", .009, .056, (0, 0, 0), steel, 'y', w, 6, bevel=0)
# The force meter hangs in the cable, 30 cm in front of the eye.
g = empty("meter")
box("case", (.17, .075, .05), (.2, 0, H - .03), gold, g, bevel=.012); box("glass", (.075, .002, .03), (.21, -.0385, H - .028), screen, g, bevel=0); box("top glass", (.075, .045, .002), (.21, 0, H - .004), screen, g, bevel=0)
for x in (.105, .295): cyl("shackle", .009, .05, (x, 0, H - .03), steel, 'x', g, 16)
# The winch, bolted to the floor. The cable leaves it at its origin.
n = empty("winch")
box("base", (.75, .6, .03), (.35, 0, .015), grey, n)
for s in (-1, 1): box("cheek", (.36, .03, .34), (.25, s * .2, .2), dark, n, bevel=.01); cyl("bearing", .05, .03, (.2, s * .225, H + .02), steel, 'y', n)
box("gearbox", (.22, .16, .24), (.28, .31, .17), grey, n, bevel=.02); cyl("motor", .085, .34, (.6, .1, .15), red, 'y', n); 
for i in range(7): ring("fin", .088, .004, (.6, .1 + (i - 3) * .04, .15), red, 'y', n, 28, 6)
cyl("motor cap", .06, .05, (.6, -.09, .15), dark, 'y', n); box("control", (.16, .1, .22), (.62, -.22, .42), gold, n, bevel=.012); box("post", (.04, .04, .32), (.62, -.22, .17), dark, n); cyl("stop", .022, .02, (.62, -.22, .54), red, parent=n)
for x in (.03, .67):
    for s in (-1, 1): cyl("anchor", .014, .05, (x, s * .26, .045), steel, parent=n, seg=6)
r = empty("drum", (.2, 0, H + .02), n); cyl("core", .05, .36, (0, 0, 0), steel, 'y', r)
for s in (-1, 1): cyl("flange", .12, .012, (0, s * .17, 0), gold, 'y', r); 
for s in (-1, 1):
    for a in range(0, 360, 60): cyl("mark", .012, .014, (.08 * math.cos(math.radians(a)), s * .17, .08 * math.sin(math.radians(a))), dark, 'y', r, 14, bevel=0)
for i in range(14): ring("turn", .055, .008, (0, -.12 + i * .0185, 0), dark, 'y', r, 24, 6)
groups = {}
for o in list(bpy.data.objects):
    if o.type == 'MESH': groups.setdefault(o.parent, []).append(o)
def join(items):
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in items: o.select_set(True)
    bpy.context.view_layer.objects.active = items[0]
    if len(items) > 1: bpy.ops.object.join()
    return bpy.context.view_layer.objects.active
for parent, items in groups.items(): join(items).name = parent.name + "_mesh"
# Boxes of a real scan, with their mass written on them.
old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(models, "box.glb")); new = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update()
src = join([o for o in new if o.type == 'MESH']); m = src.matrix_world.copy(); src.parent = None; src.matrix_world = Matrix(); src.data.transform(m)
q = src.modifiers.new('d', 'DECIMATE'); q.ratio = min(1, 1100 / len(src.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
v = [p.co for p in src.data.vertices]; lo = [min(p[i] for p in v) for i in range(3)]; hi = [max(p[i] for p in v) for i in range(3)]; print("CARGO box", [round(hi[i] - lo[i], 3) for i in range(3)])
for name, size, words in (("box_10", (.36, .32, .28), "10 kg"), ("box_5", (.3, .26, .2), "5 kg"), ("box_1", (.17, .15, .12), "1 kg")):
    e = empty(name); b = src.copy(); b.data = src.data.copy(); bpy.context.collection.objects.link(b); b.parent = e
    b.data.transform(Matrix.Diagonal((*[size[i] / (hi[i] - lo[i]) for i in range(3)], 1)) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))); items = [b]
    k = size[2] * .3
    for at, rot in (((0, -size[1] / 2 - .003, size[2] * .5), (math.pi / 2, 0, 0)), ((0, 0, size[2] + .003), (0, 0, 0)), ((-size[0] / 2 - .003, 0, size[2] * .5), (math.pi / 2, 0, -math.pi / 2))): items.append(text("words", words, k, at, ink, rot, e, .0003))
    join(items).name = name + "_mesh"
for o in new:
    if o.name in bpy.data.objects and o.type != 'MESH': bpy.data.objects.remove(o)
if src.name in bpy.data.objects: bpy.data.objects.remove(src)
print("CARGO triangles", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_animations=False)
