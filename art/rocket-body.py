# Rebuilds the main tube, the taper and the nose of NASA's Explorer Jupiter-C model as clean round shapes, with the same measured sizes.
# The original faces of those three parts are long and thin and point in and out at random, which drew as cracks in the browser.
# The fins, bands, tail and small details are the original parts. A dark roll panel and two rings are added so the body reads as painted.
# blender -b --factory-startup -P art/rocket-body.py -- art/jupiter-c-nasa.glb public/flight/jupiter-c.glb
import sys, math, bpy, bmesh

src, out = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
white = bpy.data.materials["jupiterc_blinn1S"]
black = bpy.data.materials["jupiterc_blinn4S"]
for name in ("pCylinder1", "pCylinder2", "pCylinder3"):
    bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)

SEGMENTS = 64

def lathe(name, profile, paint):
    """A round body from (radius, height) pairs, bottom to top, closed at both ends. paint(z, angle) -> 0 white, 1 black."""
    me = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    me.materials.append(white)
    me.materials.append(black)
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / SEGMENTS), r * math.sin(2 * math.pi * k / SEGMENTS), z)) for k in range(SEGMENTS)])
    for i in range(len(rings) - 1):
        for k in range(SEGMENTS):
            a, b = rings[i][k], rings[i][(k + 1) % SEGMENTS]
            c, d = rings[i + 1][(k + 1) % SEGMENTS], rings[i + 1][k]
            f = bm.faces.new((a, b, c, d))
            f.material_index = paint((profile[i][1] + profile[i + 1][1]) / 2, 2 * math.pi * (k + 0.5) / SEGMENTS)
            f.smooth = True
    for ring, flip in ((rings[0], True), (rings[-1], False)):
        f = bm.faces.new(list(reversed(ring)) if flip else ring)
        f.smooth = False
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return obj

def tube_paint(z, angle):
    if 8.90 <= z <= 9.03 or 13.18 <= z <= 13.34:
        return 1  # the two rings
    if 9.03 < z < 13.18 and (angle % (math.pi / 2)) < math.pi / 4:
        return 1  # the roll panels: dark and light quarters, as painted on the real rocket
    return 0

# Heights are in the model's units (the tail starts at 1.54, the nose ends at 18.83).
tube = [(0.894, 3.90), (0.894, 8.90), (0.894, 9.03), (0.894, 13.18), (0.894, 13.34), (0.894, 14.31), (0.734, 14.92), (0.52, 15.73), (0.48, 15.88), (0.48, 16.23)]
lathe("body-tube", tube, tube_paint)
lathe("body-taper", [(0.512, 16.08), (0.534, 17.10), (0.42, 17.21), (0.343, 17.27)], lambda z, a: 0)
lathe("body-nose", [(0.277, 17.25), (0.234, 17.56), (0.234, 18.08), (0.228, 18.60), (0.215, 18.65), (0.165, 18.83), (0.02, 18.95)], lambda z, a: 1 if 17.56 <= z <= 18.08 else 0)

# The glTF importer turns the model so that its Y axis is up; the new parts were made with Z up, like the rest of the scene after import.
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_draco_mesh_compression_enable=False, export_apply=True, export_yup=True)
print("parts", len([o for o in bpy.data.objects if o.type == "MESH"]))
