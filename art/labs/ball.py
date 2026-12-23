"""A football of 22 cm: twelve black and twenty white leather panels with sunk seams. blender -b --factory-startup -P ball.py -- <out folder>"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
out = sys.argv[sys.argv.index("--") + 1]
reset(); white = mat("leather", "eceae2", 0, .42, coat=.25); black = mat("leather_dark", "1b1c1e", 0, .4, coat=.25)
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
bmesh.ops.bevel(bm, geom=list(bm.verts), offset=1 / 3, offset_type='PERCENT', offset_pct=100 / 3, affect='VERTICES', segments=1) if False else None
# Cut the corners of an icosahedron by hand: every edge gives two points at its thirds.
P = {}; faces = []
src = [[v.co.copy() for v in f.verts] for f in bm.faces]; corner = {}
key = lambda v: tuple(round(x, 4) for x in v)
for tri in src:
    loop = []
    for i in range(3):
        a, b = tri[i], tri[(i + 1) % 3]; p, q = a.lerp(b, 1 / 3), a.lerp(b, 2 / 3); loop += [p, q]; corner.setdefault(key(a), []).append(p); corner.setdefault(key(b), []).append(q)
    faces.append((loop, 0))
for a, pts in corner.items():
    n = Vector(a).normalized(); u = {key(p): p for p in pts}; pts = list(u.values()); x = (pts[0] - n * pts[0].dot(n)).normalized(); y = n.cross(x)
    faces.append((sorted(pts, key=lambda p: math.atan2(p.dot(y), p.dot(x))), 1))
bm.free(); bm = bmesh.new(); R = .11
for pts, dark in faces:
    c = sum(pts, Vector()) / len(pts); n = len(pts); rings = 7; prev = None; centre = bm.verts.new(c.normalized() * R)
    for r in range(1, rings + 1):
        t = r / rings; ring = []
        for i in range(n):
            for k in range(6):
                e = pts[i].lerp(pts[(i + 1) % n], k / 6); q = c.lerp(e, t).normalized(); edge = max(0, (t - .8) / .2); ring.append(bm.verts.new(q * (R - .0022 * edge ** 3)))
        for i in range(len(ring)):
            j = (i + 1) % len(ring); f = bm.faces.new((centre, ring[i], ring[j])) if prev is None else bm.faces.new((prev[i], ring[i], ring[j], prev[j])); f.material_index = dark
        prev = ring
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
o = kit._add("ball", bm, white); o.data.materials.append(black)
finish(os.path.join(out, "ball.glb"))
