"""Extend the approved Blender kit to fourteen bays and two opposing gates.

Uses the saved, approved foundation revision without re-fitting its meshes.
Source textures/UVs and the earlier three-bay .blend remain untouched.
"""
import argparse, json, math, sys
from pathlib import Path
import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, default=ROOT.parent/'outputs/first-arena-foundations/first-arena-three-bay.blend')
parser.add_argument('--output', type=Path, default=ROOT.parent/'outputs/arena-perimeter')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT = args.output.resolve()
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
RADIUS = 8.35
STEP = math.tau/16

meshes = {name: bpy.data.objects[obj].data for name, obj in {
    'wall':'Wall_bay_1', 'pillar':'Shared_pillar_1', 'lion':'lion_relief',
    'laurel':'laurel_relief', 'banner':'banner_relief',
}.items()}
gate = bpy.data.objects['Source_gate'].data.copy()
v = np.empty(len(gate.vertices)*3)
gate.vertices.foreach_get('co',v)
v = v.reshape(-1,3)
# One gate fills one bay. Its original width:height ratio is retained while
# reducing its depth to the wall's masonry thickness. Carving/UVs stay intact.
v[:,0] *= RADIUS*STEP
v[:,1] = 7.99+(v[:,1]+.15316881239414215)*1.30
v[:,2] = (v[:,2]-.00006222581578185782)*(RADIUS*STEP)+.012
theta = v[:,0]/RADIUS
radius = v[:,1].copy()
v[:,0] = radius*np.sin(theta)
v[:,1] = radius*np.cos(theta)-RADIUS
gate.vertices.foreach_set('co',v.ravel())
gate.update()
if gate.has_custom_normals:
    gate.normals_split_custom_set([(0,0,0)]*len(gate.loops))
for face in gate.polygons:
    face.use_smooth = True
meshes['gate'] = gate

# Keep original sources in a hidden collection for future Blender work.
for obj in list(bpy.data.objects):
    if obj.type == 'MESH' and not obj.name.startswith('Source_'):
        bpy.data.objects.remove(obj, do_unlink=True)
    elif obj.type == 'EMPTY' and obj.name.startswith('Socket_'):
        bpy.data.objects.remove(obj, do_unlink=True)

placed = []
records = []
def place(kind, index, angle):
    obj = bpy.data.objects.new(f'{kind}_{index:02}',meshes[kind])
    bpy.context.collection.objects.link(obj)
    obj.location = (RADIUS*math.cos(angle),RADIUS*math.sin(angle),0)
    obj.rotation_euler.z = angle-math.pi/2
    obj.hide_render = False
    obj.hide_set(False)
    placed.append(obj)
    records.append({'name':obj.name,'kind':kind,'angleDegrees':math.degrees(angle)})

# Same symmetric seven-panel sequence between the gates on both sides.
decorations = ['gate','banner','laurel','lion','banner','lion','laurel','banner']*2
for i, ornament in enumerate(decorations):
    angle = i*STEP
    if ornament == 'gate':
        place('gate',i,angle)
    else:
        place('wall',i,angle)
        place(ornament,i,angle)
    place('pillar',i,angle+STEP/2)
    marker = bpy.data.objects.new(f'Socket_{i:02}',None)
    bpy.context.collection.objects.link(marker)
    marker.location = (RADIUS*math.cos(angle+STEP/2),RADIUS*math.sin(angle+STEP/2),.012)
    marker.empty_display_size = .1

bpy.ops.object.select_all(action='DESELECT')
for obj in placed:
    obj.select_set(True)
bpy.context.view_layer.objects.active = placed[0]
bpy.ops.export_scene.gltf(filepath=str(OUT/'perimeter-raw.glb'),export_format='GLB',use_selection=True,
    export_yup=True,export_texcoords=True,export_normals=True,export_tangents=True,
    export_cameras=False,export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'complete-arena-perimeter.blend'))
report = {
    'wallBays':14,'sharedPillars':16,'gates':2,'gateAnglesDegrees':[0,180],
    'guideRadius':RADIUS,'bayAngleDegrees':22.5,'wallInnerRadius':7.99,
    'gateHeight':float(np.max(v[:,2])),'gateGroundContact':.012,
    'approvedWallAndPillarMeshesReused':True,'approvedUVsPreserved':True,
    'originalThreeBayBlendPreserved':True,'gameplayChanges':False,
    'decorationPatternPerSide':decorations[1:8],'placements':records,
}
(OUT/'assembly.json').write_text(json.dumps(report,indent=2))
print('PERIMETER',json.dumps(report),flush=True)
