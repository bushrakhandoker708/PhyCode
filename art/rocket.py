# Re-exports NASA's Explorer Jupiter-C model without Draco compression, so the browser needs no extra decoder.
# The parts, their names and materials are kept as they are. Source: https://science.nasa.gov/3d-resources/explorer-jupiter-c-rocket/
# blender -b --factory-startup -P art/rocket.py -- <in.glb> <out.glb>
import sys, bpy
src, out = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_draco_mesh_compression_enable=False, export_apply=True, export_yup=True)
print("parts", len([o for o in bpy.data.objects if o.type == "MESH"]))
