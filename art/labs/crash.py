"""Crash test rig and the hall around it. blender -b --factory-startup -P crash.py -- <out folder> [look.png] [light.hdr]
The cart runs along +X. The face of the absorber is at x = 0 and the top of the rails at z = 0.9."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
out, *more = sys.argv[sys.argv.index("--") + 1:]
TOP = .9

def paints():
    return dict(steel=mat("steel", "b9bcc0", 1, .3), dark=mat("paint_dark", "23261f", 0, .42, coat=.4), gold=mat("paint_gold", "d9a62e", 0, .38, coat=.5), rubber=mat("rubber", "17171a", 0, .85),
                alu=mat("aluminium", "d5d7d8", 1, .42), white=mat("mark", "f2efe2", 0, .6), grey=mat("paint_grey", "6a6e66", 0, .45), foil=mat("foil", "c9ccce", 1, .34), black=mat("cable", "101012", 0, .6), lamp=mat("lamp", "9fe07a", 0, .4, 3), red=mat("paint_red", "a3301f", 0, .4, coat=.4), concrete=mat("concrete", "9c988c", 0, .9))

def rig():
    reset(); p = paints(); steel, dark, gold, alu, white = (p[k] for k in ("steel", "dark", "gold", "alu", "white"))
    # Two metres of track, repeated by the page.
    t = empty("track")
    for s in (-1, 1):
        extrude("rail", [(-.03, 0), (.03, 0), (.03, .012), (.008, .018), (.008, .05), (.022, .056), (.022, .075), (.014, .08), (-.014, .08), (-.022, .075), (-.022, .056), (-.008, .05), (-.008, .018), (-.03, .012)], 2, (-1, s * .16, TOP - .08), steel, (math.pi / 2, 0, math.pi / 2), t, bevel=0)
        for i in range(8): box("clip", (.03, .03, .012), (-1.875 + i * .25, s * .115, TOP - .074), dark, t, bevel=.002); cyl("clip bolt", .007, .012, (-1.875 + i * .25, s * .115, TOP - .064), steel, parent=t, seg=6, bevel=0)
    box("bed", (2, .52, .03), (-1, 0, TOP - .095), p["grey"], t, bevel=.004)
    for s in (-1, 1): box("beam", (2, .05, .16), (-1, s * .235, TOP - .19), dark, t, bevel=.006)
    for x in (-1.5, -.5):
        for s in (-1, 1): box("leg", (.07, .07, TOP - .27), (x, s * .21, (TOP - .27) / 2), dark, t); box("foot", (.15, .13, .015), (x, s * .21, .008), steel, t); cyl("anchor", .012, .03, (x + .05, s * .25, .02), steel, parent=t, seg=6, bevel=0)
        box("tie", (.05, .4, .05), (x, 0, .25), dark, t)
    box("ruler", (2, .035, .004), (-1, -.243, TOP - .078), white, t, bevel=0)
    for i in range(200):
        L = .03 if i % 10 == 0 else .022 if i % 5 == 0 else .013
        box("tick", (.0016 if i % 10 else .003, L, .001), (-i * .01, -.243 + (.0175 - L / 2), TOP - .0755), dark, t, bevel=0)
    # The cart: a light frame of one kilogram. Its nose is the origin.
    c = empty("cart")
    for s in (-1, 1): box("side", (.5, .022, .04), (-.27, s * .106, .075), alu, c, bevel=.004)
    for x in (-.05, -.27, -.49): box("cross", (.03, .2, .03), (x, 0, .075), alu, c, bevel=.004)
    box("deck", (.36, .23, .006), (-.28, 0, .098), dark, c, bevel=.002)
    box("nose", (.03, .29, .1), (-.022, 0, .09), gold, c, bevel=.008); box("pad", (.008, .25, .07), (-.004, 0, .09), dark, c, bevel=.003)
    for s in (-1, 1): cyl("pin", .006, .2, (-.28 + s * .09, 0, .2), steel, parent=c, seg=16); 
    box("logger", (.07, .1, .045), (-.445, 0, .124), p["grey"], c, bevel=.006); cyl("led", .004, .004, (-.42, .03, .148), p["lamp"], parent=c, seg=12, bevel=0); cyl("antenna", .0025, .13, (-.47, -.035, .2), p["black"], parent=c, seg=8, bevel=0)
    pipe("lead", [(-.42, .0, .13), (-.3, .11, .115), (-.1, .1, .11), (-.03, .05, .12)], .003, p["black"], c, 4)
    for i in range(5): box("stripe", (.0012, .022, .085), (.0005 - .022 - .0165, -.11 + i * .055, .09), dark, c, rot=(.5, 0, 0), bevel=0)
    for n, x in (("wheel_front", -.1), ("wheel_back", -.44)):
        w = empty(n, (x, 0, .034), c)
        cyl("axle", .006, .375, (0, 0, 0), steel, 'y', w, 16)
        for s in (-1, 1): box("bearing", (.05, .024, .052), (x, s * .106, .042), dark, c, bevel=.005)
        for s in (-1, 1):
            lathe("rim", [(.012, -.02), (.028, -.024), (.0335, -.021), (.034, .0225), (.042, .0245), (.042, .0285), (.03, .03), (.012, .02)], (0, s * .16, 0), steel, 'y' if s > 0 else (-math.pi / 2, 0, 0), w, 48, True)
            for a in range(0, 360, 60): cyl("hole", .0055, .0465, (.021 * math.cos(math.radians(a)), s * .16, .021 * math.sin(math.radians(a))), dark, 'y', w, 12, bevel=0)
    # Plates of 5 kg and 1 kg in steel, at their true size for 7,850 kg/m3.
    for n, L, W, H, m in (("plate_5", .26, .2, .01225, steel), ("plate_1", .15, .1, .0085, gold)):
        q = empty(n)
        extrude("plate", [(-L/2, -W/2), (L/2, -W/2), (L/2, W/2), (-L/2, W/2)], H, (0, 0, H / 2), m, parent=q, bevel=.0015)
        text("kg", "5 kg" if n == "plate_5" else "1 kg", .035 if n == "plate_5" else .025, (0, -W/2 + .03, H + .0004), dark, parent=q, depth=.0003)
    # The absorber: aluminium honeycomb, open cells facing the cart.
    a = empty("absorber"); bm = bmesh.new(); r, L = .017, 2.2; dy, dz = r * math.sqrt(3), r * 1.5
    for j in range(-5, 6):
        for i in range(-5, 6):
            y, z = i * dy + (dy / 2 if j % 2 else 0), j * dz
            if abs(y) > .16: continue
            pts = [(y + r * math.sin(math.radians(60 * k)), z + r * math.cos(math.radians(60 * k))) for k in range(6)]
            v0 = [bm.verts.new((0, *q)) for q in pts]; v1 = [bm.verts.new((L, *q)) for q in pts]
            for k in range(6): bm.faces.new((v0[k], v0[(k + 1) % 6], v1[(k + 1) % 6], v1[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005)
    kit._add("comb", bm, p["foil"], (0, 0, TOP + .09), parent=a)
    # Crushed foil, one unit long: many small folds. The page stretches it to the length that the energy crushed.
    f = empty("crumple"); bm = bmesh.new(); import random; random.seed(4); N, S = 26, 24
    rings = []
    for i in range(N):
        g = .0 if i % 2 else .022
        rings.append([bm.verts.new((i / (N - 1) + random.uniform(-.012, .012), (.172 - g + random.uniform(-.009, .009)) * max(-1, min(1, 1.35 * math.cos(math.tau * k / S))), (.142 - g + random.uniform(-.009, .009)) * max(-1, min(1, 1.35 * math.sin(math.tau * k / S))))) for k in range(S)])
    for i in range(N - 1):
        for k in range(S): bm.faces.new((rings[i][k], rings[i][(k + 1) % S], rings[i + 1][(k + 1) % S], rings[i + 1][k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    kit._add("folds", bm, p["foil"], (0, 0, TOP + .09), parent=f)
    # What holds it: a bed, side guides and a heavy block bolted to the floor.
    h = empty("holder")
    box("table", (2.4, .5, .05), (1.2, 0, TOP - .09), p["grey"], h); 
    for x in (.35, 1.2, 2.05):
        for s in (-1, 1): box("stand", (.1, .1, TOP - .115), (x, s * .18, (TOP - .115) / 2), dark, h); box("stand foot", (.22, .18, .02), (x, s * .2, .01), steel, h)
    for s in (-1, 1): box("guide", (2.05, .012, .06), (1.17, s * .185, TOP - .035), steel, h, bevel=.002)
    box("block", (.5, 1.0, 1.5), (2.46, 0, .75), p["concrete"], h, bevel=.02); box("face plate", (.04, .7, .6), (2.2 + .015, 0, TOP + .06), steel, h)
    for y in (-.29, .29):
        for z in (-.18, .3): cyl("nut", .022, .03, (2.185, y, TOP + z), steel, 'x', h, 6)
    for i in range(7): box("hazard", (.004, .06, .34), (2.205 , -.45 + i * .15, .25), gold, h, rot=(.6, 0, 0), bevel=0)
    # Timing gate that reads the speed.
    g = empty("gate")
    for s in (-1, 1):
        box("tower", (.06, .05, .42), (0, s * .32, TOP + .06), dark, g); box("eye", (.045, .03, .05), (0, s * .285, TOP + .1), p["grey"], g); cyl("lens", .012, .012, (0, s * .267, TOP + .1), mat("lens", "b01818", 0, .1, 1.5), 'y', g, 20)
        box("arm", (.05, .1, .03), (0, s * .28, TOP - .13), dark, g)
    # A high speed camera on a tripod beside the absorber.
    k = empty("camera_rig", (.15, 1.5, 0))
    for d in range(0, 360, 120): pipe("leg", [(0, 0, 1.05), (.42 * math.cos(math.radians(d)), .42 * math.sin(math.radians(d)), 0)], .014, dark, k, smooth=False)
    cyl("column", .018, .3, (0, 0, 1.1), alu, parent=k); box("body", (.12, .2, .12), (0, 0, 1.31), dark, k, bevel=.01); cyl("barrel", .042, .13, (0, -.16, 1.31), p["grey"], 'y', k); ring("focus", .043, .005, (0, -.19, 1.31), gold, 'y', k); cyl("glass", .036, .004, (0, -.226, 1.31), mat("glass_dark", "10151c", .2, .05), 'y', k)
    if more:
        c.location = (-.12, 0, TOP)
        look(more[0], (-1.5, -1.5, 1.6), (.15, 0, .95), hdr=more[1], lens=32); 
    else: finish(os.path.join(out, "crash.glb"), .5)

def hall():
    """Six metres of a steel hall, 18 m wide. The page repeats it along X."""
    reset(); p = paints(); clad = mat("cladding", "c3c2b4", .2, .55); frame = mat("steel_paint", "56604a", .2, .5); light = mat("tube", "fff3da", 0, .4, 9); roof = mat("roof_in", "a9aaa0", .2, .6); W, H, R = 9, 6.2, 7.6
    def ibeam(n, a, b, w, d, m):
        v = Vector(b) - Vector(a); L = v.length; e = empty(n, [(x + y) / 2 for x, y in zip(a, b)]); e.rotation_euler = v.to_track_quat('X', 'Z').to_euler()
        for q in (box("web", (L, .02, d), (0, 0, 0), m, bevel=0), box("fl", (L, w, .025), (0, 0, d / 2), m, bevel=0), box("fl", (L, w, .025), (0, 0, -d / 2), m, bevel=0)):
            q.matrix_world = e.matrix_basis @ q.matrix_basis
        bpy.data.objects.remove(e)
    for s in (-1, 1):
        ibeam("column", (0, s * W, 0), (0, s * W, H), .2, .4, frame); ibeam("rafter", (0, s * W, H), (0, 0, R), .18, .36, frame); box("base", (.5, .6, .03), (0, s * W, .015), p["steel"], bevel=0)
        for z in (1.6, 3.2, 4.8): box("girt", (6, .06, .16), (3, s * (W + .24), z), frame, bevel=0)
        box("plinth", (6, .16, 1.1), (3, s * (W + .32), .55), p["concrete"], bevel=0)
        # Ribbed cladding.
        n = 40; prof = []
        for i in range(n):
            x = 6 * i / n; w = 6 / n
            prof += [(x, 0), (x + w * .3, 0), (x + w * .4, .04), (x + w * .8, .04), (x + w * .95, 0)]
        prof.append((6, 0)); bm = bmesh.new()
        lo = [bm.verts.new((x, s * (W + .3 + y), 1.1)) for x, y in prof]; hi = [bm.verts.new((x, s * (W + .3 + y), H + .1)) for x, y in prof]
        for i in range(len(lo) - 1): bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]) if s > 0 else (lo[i + 1], lo[i], hi[i], hi[i + 1]))
        kit._add("cladding", bm, clad)
        a = math.atan((R - H) / W); box("roof", (6, W / math.cos(a) + .4, .05), (3, s * W / 2, (H + R) / 2 + .24), roof, rot=(-s * a, 0, 0), bevel=0)
        for k in range(1, 5): y = W * k / 5; box("purlin", (6, .07, .16), (3, s * y, R - (R - H) * k / 5 + .13), frame, bevel=0)
        for y in (2.6, 6.2):
            box("fitting", (1.5, .32, .07), (3, s * y, 5.45), p["alu"], bevel=.01); box("tube", (1.42, .26, .012), (3, s * y, 5.41), light, bevel=0)
            for x in (2.4, 3.6): cyl("wire", .006, 1.6, (x, s * y, 6.25), p["black"], seg=6, bevel=0)
        cyl("duct", .22, 6, (3, s * 7.8, 5.1), p["alu"], 'x', seg=24, bevel=0)
        for x in (1, 3, 5): ring("duct band", .225, .012, (x, s * 7.8, 5.1), p["steel"], 'x', seg=24, sides=6)
    if more: look(more[0].replace(".png", "-hall.png"), (-1, -7, 2.2), (6, 4, 2.6), hdr=more[1], lens=22, samples=24)
    else: finish(os.path.join(out, "hall.glb"), 1.5)
rig(); hall()
