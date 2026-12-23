"""Small modelling kit for the 3D laboratory. Z is up, one unit is one metre. Every model is original work."""
import bpy, bmesh, math
from mathutils import Vector, Matrix

MATS = {}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()

def mat(name, color, metal=0.0, rough=0.5, emit=0.0, alpha=1.0, coat=0.0):
    """Colours are sRGB hex. The names are the contract with the web page, which adds the surface textures."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    c = [int(color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
    b.inputs["Base Color"].default_value = (*lin, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    b.inputs["Alpha"].default_value = alpha
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .08
    if emit: b.inputs["Emission Color"].default_value = (*lin, 1); b.inputs["Emission Strength"].default_value = emit
    if alpha < 1: m.surface_render_method = 'BLENDED'
    MATS[name] = m
    return m

def empty(name, at=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o)
    o.location = at
    if parent: o.parent = parent
    return o

def _add(name, bm, m, at=(0, 0, 0), rot=(0, 0, 0), parent=None, bevel=0.0, smooth=False, segs=2):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = at; o.rotation_euler = rot
    if m: me.materials.append(m)
    if parent: o.parent = parent
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = segs; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); b.harden_normals = False
    for p in me.polygons: p.use_smooth = True
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True)
    if bevel: bpy.ops.object.modifier_apply(modifier="b")
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    return o

def box(name, size, at, m, parent=None, rot=(0, 0, 0), bevel=0.006, segs=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((*size, 1)))
    return _add(name, bm, m, at, rot, parent, min(bevel, min(size) * .3), segs=segs)

def turn(axis):
    return {'z': (0, 0, 0), 'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0)}[axis] if isinstance(axis, str) else axis

def cyl(name, r, h, at, m, axis='z', parent=None, seg=32, r2=None, bevel=0.003):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return _add(name, bm, m, at, turn(axis), parent, bevel)

def lathe(name, profile, at, m, axis='z', parent=None, seg=48, close=False):
    """Turns a list of (radius, height) round the axis."""
    bm = bmesh.new(); vs = [bm.verts.new((r, 0, z)) for r, z in profile]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)] + ([bm.edges.new((vs[-1], vs[0]))] if close else [])
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=seg, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _add(name, bm, m, at, turn(axis), parent)

def tube(name, r_out, r_in, h, at, m, axis='z', parent=None, seg=40):
    c = min(.004, (r_out - r_in) * .3)
    return lathe(name, [(r_in, -h/2 + c), (r_in + c, -h/2), (r_out - c, -h/2), (r_out, -h/2 + c), (r_out, h/2 - c), (r_out - c, h/2), (r_in + c, h/2), (r_in, h/2 - c)], at, m, axis, parent, seg, True)

def ring(name, R, r, at, m, axis='z', parent=None, seg=48, sides=12):
    return lathe(name, [(R + r * math.cos(math.tau * i / sides), r * math.sin(math.tau * i / sides)) for i in range(sides)], at, m, axis, parent, seg, True)

def pipe(name, points, r, m, parent=None, res=6, smooth=True):
    """A cable or a bent bar through the points."""
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = max(1, res // 2); c.use_fill_caps = True; c.resolution_u = 8
    s = c.splines.new('NURBS' if smooth and len(points) > 2 else 'POLY'); s.points.add(len(points) - 1)
    for p, q in zip(s.points, points): p.co = (*q, 1)
    if smooth and len(points) > 2: s.use_endpoint_u = True; s.order_u = 3
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); c.materials.append(m)
    if parent: o.parent = parent
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50))
    return bpy.context.view_layer.objects.active

def extrude(name, outline, depth, at, m, rot=(0, 0, 0), parent=None, bevel=0.003, holes=()):
    """A flat plate: the outline lies in XY and grows along Z, centred."""
    bm = bmesh.new()
    loops = []
    for pts in [outline, *holes]:
        vs = [bm.verts.new((x, y, -depth / 2)) for x, y in pts]
        loops += [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    if holes: bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=True, edges=loops)
    else: bm.faces.new([e.verts[0] for e in loops]) if False else bm.faces.new(list(bm.verts))
    r = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, depth))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _add(name, bm, m, at, rot, parent, bevel)

def arc(cx, cy, r, a0, a1, n):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def text(name, body, size, at, m, rot=(0, 0, 0), parent=None, depth=.001, align='CENTER'):
    c = bpy.data.curves.new(name, 'FONT'); c.body = body; c.size = size; c.extrude = depth; c.align_x = align; c.align_y = 'CENTER'; c.resolution_u = 3
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); c.materials.append(m); o.location = at; o.rotation_euler = rot
    if parent: o.parent = parent
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
    return bpy.context.view_layer.objects.active

def finish(path, shade=0):
    """Joins still parts by material-independent parent, gives box UVs in metres and writes the GLB."""
    groups = {}
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and not o.children: groups.setdefault(o.parent, []).append(o)
    for parent, items in groups.items():
        for x in bpy.context.selected_objects: x.select_set(False)
        for o in items: o.select_set(True)
        bpy.context.view_layer.objects.active = items[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if len(items) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        o.name = (parent.name + "_mesh") if parent else "still"
        me = o.data
        for l in list(me.uv_layers): me.uv_layers.remove(l)
        uv = me.uv_layers.new(name="UVMap")
        for p in me.polygons:
            n = p.normal; k = max(range(3), key=lambda i: abs(n[i]))
            for li in p.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co
                uv.data[li].uv = ((v.y, v.z), (v.x, v.z), (v.x, v.y))[k]
    if shade: shade_all(shade)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_tangents=False, export_vertex_color='ACTIVE' if shade else 'NONE')
    print("KIT", path, "triangles", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'), "meshes", len([o for o in bpy.data.objects if o.type == 'MESH']))

def shade_all(reach):
    """Stores how much of the sky each corner can see, so that places under a roof are dark without a second shadow map."""
    from mathutils.bvhtree import BVHTree
    import random; random.seed(1)
    items = [o for o in bpy.data.objects if o.type == 'MESH']; V, F = [], []
    for o in items:
        n = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [[n + i for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(V, F); rays = []
    while len(rays) < 40:
        d = Vector([random.uniform(-1, 1) for _ in range(3)])
        if .1 < d.length < 1: rays.append(d.normalized())
    for o in items:
        me = o.data; layer = me.color_attributes.new("Shade", 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = layer; known = {}
        for p in me.polygons:
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index; key = (vi, tuple(round(x, 1) for x in p.normal))
                if key not in known:
                    at = o.matrix_world @ (me.vertices[vi].co.lerp(p.center, .08)) + p.normal * .02; free = n = 0
                    for d in rays:
                        w = d.dot(p.normal)
                        if w > .05: n += w; free += w * (tree.ray_cast(at, d, reach)[0] is None)
                    known[key] = .22 + .78 * (free / n if n else 1)
                c = known[key]; layer.data[li].color = (c, c, c, 1)

def look(path, at, to, size=(1280, 720), lens=35, hdr=None, samples=48):
    """A quick render, only to check the model by eye."""
    s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.eevee.taa_render_samples = samples
    s.render.resolution_x, s.render.resolution_y = size; s.render.filepath = path
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.collection.objects.link(cam); cam.data.lens = lens
    cam.location = at; cam.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.camera = cam
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    if hdr:
        e = w.node_tree.nodes.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(hdr); w.node_tree.links.new(e.outputs[0], w.node_tree.nodes["Background"].inputs[0])
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", 'SUN')); sun.data.energy = 3; sun.rotation_euler = (.7, .2, .6); bpy.context.collection.objects.link(sun)
    s.view_settings.view_transform = 'AgX'
    bpy.ops.render.render(write_still=True)
