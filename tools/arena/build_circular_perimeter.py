"""Build the low circular wall foundation for the actual arena configuration.

Blender --background --python tools/arena/build_circular_perimeter.py
Runtime reuses the existing sandstone edge maps; the GLB contains geometry/UVs.
"""
import bpy
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/models/arena/perimeter'
SOURCE = ROOT.parent / 'outputs/circular-perimeter'
OUT.mkdir(parents=True, exist_ok=True)
SOURCE.mkdir(parents=True, exist_ok=True)
config = (ROOT / 'src/data/arena.ts').read_text()
metrics = (ROOT / 'src/app/scene/beveledHexGeometry.ts').read_text()
rings = int(re.search(r'radius:\s*(\d+)', config)[1])
size = float(re.search(r'hexSize:\s*([\d.]+)', config)[1])
outer_scale = float(re.search(r'outerScale:\s*([\d.]+)', metrics)[1])
extent = 0
for q in range(-rings, rings + 1):
    for r in range(max(-rings, -q-rings), min(rings, -q+rings) + 1):
        for k in range(6):
            a = k * math.tau / 6
            extent = max(extent, math.hypot(1.5*q + outer_scale*math.cos(a), math.sqrt(3)*(r+q/2) + outer_scale*math.sin(a)))
inner = extent + 0.16
outer = inner + 0.38

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
groups = {'Wall body': [], 'Coping stones': []}

def arc(name, ri, ro, z0, z1, a0, a1, group, bevel):
    steps = max(2, math.ceil((a1-a0) / (math.tau/288)))
    vertices = []
    for j in range(steps + 1):
        angle = a0 + (a1-a0)*j/steps
        for radius, z in [(ri,z0), (ro,z0), (ro,z1), (ri,z1)]:
            vertices.append((radius*math.cos(angle), radius*math.sin(angle), z))
    faces, uvs = [], []
    # Strip coordinates are metric rather than smart-project per-object sizing.
    # Top/bottom map radially; inner/outer walls map by arc length and height.
    for j in range(steps):
        a, b = a0+(a1-a0)*j/steps, a0+(a1-a0)*(j+1)/steps
        for k in range(4):
            faces.append((4*j+k,4*j+(k+1)%4,4*(j+1)+(k+1)%4,4*(j+1)+k))
            if k in (0,2):
                ra, rb = (ri,ro) if k == 0 else (ro,ri)
                uvs.append([(a*(ri+ro)/2,ra),(a*(ri+ro)/2,rb),(b*(ri+ro)/2,rb),(b*(ri+ro)/2,ra)])
            else:
                radius = ro if k == 1 else ri
                za, zb = (z0,z1) if k == 1 else (z1,z0)
                uvs.append([(a*radius,za),(a*radius,zb),(b*radius,zb),(b*radius,za)])
    faces += [(3,2,1,0),(4*steps,4*steps+1,4*steps+2,4*steps+3)]
    uvs += [[(ri,z1),(ro,z1),(ro,z0),(ri,z0)],[(ri,z0),(ro,z0),(ro,z1),(ri,z1)]]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    uv = mesh.uv_layers.new(name='Stone metric UV')
    for polygon, coords in zip(mesh.polygons, uvs):
        for loop, (u,v) in zip(polygon.loop_indices, coords):
            uv.data[loop].uv = (u/0.6, v/0.6)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    modifier = obj.modifiers.new('Soft carved edges', 'BEVEL')
    modifier.width = bevel
    modifier.segments = 2
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    modifier = obj.modifiers.new('Portable triangles', 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    groups[group].append(obj)

# Low enough to leave outer cell centers visible at the allowed low camera angle.
arc('Continuous footing', inner+0.015, outer-0.015, 0, 0.07, 0, math.tau, 'Wall body', 0.009)
for i in range(24):
    gap = 0.009 / ((inner+outer)/2)
    arc('Carved course', inner+0.045, outer-0.045, 0.065, 0.265,
        i*math.tau/24+gap/2, (i+1)*math.tau/24-gap/2, 'Wall body', 0.01)
for i in range(48):
    gap = 0.012 / ((inner+outer)/2)
    arc('Coping', inner, outer, 0.26, 0.34,
        (i+0.5)*math.tau/48+gap/2, (i+1.5)*math.tau/48-gap/2, 'Coping stones', 0.012)

objects = []
for name, parts in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    # Display materials in Blender; runtime binds the approved PBR texture maps.
    mat = bpy.data.materials.new(name + ' preview')
    mat.diffuse_color = (0.43,0.28,0.13,1)
    obj.data.materials.append(mat)
    objects.append(obj)

bpy.ops.object.select_all(action='DESELECT')
for obj in objects:
    obj.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE / 'circular-perimeter.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT / 'circular-perimeter.glb'), export_format='GLB',
    use_selection=True, export_yup=True, export_texcoords=True, export_normals=True,
    export_tangents=True, export_materials='NONE', export_cameras=False, export_lights=False)
report = {
    'boardRadius': rings, 'authoredHexSize': 1, 'gameHexSizeAtBuild': size,
    'tileCornerExtent': extent, 'innerRadius': inner, 'outerRadius': outer,
    'height': 0.34, 'clearance': 0.16, 'textureRepeatWorldUnits': 0.6,
    'meshCount': len(objects), 'triangles': sum(len(o.data.polygons) for o in objects),
    'upAxis': 'Y', 'origin': 'board center, bottom at Y=0',
    'materials': 'Runtime reuses /models/arena/tile-edges/sandstone-edge-* with warm tint',
    'role': 'Low circular wall foundation; decorative only, no gameplay collision or raycasts',
    'generator': 'tools/arena/build_circular_perimeter.py',
}
(OUT / 'manifest.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
