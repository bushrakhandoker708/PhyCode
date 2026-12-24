"""Prepares the test car from the Khronos Car Concept sample (CC BY 4.0). blender -b --factory-startup -P car.py -- <CarConcept.glb> <out.glb>
Front to +X, origin on the ground between the axles, the logo and the plate removed, far fewer points, four wheels that can turn."""
import bpy, sys, math
from mathutils import Matrix, Vector
src, out = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
def wheel_of(o):
    while o: 
        if o.name in ("WheelFrontL", "WheelFrontR", "WheelRearL", "WheelRearR"): return o.name
        o = o.parent
names = {o: wheel_of(o) for o in meshes}; spot = {n: bpy.data.objects[n].matrix_world.translation.copy() for n in set(filter(None, names.values()))}
mid = (spot["WheelFrontL"].y + spot["WheelRearL"].y) / 2; M = Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Translation((0, -mid, 0))
for o in meshes: m = o.matrix_world.copy(); o.parent = None; o.matrix_world = M @ m; o.data = o.data.copy()
groups = {}
for o in meshes:
    n = o.name
    if any(k in n for k in ("License", "Emblem")): bpy.data.objects.remove(o); continue
    w = names[o] if "BrakePad" not in n else None
    r = .06 if "Wipers" in n and "Base" not in n else .12 if "BrakePad" in n else .3 if "Rim" in n else .14 if n.startswith(("Interior", "BodyHoodInterior", "Engine")) else 1
    if r < 1 and len(o.data.polygons) > 400: q = o.modifiers.new("d", 'DECIMATE'); q.ratio = r
    groups.setdefault(w, []).append(o)
# The licence leaves the logos out, and the tyre walls carry one: plain rubber instead.
for m in bpy.data.materials:
    if m.name == "Tireside":
        b = m.node_tree.nodes["Principled BSDF"]
        for k in ("Base Color", "Emission Color"):
            for l in list(b.inputs[k].links): m.node_tree.links.remove(l)
        b.inputs["Base Color"].default_value = (.012, .012, .013, 1); b.inputs["Roughness"].default_value = .75
for w, items in groups.items():
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in items: o.select_set(True)
    bpy.context.view_layer.objects.active = items[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    o.name = {None: "body", "WheelFrontL": "wheel_1", "WheelFrontR": "wheel_2", "WheelRearL": "wheel_3", "WheelRearR": "wheel_4"}[w]
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    if w:
        v = [q.co for q in o.data.vertices]; c = Vector([(min(q[i] for q in v) + max(q[i] for q in v)) / 2 for i in range(3)]); o.data.transform(Matrix.Translation(-c)); o.location = c; print("CAR", o.name, [round(x, 3) for x in c], "radius", round((max(q.co.z for q in o.data.vertices)), 3))
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
print("CAR triangles", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects), sorted({m.name for o in bpy.data.objects for m in o.data.materials}))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_animations=False)
