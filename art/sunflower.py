"""Draws PhyCode's artwork. Every shape is made here by code; no photograph is used.

blender -b --factory-startup -P art/sunflower.py -- <flower|wall|planet|saturn|probe|fallen> <wide|tall> <width> <samples> <out.png>
The paper grain is not rendered: the site lays public/art/grain.webp over everything.
"""
import bpy, json, math, random, sys
from mathutils import Matrix, Vector, noise

KIND, SHAPE, WIDTH, SAMPLES, OUT = sys.argv[sys.argv.index("--") + 1:]
WIDTH, SAMPLES = int(WIDTH), int(SAMPLES)
GOLDEN = math.radians(137.507764)
random.seed(137)
scene = bpy.context.scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(build(t), out.inputs[0])
    return m


def node(t, kind, **inputs):
    n = t.nodes.new(kind)
    for key, value in inputs.items():
        s = n.inputs[int(key[1:])] if key[0] == "i" and key[1:].isdigit() else n.inputs[key.replace("_", " ")]
        if hasattr(value, "is_output"):
            t.links.new(value, s)
        else:
            s.default_value = value
    return n


def ramp(t, fac, *stops):
    n = t.nodes.new("ShaderNodeValToRGB")
    e = n.color_ramp.elements
    while len(e) < len(stops):
        e.new(0.5)
    for el, (p, c) in zip(e, stops):
        el.position, el.color = p, lin(c)
    t.links.new(fac, n.inputs[0])
    return n.outputs[0]


def mix(t, fac, a, b, mode="MIX"):
    n = t.nodes.new("ShaderNodeMixRGB")
    n.blend_type = mode
    for i, v in enumerate((fac, a, b)):
        if hasattr(v, "is_output"):
            t.links.new(v, n.inputs[i])
        else:
            n.inputs[i].default_value = v
    return n.outputs[0]


def coords(t, scale, kind="UV"):
    c = t.nodes.new("ShaderNodeTexCoord")
    m = t.nodes.new("ShaderNodeMapping")
    m.inputs["Scale"].default_value = scale
    t.links.new(c.outputs[kind], m.inputs[0])
    return m.outputs[0], c.outputs[kind]


def mesh(name, verts, faces, mat, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uvs:
        layer = me.uv_layers.new()
        for loop in me.loops:
            layer.data[loop.index].uv = uvs[loop.vertex_index]
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return o


def sheet(name, nt, ns, at, mat):
    """A surface from at(t, s), with t from 0 to 1 and s from -1 to 1."""
    v, uv, f = [], [], []
    for i in range(nt + 1):
        for j in range(ns + 1):
            t, s = i / nt, 2 * j / ns - 1
            v.append(at(t, s))
            uv.append((s * 0.5 + 0.5, t))
    for i in range(nt):
        for j in range(ns):
            a = i * (ns + 1) + j
            f.append((a, a + 1, a + ns + 2, a + ns + 1))
    return mesh(name, v, f, mat, uv)


# ---------- materials ----------
def petal_mat(k):
    def build(t):
        streak, uv = coords(t, (46, 1.1, 1))
        obj = node(t, "ShaderNodeObjectInfo").outputs["Random"]
        shift = node(t, "ShaderNodeVectorMath", i0=streak, i1=(k * 3.1, k * 1.7, 0)).outputs[0]
        fine = node(t, "ShaderNodeTexNoise", Vector=shift, Scale=1.0, Detail=6.0, Roughness=0.58).outputs[0]
        sep = node(t, "ShaderNodeSeparateXYZ", i0=uv)
        base = ramp(t, sep.outputs[1], (0, "#A05C10"), (0.14, "#E0A822"), (0.45, "#F8D63C"), (0.76, "#F0C636"), (0.94, "#CE922C"), (1, "#8A5218"))
        col = mix(t, 0.75, base, ramp(t, fine, (0.34, "#8E5A14"), (0.47, "#E6BC48"), (0.6, "#FFF0B0")), "MULTIPLY")
        col = mix(t, 0.35, col, base)
        patch = node(t, "ShaderNodeTexNoise", Vector=uv, Scale=3.0 + k, Detail=3.0).outputs[0]
        col = mix(t, ramp(t, patch, (0.56, "#000000"), (0.74, "#6A6A6A")), col, lin("#A85E10"))
        bump = node(t, "ShaderNodeBump", Strength=0.9, Distance=0.022, Height=fine).outputs[0]
        p = node(t, "ShaderNodeBsdfPrincipled", Base_Color=col, Roughness=0.62, Normal=bump)
        tr = node(t, "ShaderNodeBsdfTranslucent", Color=mix(t, 1, col, lin("#FFD060"), "MULTIPLY"), Normal=bump)
        return node(t, "ShaderNodeMixShader", i0=0.3, i1=p.outputs[0], i2=tr.outputs[0]).outputs[0]
    return material(f"petal{k}", build)


def plain(name, colour, rough=0.6, dark=None, scale=6, bump=0.25):
    def build(t):
        c, _ = coords(t, (scale,) * 3, "Object")
        n = node(t, "ShaderNodeTexNoise", Vector=c, Scale=1.0, Detail=6.0).outputs[0]
        col = ramp(t, n, (0.3, dark or colour), (0.7, colour))
        b = node(t, "ShaderNodeBump", Strength=bump, Distance=0.03, Height=n).outputs[0]
        return node(t, "ShaderNodeBsdfPrincipled", Base_Color=col, Roughness=rough, Normal=b).outputs[0]
    return material(name, build)


def wall_mat():
    def build(t):
        big, _ = coords(t, (0.36, 0.3, 1), "Object")
        mid, _ = coords(t, (1.6, 0.8, 1), "Object")
        a = node(t, "ShaderNodeTexNoise", Vector=big, Scale=1.0, Detail=4.0, Distortion=0.6).outputs[0]
        b = node(t, "ShaderNodeTexNoise", Vector=mid, Scale=1.0, Detail=8.0, Roughness=0.62).outputs[0]
        col = ramp(t, a, (0.3, "#5C6044"), (0.5, "#6C6E4E"), (0.72, "#7C7856"))
        col = mix(t, 0.35, col, ramp(t, b, (0.3, "#C8C6B4"), (0.7, "#FFFFFF")), "MULTIPLY")
        bump = node(t, "ShaderNodeBump", Strength=0.1, Distance=0.05, Height=b).outputs[0]
        return node(t, "ShaderNodeBsdfPrincipled", Base_Color=col, Roughness=0.95, Normal=bump).outputs[0]
    return material("wall", build)


def planet_mat():
    def build(t):
        c = t.nodes.new("ShaderNodeTexCoord").outputs["Object"]
        warp = node(t, "ShaderNodeTexNoise", Vector=c, Scale=1.5, Detail=7.0, Roughness=0.6)
        bent = node(t, "ShaderNodeVectorMath", i0=c, i1=mix(t, 1, warp.outputs[1], (0.34, 0.2, 0.34, 1), "MULTIPLY")).outputs[0]
        m = node(t, "ShaderNodeMapping", Vector=bent, Scale=(0.5, 0.5, 5.2)).outputs[0]
        n = node(t, "ShaderNodeTexNoise", Vector=m, Scale=1.0, Detail=9.0, Roughness=0.63).outputs[0]
        col = ramp(t, n, (0.28, "#3A2410"), (0.4, "#8A5A22"), (0.5, "#C49A45"), (0.58, "#E6D08A"), (0.66, "#A87C3A"), (0.78, "#6A6446"))
        bump = node(t, "ShaderNodeBump", Strength=0.35, Distance=0.05, Height=n).outputs[0]
        return node(t, "ShaderNodeBsdfPrincipled", Base_Color=col, Roughness=0.85, Normal=bump).outputs[0]
    return material("planet", build)


# Saturn to scale, in units of its equatorial radius (60,268 km): flattened by a tenth, rings from 1.24 to 2.27.
def saturn_mat():
    def build(t):
        c = t.nodes.new("ShaderNodeTexCoord").outputs["Object"]
        swirl = node(t, "ShaderNodeTexNoise", Vector=c, Scale=2.6, Detail=9.0, Roughness=0.66)
        bent = node(t, "ShaderNodeVectorMath", i0=c, i1=mix(t, 1, swirl.outputs[1], (0.1, 0.1, 0.12, 1), "MULTIPLY")).outputs[0]
        wide = node(t, "ShaderNodeTexNoise", Vector=node(t, "ShaderNodeMapping", Vector=bent, Scale=(0.05, 0.05, 4.4)).outputs[0], Scale=1.0, Detail=3.0).outputs[0]
        thin = node(t, "ShaderNodeTexNoise", Vector=node(t, "ShaderNodeMapping", Vector=bent, Scale=(0.35, 0.35, 21)).outputs[0], Scale=1.0, Detail=8.0, Roughness=0.7).outputs[0]
        col = ramp(t, wide, (0.3, "#7A4A16"), (0.4, "#B27A26"), (0.48, "#E0B44C"), (0.55, "#F3DC8E"), (0.62, "#C8923A"), (0.72, "#8C6A34"))
        col = mix(t, 0.62, col, ramp(t, thin, (0.3, "#8A5A22"), (0.48, "#E9CF8C"), (0.62, "#FFF6D4")), "MULTIPLY")
        bump = node(t, "ShaderNodeBump", Strength=0.3, Distance=0.03, Height=thin).outputs[0]
        return node(t, "ShaderNodeBsdfPrincipled", Base_Color=col, Roughness=0.8, Normal=bump).outputs[0]
    return material("saturn", build)


def ring_mat(inner, outer):
    def build(t):
        u = node(t, "ShaderNodeSeparateXYZ", i0=t.nodes.new("ShaderNodeTexCoord").outputs["UV"]).outputs[1]
        line = node(t, "ShaderNodeCombineXYZ", X=node(t, "ShaderNodeMath", i0=u, i1=1.0).outputs[0]).outputs[0]
        fine = node(t, "ShaderNodeTexNoise", Vector=line, Scale=46.0, Detail=9.0, Roughness=0.75).outputs[0]
        at = lambda r: (r - inner) / (outer - inner)
        # C ring, B ring, Cassini division, A ring with the Encke gap.
        body = ramp(t, u, (0, "#1C1C1C"), (at(1.5), "#484848"), (at(1.535), "#E4E4E4"), (at(1.93), "#F2F2F2"), (at(1.955), "#101010"), (at(2.015), "#161616"), (at(2.035), "#C0C0C0"), (at(2.205), "#B4B4B4"), (at(2.212), "#0C0C0C"), (at(2.224), "#A8A8A8"), (1, "#8C8C8C"))
        cover = mix(t, 0.75, body, ramp(t, fine, (0.32, "#4A4A4A"), (0.62, "#FFFFFF")), "MULTIPLY")
        col = mix(t, 0.7, ramp(t, u, (0, "#8A6630"), (0.4, "#E6C478"), (0.7, "#F0DCA6"), (1, "#C6A468")), ramp(t, fine, (0.3, "#8E6A34"), (0.6, "#FFF2CC")), "MULTIPLY")
        lit = node(t, "ShaderNodeBsdfDiffuse", Color=col).outputs[0]
        through = node(t, "ShaderNodeBsdfTranslucent", Color=col).outputs[0]
        ice = node(t, "ShaderNodeMixShader", i0=0.35, i1=lit, i2=through).outputs[0]
        return node(t, "ShaderNodeMixShader", i0=cover, i1=t.nodes.new("ShaderNodeBsdfTransparent").outputs[0], i2=ice).outputs[0]
    return material("ring", build)


OPENING, ROLL = 24, 13  # degrees: how far the rings open to us, and how far they lean. OrbitStage.tsx uses the same two.


def saturn():
    pose = Matrix.Rotation(math.radians(ROLL), 4, "Z") @ Matrix.Rotation(math.radians(OPENING - 90), 4, "X")
    bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=160, radius=1)
    ball = bpy.context.object
    bpy.ops.object.shade_smooth()
    ball.data.materials.append(saturn_mat())
    ball.matrix_world = pose @ Matrix.Diagonal((1, 1, 0.902, 1))
    inner, outer = 1.239, 2.27
    ring = sheet("ring", 60, 360, lambda t, s: Vector(((inner + (outer - inner) * t) * math.cos(math.pi * s), (inner + (outer - inner) * t) * math.sin(math.pi * s), 0)), ring_mat(inner, outer))
    ring.matrix_world = pose


def probe():
    """A small survey satellite: foil body, two solar wings, a dish and a boom."""
    foil = plain("foil", "#E2B032", 0.28, "#9A6414", 9, 0.9)
    foil.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.75
    pale, dark, frame = plain("pale", "#F4EACD", 0.45, "#CCC29F", 3, 0.05), plain("strut", "#6A5A34", 0.5), plain("frame", "#CBA85A", 0.4)

    def cells(t):
        uv = t.nodes.new("ShaderNodeTexCoord").outputs["UV"]
        brick = node(t, "ShaderNodeTexBrick", Vector=uv, Color1=lin("#2E3A24"), Color2=lin("#43492B"), Mortar=lin("#C9A552"), Scale=1.0, Mortar_Size=0.006, Brick_Width=0.125, Row_Height=0.25)
        brick.offset = 0
        return node(t, "ShaderNodeBsdfPrincipled", Base_Color=brick.outputs[0], Roughness=0.25).outputs[0]

    cell, parts = material("cells", cells), []

    def box(size, at, mat, bevel=0.02):
        bpy.ops.mesh.primitive_cube_add(size=1, location=at)
        o = bpy.context.object
        o.scale = size
        bpy.ops.object.transform_apply(location=False, rotation=False)
        o.modifiers.new("b", "BEVEL").width = bevel
        o.data.materials.append(mat)
        parts.append(o)

    def rod(a, b, r, mat):
        a, b = Vector(a), Vector(b)
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(b - a).length, location=(a + b) / 2, rotation=(b - a).to_track_quat("Z", "Y").to_euler())
        bpy.context.object.data.materials.append(mat)
        parts.append(bpy.context.object)

    box((0.42, 0.42, 0.56), (0, 0, 0), foil)
    box((0.3, 0.02, 0.3), (0, -0.22, 0.02), pale, 0.005)
    for side in (-1, 1):
        rod((side * 0.2, 0, 0), (side * 0.42, 0, 0), 0.022, dark)
        for k in range(2):
            x = side * (0.7 + 0.5 * k)
            box((0.48, 0.02, 0.46), (x, 0.012, 0), frame, 0.004)
            parts.append(sheet("wing", 1, 1, lambda t, s: Vector((x + s * 0.228, -0.004, (t - 0.5) * 0.43)), cell))
    parts.append(sheet("dish", 16, 48, lambda t, s: Vector((0.27 * t * math.cos(math.pi * s), 0.27 * t * math.sin(math.pi * s), 0.36 + 0.13 * t * t)), pale))
    rod((0, 0, 0.36), (0, 0, 0.56), 0.012, dark)
    rod((0, 0, -0.28), (0.1, -0.1, -0.86), 0.011, dark)
    box((0.06, 0.06, 0.1), (0.1, -0.1, -0.88), foil, 0.01)
    pose = Matrix.Rotation(math.radians(24), 4, "Z") @ Matrix.Rotation(math.radians(-62), 4, "X") @ Matrix.Rotation(math.radians(30), 4, "Z")
    bpy.context.view_layer.update()
    for o in parts:
        o.matrix_world = pose @ o.matrix_world


# ---------- light: late sun through a window, from the upper right ----------
L = Vector((0.66, 0.6, 0.62)).normalized()
D = Vector((-0.6, 0.66, 0)).normalized()


def light(band, strength=6.6, ambient=0.24):
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle, sun.color = strength, math.radians(7), (1, 0.86, 0.6)
    o = bpy.data.objects.new("sun", sun)
    o.rotation_euler = L.to_track_quat("Z", "Y").to_euler()
    scene.collection.objects.link(o)
    w = bpy.data.worlds.new("w")
    scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.66, 0.42, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = ambient
    if not band:
        return
    black = plain("black", "#151105")
    e = L.cross(D)
    for lo, hi in ((band[1], 40), (-40, band[0])):
        c = L * 8
        q = mesh("shade", [c + D * x + e * y for x, y in ((lo, -40), (hi, -40), (hi, 40), (lo, 40))], [(0, 1, 2, 3)], black)
        q.visible_camera = q.visible_diffuse = q.visible_glossy = False


# ---------- the flower ----------
HEAD = 0.5


def flower(centre, size, fallen=()):
    """The whole flower, or a bare head with loose petals at `fallen`: x, y, direction in degrees, size."""
    # The head faces the viewer, turned a little down and to the right.
    turn = Matrix.Rotation(math.radians(17), 3, "X") @ Matrix.Rotation(math.radians(20), 3, "Y") @ Matrix.Rotation(math.radians(-8), 3, "Z")
    world = lambda p: centre + (turn @ p) * size
    down = turn.inverted() @ Vector((0, -1, 0))
    dome = lambda r: 0.17 * (1 - (r / HEAD) ** 2) - 0.1 * math.exp(-(r / 0.16) ** 2)
    mats = [petal_mat(k) for k in range(5)]

    def petal(i, angle, length, width, lift, weight, depth, at_=None):
        seedv = Vector((i * 7.3, 0, 0))
        steps, o = 46, Vector((math.cos(angle), math.sin(angle), 0))
        tang = (o + Vector((0, 0, lift))).normalized()
        p, frames = o * (HEAD * 0.9) + Vector((0, 0, depth)), []
        side = Vector((-o.y, o.x, 0))
        if at_:
            o = turn.inverted() @ o
            tang, side = o, turn.inverted() @ side
            p = turn.inverted() @ ((Vector((*at_, 1.0)) - centre) / size)
        twist, curl = random.gauss(0, 1.5), random.gauss(0.1, 1.0)
        sway = side * random.gauss(0, 0.5)
        for k in range(steps + 1):
            t = k / steps
            frames.append((p.copy(), tang.copy(), side.copy()))
            p = p + tang * (length / steps)
            pull = down * weight * (0.35 + 1.6 * t) + sway + Vector((0, 0, 1)) * curl * t * t * 2.4
            new = (tang + pull / steps).normalized()
            side = (side - new * side.dot(new)).normalized()
            side = Matrix.Rotation(twist * 2 * t / steps, 3, new) @ side
            tang = new
        cup, phase = random.uniform(-0.25, 0.75), random.uniform(0, 6.28)
        wave, tip = random.uniform(0.3, 1), random.uniform(1.5, 2.4)

        def at(t, s):
            q, tg, sd = frames[round(t * steps)]
            nm = sd.cross(tg)
            w = width * (0.3 + 0.7 * math.sin(math.pi * min(1, t * 0.86 + 0.1)) ** 0.8) * (1 - t ** (tip * 1.5)) ** 0.85
            w *= min(1, 0.22 + 3 * t) if at_ else 1  # a loose petal shows its narrow foot
            ragged = 1 + 0.2 * noise.noise(Vector((t * 5, s > 0, 0)) + seedv)
            x = s * w * ragged
            fold = cup * width * s * s * 1.6
            fold += 0.02 * math.sin(8 * s + phase) * (1 - 0.3 * t) + 0.009 * math.sin(19 * s + phase * 2) + 0.004 * math.sin(41 * s + phase)
            fold += 0.15 * wave * abs(s) ** 2.5 * noise.noise(Vector((t * 4.2, s * 1.5, 3)) + seedv)
            fold += 0.17 * t * noise.noise(Vector((t * 2.4, s * 0.8, 9)) + seedv)
            return world(q + sd * x + nm * fold)

        thick = sheet(f"petal{i}", steps, 40, at, random.choice(mats)).modifiers.new("thick", "SOLIDIFY")
        thick.thickness = 0.006

    # Two rings of petals. The lower ones hang; some of the upper ones fold over the head.
    n = 0
    for x, y, way, length in fallen:
        petal(n, math.radians(way), length, random.uniform(0.14, 0.2), 0, 0, 0, (x, y))
        n += 1
    for ring, (count, far, lift, depth) in enumerate(() if fallen else ((16, 1.04, -0.3, -0.07), (13, 0.95, 0.12, 0.0), (6, 0.8, 0.75, 0.05))):
        for k in range(count):
            a = 2 * math.pi * (k + 0.5 * ring) / count + random.gauss(0, 0.15)
            low = 0.5 - 0.5 * math.sin(a)
            petal(n, a, far * random.uniform(0.72, 1.22), random.uniform(0.13, 0.225), lift + random.gauss(0, 0.24), random.uniform(0.8, 2.5) * (0.7 + 0.8 * (1 - low)), depth)
            n += 1
    green = plain("sepal", "#4C5230", 0.6, "#2A2F18", 14)
    for k in range(17):
        a = 2 * math.pi * k / 17 + random.gauss(0, 0.08)
        o = Vector((math.cos(a), math.sin(a), 0))
        s0 = Vector((-o.y, o.x, 0))
        ln = random.uniform(0.3, 0.52)
        sheet(f"sepal{k}", 12, 6, lambda t, s: world(o * (HEAD * 0.86 + ln * t) + Vector((0, 0, -0.13 - 0.1 * t * t)) + s0 * s * 0.1 * (1 - t) ** 0.7 + down * 0.1 * t * t), green)

    # Seeds at n turns of the golden angle, at a distance that grows with the root of n.
    v, f, uv = [], [], []
    count = 1700
    for i in range(1, count + 1):
        r = HEAD * math.sqrt(i / count)
        a = i * GOLDEN
        c = Vector((r * math.cos(a), r * math.sin(a), dome(r)))
        out = Vector((math.cos(a), math.sin(a), 0))
        ring_ = (r / HEAD)
        up = (Vector((0, 0, 1)) + out * (0.75 * ring_ - 0.25) + Vector([random.gauss(0, 0.12) for _ in range(3)])).normalized()
        x = up.orthogonal().normalized()
        y = up.cross(x)
        rad, tall = 0.0102 * random.uniform(0.85, 1.15), (0.034 + 0.03 * ring_) * random.uniform(0.75, 1.25)
        base = len(v)
        for h, k in ((0, 0.9), (0.45, 1), (0.85, 0.7)):
            for j in range(7):
                q = j * 2 * math.pi / 7
                v.append(world(c + up * tall * h + (x * math.cos(q) + y * math.sin(q)) * rad * k))
                uv.append((ring_, h))
        v.append(world(c + up * tall))
        uv.append((ring_, 1))
        for h in range(2):
            for j in range(7):
                f.append((base + 7 * h + j, base + 7 * h + (j + 1) % 7, base + 7 * h + 7 + (j + 1) % 7, base + 7 * h + 7 + j))
        for j in range(7):
            f.append((base + 14 + j, base + 14 + (j + 1) % 7, base + 21))

    def seed(t):
        uvn = node(t, "ShaderNodeSeparateXYZ", i0=t.nodes.new("ShaderNodeTexCoord").outputs["UV"])
        top = ramp(t, uvn.outputs[0], (0, "#3E2409"), (0.4, "#5F3409"), (0.75, "#8A4E10"), (1, "#C98B1E"))
        col = mix(t, ramp(t, uvn.outputs[1], (0.1, "#FFFFFF"), (0.9, "#1A1A1A")), top, lin("#2A1505"))
        return node(t, "ShaderNodeBsdfPrincipled", Base_Color=col, Roughness=0.5).outputs[0]

    mesh("seeds", v, f, material("seed", seed), uv)
    sheet("disc", 24, 64, lambda t, s: world(Vector((HEAD * 1.03 * t * math.cos(math.pi * s), HEAD * 1.03 * t * math.sin(math.pi * s), dome(HEAD * t) - 0.004 - 0.12 * max(0, t - 0.96) * 25 * 0.4))), plain("disc", "#3A1E08", 0.8, "#1C0E03", 30))
    back = world(Vector((0, 0, -0.16)))
    sheet("cap", 12, 40, lambda t, s: world(Vector((HEAD * t * math.cos(math.pi * s), HEAD * t * math.sin(math.pi * s), -0.12 - 0.22 * (1 - t * t)))), green)

    if fallen:
        return world, dome

    # The stem rises, bends over and meets the back of the head.
    def stem(points, r0, r1, name):
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = "3D", 1, 6, 24
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(len(points) - 1)
        for b, (k, q) in zip(sp.bezier_points, enumerate(points)):
            b.co = q
            b.handle_left_type = b.handle_right_type = "AUTO"
            b.radius = r0 + (r1 - r0) * k / (len(points) - 1)
        cu.materials.append(plain(name, "#5B5A2E", 0.65, "#33351A", 9, 0.4))
        o = bpy.data.objects.new(name, cu)
        scene.collection.objects.link(o)

    at = lambda x, y, z: centre + Vector((x, y, z)) * size
    stem([at(-1.02, -2.6, -0.3), at(-0.86, -1.5, -0.42), at(-0.72, -0.5, -0.5), at(-0.5, 0.06, -0.56), back], 0.085 * size, 0.1 * size, "stem")

    def leaf_mat(t):
        c, uv_ = coords(t, (1, 1, 1))
        x = node(t, "ShaderNodeSeparateXYZ", i0=uv_)
        nz = node(t, "ShaderNodeTexNoise", Vector=uv_, Scale=7.0, Detail=6.0).outputs[0]
        col = ramp(t, nz, (0.3, "#1E2614"), (0.55, "#3D4129"), (0.8, "#59603C"))
        b = node(t, "ShaderNodeBump", Strength=0.4, Distance=0.02, Height=nz).outputs[0]
        return node(t, "ShaderNodeBsdfPrincipled", Base_Color=col, Roughness=0.42, Normal=b).outputs[0]

    lm = material("leaf", leaf_mat)

    def leaf(root, way, across, length, width, bend, name):
        way, across = Vector(way).normalized(), Vector(across).normalized()
        across = (across - way * across.dot(way)).normalized()
        nm = way.cross(across)
        if nm.z < 0:
            nm = -nm

        def at_(t, s):
            w = width * (math.sin(math.pi * t ** 0.62) ** 0.75) * (1 - 0.25 * t) + 0.004
            w *= 1 + 0.05 * abs(math.sin(t * 34))
            back_ = -0.2 * length * (abs(s) ** 1.6) * max(0, 0.34 - t)  # heart-shaped shoulders
            v_ = abs(s)
            vein = 0.016 * abs(math.sin((t * 1.0 - v_ * 0.3) * 24)) ** 0.5 * min(1, v_ * 5)
            z = -bend * t * t * length + 0.13 * width * v_ - 0.2 * width * v_ ** 3 + vein * 1.2
            z += 0.07 * noise.noise(Vector((t * 3, s * 1.6, length)))
            return root + (way * (length * t + back_) + across * s * w + nm * z) * size
        sheet(name, 90, 50, at_, lm)

    leaf(at(-0.86, -0.98, -0.22), (0.5, -1, 0.12), (1, 0.42, 0.16), 1.2, 0.44, 0.1, "leaf1")
    leaf(at(-0.74, -0.42, -0.36), (-0.75, -0.55, 0.1), (0.5, -0.8, 0.5), 0.72, 0.24, 0.25, "leaf2")
    stem([at(-0.9, -1.3, -0.4), at(-0.9, -1.1, -0.3), at(-0.84, -0.96, -0.22)], 0.03 * size, 0.022 * size, "stalk1")
    stem([at(-0.7, -0.5, -0.5), at(-0.73, -0.44, -0.42), at(-0.76, -0.43, -0.36)], 0.026 * size, 0.02 * size, "stalk2")
    return world, dome


# ---------- scene ----------
VIEW = {"wide": (6.4, 3.6), "tall": (3.3, 3.96)}[SHAPE]
cam = bpy.data.cameras.new("c")
cam.type, cam.ortho_scale = "ORTHO", max(VIEW)
co = bpy.data.objects.new("c", cam)
co.location = (0, 0, 12)
scene.collection.objects.link(co)
scene.camera = co

SPACE = KIND in ("planet", "saturn", "probe", "fallen")
if not SPACE:
    sheet("wall", 2, 2, lambda t, s: Vector((s * 9, (t - 0.5) * 18, 0)), wall_mat())
if KIND == "flower":
    centre, size = (Vector((1.42, 0.2, 1.0)), 1.12) if SHAPE == "wide" else (Vector((0.14, 0.12, 1.0)), 1.02)
    s = D.dot(centre)
    light((s - 1.75, s + 1.0))
    world, dome = flower(centre, size)
    # Where the head lies in the picture, so the page can draw exact seeds over it.
    px = lambda p: [round(p.x / VIEW[0] + 0.5, 5), round(0.5 - p.y / VIEW[1], 5)]
    o = world(Vector((0, 0, 0)))
    axis = [[round(c, 5) for c in (world(Vector(v)) - o)] for v in ((HEAD, 0, 0), (0, HEAD, 0), (0, 0, HEAD))]
    print("HEAD", json.dumps({"centre": px(o), "x": [axis[0][0] / VIEW[0], -axis[0][1] / VIEW[0]], "y": [axis[1][0] / VIEW[0], -axis[1][1] / VIEW[0]], "z": [axis[2][0] / VIEW[0], -axis[2][1] / VIEW[0]]}))
elif KIND == "wall":
    light((-2.1, -0.2))
elif KIND == "saturn":
    L = Vector((0.74, 0.5, 0.42)).normalized()
    light(None, 5.6, 0.035)
    saturn()
    scene.render.film_transparent = True
    cam.ortho_scale = 5.0
    VIEW = (5.0, 3.0)
elif KIND == "fallen":
    light(None, 5.4, 0.12)
    flower(Vector((0, 0.5, 1.0)), 1.12, ((-2.1, -0.95, 12, 0.85), (-1.25, -1.2, 150, 0.7), (-0.35, -0.75, 250, 0.6), (0.2, -1.22, 8, 0.95), (1.2, -0.85, -35, 0.6), (2.25, -1.15, 165, 0.8), (1.85, 0.72, 62, 0.5)))
    scene.render.film_transparent = True
    cam.ortho_scale = 5.2
    VIEW = (5.2, 3.2)
elif KIND == "probe":
    L = Vector((0.5, 0.5, 0.7)).normalized()
    light(None, 4.2, 0.35)
    probe()
    scene.render.film_transparent = True
    cam.ortho_scale = 3.0
    VIEW = (1, 1)
else:
    L = Vector((0.8, 0.52, 0.16)).normalized()  # lower sun, so more than half the disc is in shade
    light(None, 5.2, 0.05)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=90, radius=1.2, rotation=(math.radians(72), math.radians(-24), 0))
    ball = bpy.context.object
    bpy.ops.object.shade_smooth()
    ball.data.materials.append(planet_mat())
    scene.render.film_transparent = True
    cam.ortho_scale = 2.6
    VIEW = (1, 1)

r = scene.render
r.engine = "CYCLES"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    scene.cycles.device = "GPU"
except Exception as error:
    print("CPU", error)
scene.cycles.samples, scene.cycles.use_denoising = SAMPLES, True
r.resolution_x, r.resolution_y, r.resolution_percentage = WIDTH, round(WIDTH * VIEW[1] / VIEW[0]), 100
scene.view_settings.view_transform = "Standard"
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA" if SPACE else "RGB"
r.filepath = OUT
bpy.ops.render.render(write_still=True)
