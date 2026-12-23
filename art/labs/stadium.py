"""The ball launcher in its bay, and one ten metre bay of the stand. blender -b --factory-startup -P stadium.py -- <out folder> [look.png] [sky.hdr]"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
out, *more = sys.argv[sys.argv.index("--") + 1:]

def launcher():
    """The mouth of the barrel is the origin and never moves: the barrel swings round it on two toothed arcs,
    so every ball starts from the level of the grass whatever the angle is. That is the assumption of the equation."""
    reset()
    steel = mat("steel", "b9bcc0", 1, .32); dark = mat("paint_dark", "23261f", 0, .42, coat=.4); gold = mat("paint_gold", "d9a62e", 0, .38, coat=.5)
    rubber = mat("rubber", "17171a", 0, .85); concrete = mat("concrete", "9c988c", 0, .9); white = mat("mark", "f2efe2", 0, .6); alu = mat("aluminium", "d5d7d8", 1, .45); lamp = mat("lamp", "9fe07a", 0, .4, 3); black = mat("cable", "101012", 0, .6); zinc = mat("zinc", "b4b6b2", .35, .62)
    # Bay: floor and walls below the grass, with a steel edge.
    X0, X1, Y, D = -2.7, .55, 1.25, 1.5
    box("floor", (X1 - X0, 2 * Y, .12), ((X0 + X1) / 2, 0, -D - .06), concrete)
    for s in (-1, 1):
        box("wall", (X1 - X0 + .3, .15, D), ((X0 + X1) / 2, s * (Y + .075), -D / 2 - .004), concrete)
        box("edge", (X1 - X0 + .34, .2, .025), ((X0 + X1) / 2, s * (Y + .1), .006), zinc)
    for x, s in ((X0, -1), (X1, 1)):
        box("wall", (.15, 2 * Y, D), (x + s * .075, 0, -D / 2 - .004), concrete)
        box("edge", (.2, 2 * Y + .4, .025), (x + s * .1, 0, .006), zinc)
    for i in range(6): box("step", (.28, .7, .03), (X0 + .16 + i * .0, -.8, -.22 - i * .23), alu)
    for s in (-.36, .36): pipe("rail", [(X0 + .1, -.8 + s, -D), (X0 + .1, -.8 + s, .95), (X0 - .12, -.8 + s, 1.02), (X0 - .3, -.8 + s, .9), (X0 - .3, -.8 + s, .02)], .02, gold)
    # Guard rail on the far side, open towards the field.
    for x in (-2.6, -1.75, -.9): cyl("post", .024, 1.05, (x, 1.38, .52), gold); cyl("foot", .06, .015, (x, 1.38, .025), steel)
    for z in (.55, 1.03): cyl("bar", .02, 1.9, (-1.75, 1.38, z), gold, 'x')
    # Two toothed arcs, centred on the mouth. 180 degrees is straight behind, 270 straight below.
    R = 1.22
    for s in (-1, 1):
        rim = arc(0, 0, R + .05, 176, 274, 60); inner = arc(0, 0, R - .05, 274, 176, 60)
        teeth = []
        for i in range(98 * 2):
            a = 176 + i * .5; teeth.append((R + (.066 if (i // 2) % 2 else .05), a))
        rim = [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for r, a in teeth]
        extrude("arc", rim + inner, .022, (0, s * .3, 0), steel, (math.pi / 2, 0, 0), bevel=0)
        # Legs that carry the arc.
        for a in (184, 214, 246, 266):
            p = Vector((R * math.cos(math.radians(a)), s * .34, R * math.sin(math.radians(a))))
            h = p.z + D
            if h > .06: box("leg", (.07, .05, h), (p.x, p.y + s * .02, -D + h / 2), dark); box("plate", (.18, .14, .015), (p.x, p.y + s * .03, -D + .008), steel)
        # The bearing at the mouth, held by a beam from the front wall.
        tube("bearing", .185, .135, .05, (0, s * .3, 0), dark, 'y'); box("beam", (.5, .06, .12), (.33, s * .3, -.09), dark); 
        for a in range(0, 360, 45): cyl("bolt", .011, .02, (.16 * math.cos(math.radians(a)), s * .33, .16 * math.sin(math.radians(a))), steel, 'y', seg=6)
        # Degree scale: 0 at the back, 90 at the bottom.
        extrude("scale", arc(0, 0, R - .07, 180, 270, 40) + arc(0, 0, R - .19, 270, 180, 40), .006, (0, s * .318, 0), white, (math.pi / 2, 0, 0), bevel=0)
        for d in range(0, 91, 5):
            a = math.radians(180 + d); L = .055 if d % 15 == 0 else .03; r = R - .075 - L / 2
            box("tick", (L, .002, .005), (r * math.cos(a), s * .3225, r * math.sin(a)), dark, rot=(0, -a, 0), bevel=0)
            if d % 15 == 0:
                r = R - .158; text("deg", str(d), .042, (r * math.cos(a), s * .323, r * math.sin(a)), dark, (math.pi / 2, 0, 0 if s < 0 else math.pi), depth=.0008)
    box("crossbar", (.08, .74, .08), (-R + .02, 0, -.30), dark); 
    # Power cabinet with a small screen.
    box("cabinet", (.5, .32, .95), (-2.25, .98, -D + .5), dark, bevel=.015); box("door", (.42, .01, .8), (-2.25, .815, -D + .52), mat("paint_grey", "5d6156", 0, .45)); box("screen", (.2, .012, .12), (-2.25, .81, -D + .74), mat("screen", "1d2a1c", 0, .2, .4))
    for i in range(3): cyl("lamp", .014, .012, (-2.35 + i * .06, .808, -D + .6), lamp if i == 0 else steel, 'y', seg=16)
    pipe("cable", [(-2.0, .9, -D + .3), (-1.6, .85, -D + .03), (-1.1, .55, -D + .03), (-.9, .3, -D + .3)], .018, black); pipe("cable", [(-2.0, .95, -D + .25), (-1.5, .95, -D + .03), (-.9, .7, -D + .03), (-.7, .3, -D + .25)], .014, black)
    # The part that swings. It is modelled lying along -X, for an angle of zero.
    b = empty("barrel")
    lathe("tube", [(.122, -1.28), (.122, -.02), (.127, -.004), (.139, 0), (.15, -.006), (.15, -.07), (.138, -.085), (.138, -.62), (.146, -.64), (.146, -1.26), (.138, -1.28)], (0, 0, 0), alu, 'x', b, 56, True)
    for x in (-.25, -.45): ring("band", .14, .008, (x, 0, 0), gold, 'x', b)
    cyl("breech", .15, .1, (-1.32, 0, 0), dark, 'x', b)
    ring("breech ring", .15, .014, (-1.28, 0, 0), steel, 'x', b)
    box("carriage", (.26, .56, .1), (-1.22, 0, -.2), dark, b, bevel=.012)
    for s in (-1, 1):
        box("cheek", (.3, .03, .36), (-1.2, s * .24, -.03), dark, b, bevel=.01); cyl("pinion", .05, .04, (-1.31, s * .3, 0), steel, 'y', b, 20)
        # The drive wheels that throw the ball.
        cyl("wheel", .17, .075, (-.86, 0, s * .305), rubber, 'y', b, 48, bevel=.02); cyl("hub", .085, .09, (-.86, 0, s * .305), alu, 'y', b); 
        for a in range(0, 360, 60): cyl("hub bolt", .009, .1, (-.86 + .055 * math.cos(math.radians(a)), 0, s * .305 + .055 * math.sin(math.radians(a))), steel, 'y', b, 6)
        for q in (-1, 1): box("yoke", (.09, .016, .4), (-.86, q * .066, s * .28), gold, b, bevel=.004); 
        cyl("motor", .075, .2, (-.86, .175, s * .305), dark, 'y', b); 
        for k in range(5): ring("fin", .077, .005, (-.86, .11 + k * .032, s * .305), steel, 'y', b, 32, 6)
    pipe("motor cable", [(-.86, .27, .3), (-1.0, .33, .22), (-1.1, .3, .0), (-1.2, .27, -.1)], .012, black, b); pipe("motor cable", [(-.86, .27, -.3), (-1.0, .33, -.28), (-1.12, .3, -.22), (-1.2, .27, -.16)], .012, black, b)
    if more: b.rotation_euler = (0, -math.radians(38), 0); bpy.context.view_layer.update(); 
    if more:
        g = mat("grass_look", "4a6a2a", 0, 1)
        for sx, sy, x, y in ((30, 20, 15.75, 0), (30, 20, -17.9, 0), (3.6, 10, -1.07, 6.4), (3.6, 10, -1.07, -6.4)): box("g", (sx, sy, .02), (x, y, -.02), g, bevel=0)
        look(more[0], (-3.4, -2.9, 1.75), (-.55, .1, -.45), hdr=more[1], lens=30)
    b.rotation_euler = (0, 0, 0)
    if not more: finish(os.path.join(out, "launcher.glb"), 1.2)

def stand():
    """Ten metres of stand: concrete steps, folding seats and a steel roof. The pitch is on the -Y side."""
    reset()
    concrete = mat("concrete", "a9a598", 0, .9); steel = mat("steel_paint", "d8d9d4", .3, .45); seat = mat("seat", "3f5232", 0, .45); seat2 = mat("seat_gold", "c89a32", 0, .45); roof = mat("roof", "c9ccca", .4, .5); dark = mat("paint_dark", "2b2e27", 0, .5); glass = mat("glass", "8fa6ad", 0, .08, alpha=.35)
    rows, rise, run, base = 16, .42, .8, 1.3
    # Steps as one profile, extruded along X.
    prof = [(0, 0), (0, base)]
    for i in range(rows): prof += [(i * run + (0 if i == 0 else 0), base + i * rise), ((i + 1) * run, base + i * rise)]
    prof = [(0, 0), (0, base)] + [q for i in range(rows) for q in (((i + 1) * run, base + i * rise), ((i + 1) * run, base + (i + 1) * rise))][:-1] + [(rows * run, 0)]
    extrude("steps", prof, 10, (0, 0, 0), concrete, (math.pi / 2, 0, math.pi / 2), bevel=0)
    top = base + rows * rise; back = rows * run
    box("back wall", (10, .2, 2.2), (0, back + .1, top + .6), concrete, bevel=0)
    # Seats: a bent shell each, light enough to repeat.
    shell = []
    bm = bmesh.new()
    pr = [(.02, .42), (.36, .40), (.43, .46), (.50, .82)]
    def add(x, y, z):
        w = .23
        a = [[bm.verts.new((x + s * w, y + p, z + q)) for s in (-1, 1)] for p, q in pr]
        b = [[bm.verts.new((x + s * w, y + p + (.0 if k < 2 else .035), z + q - (.035 if k < 2 else 0))) for s in (-1, 1)] for k, (p, q) in enumerate(pr)]
        for k in range(3):
            bm.faces.new((a[k][0], a[k][1], a[k + 1][1], a[k + 1][0])); bm.faces.new((b[k][1], b[k][0], b[k + 1][0], b[k + 1][1]))
            for s in (0, 1): bm.faces.new((a[k][s], b[k][s], b[k + 1][s], a[k + 1][s]))
        bm.faces.new((a[0][0], b[0][0], b[0][1], a[0][1])); bm.faces.new((a[3][1], b[3][1], b[3][0], a[3][0]))
    for i in range(rows):
        for k in range(17):
            if 8 <= k <= 9: continue  # the gangway
            add(-4.7 + k * .5875, i * run + .22, base + i * rise)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    s = _add_mesh(bm, seat)
    s.data.materials.append(seat2)
    for p in s.data.polygons:
        r = int((p.center.z - base) / rise + .0)
        if p.index // 14 % 15 < 15 and int((p.center.y - .1) // run) in (5, 6): p.material_index = 1
    for i in range(rows): box("seat rail", (4.5, .03, .05), (-2.65, i * run + .5, base + i * rise + .3), dark, bevel=0); box("seat rail", (4.0, .03, .05), (3.0, i * run + .5, base + i * rise + .3), dark, bevel=0)
    # Front wall rail, columns and the roof with its trusses.
    box("front", (10, .12, .25), (0, -.02, base + .1), steel, bevel=0)
    for z in (.55, .95): cyl("rail", .025, 10, (0, .0, base + z), steel, 'x', seg=8, bevel=0)
    for x in (-4.9, -2.45, 0, 2.45): cyl("post", .025, .95, (x, 0, base + .5), steel, seg=8, bevel=0)
    H = top + 5.2
    for x in (-5,):
        cyl("column", .2, H + .5, (x, back + .5, H / 2), steel, seg=16, bevel=0)
        for k in range(8):
            y0, y1 = back + .5 - k * 1.7, back + .5 - (k + 1) * 1.7
            z0, z1 = H + .2 + k * .13, H + .2 + (k + 1) * .13
            for a, b2 in (((x, y0, z0), (x, y1, z1)), ((x, y0, z0 - 1.4 + k * .16), (x, y1, z1 - 1.4 + (k + 1) * .16)), ((x, y0, z0), (x, y1, z1 - 1.4 + (k + 1) * .16)), ((x, y1, z1), (x, y1, z1 - 1.4 + (k + 1) * .16))): pipe("truss", [a, b2], .06, steel, res=4)
        pipe("tie", [(x, back + .5, top), (x, back + 2.8, H * .55), (x, back + .5, H)], .09, steel, smooth=False)
    sl = math.atan(.13 / 1.7)
    box("roof", (10, 15.4, .12), (0, back + 1.2 - 7.7, H + .95), roof, rot=(-sl, 0, 0), bevel=0)
    box("roof edge", (10, .1, .7), (0, back + 1.2 - 15.35, H + 1.4), dark, bevel=0)
    for k in range(6): cyl("purlin", .05, 10, (0, back - k * 2.4, H + .33 + k * .18), steel, 'x', seg=6, bevel=0)
    if more: look(more[0].replace(".png", "-stand.png"), (-9, -16, 5), (0, 5, 6), hdr=more[1], lens=28)
    else: finish(os.path.join(out, "stand.glb"), 14)

def _add_mesh(bm, m):
    import kit
    return kit._add("seats", bm, m)

launcher(); stand()
