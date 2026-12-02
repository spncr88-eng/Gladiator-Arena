"""Fit separate First Arena Tripo components; preserve original atlas UVs.

Run prepare_first_arena.mjs first. Exports only a three-bay approval test.
The gate and unmodified working sources remain in the editable Blender kit.
"""
import bpy, bmesh, math, json, argparse, sys, numpy as np
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2];WORK=ROOT.parent/'work/first-arena'
parser=argparse.ArgumentParser()
parser.add_argument('--output-dir',type=Path,default=ROOT.parent/'outputs/first-arena-foundations')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=args.output_dir.resolve();OUT.mkdir(parents=True,exist_ok=True)
RADIUS=8.35;INNER=7.99;STEP=math.pi/8;HALF=.475
BAY=RADIUS*STEP;HEIGHT=1.26;GROUND=-.006
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)

def coords(mesh):
 v=np.empty(len(mesh.vertices)*3);mesh.vertices.foreach_get('co',v);return v.reshape(-1,3)

sources={}
for name in ['wall','pillar','lion','laurel','banner','gate']:
 bpy.ops.import_scene.gltf(filepath=str(WORK/(name+'.glb')))
 obj=next(o for o in bpy.context.selected_objects if o.type=='MESH')
 bpy.context.view_layer.objects.active=obj;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 obj.name='Source_'+name;sources[name]=obj
 obj.data.materials[0].name='FirstArena_'+name
 if name in ['wall','pillar']:
  mat=obj.data.materials[0];bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
  for link in list(bs.inputs['Metallic'].links):mat.node_tree.links.remove(link)
  bs.inputs['Metallic'].default_value=0
  if name=='wall':
   for node in mat.node_tree.nodes:
    if node.type=='NORMAL_MAP':node.inputs['Strength'].default_value=.35

def mesh_copy(obj,cut=False):
 mesh=obj.data.copy()
 if cut:
  bm=bmesh.new();bm.from_mesh(mesh)
  bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
  for x,n in [(-HALF,(-1,0,0)),(HALF,(1,0,0))]:
   bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=(x,0,0),plane_no=n,clear_outer=True,dist=1e-7)
  bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 return mesh

def finish(mesh,v):
 mesh.vertices.foreach_set('co',v.ravel());mesh.update()
 if mesh.has_custom_normals:mesh.normals_split_custom_set([(0,0,0)]*len(mesh.loops))
 for p in mesh.polygons:p.use_smooth=True
 return mesh

def cylindrical(v):
 # Input: tangential X, absolute radius Y, height Z. Output: local bent mesh.
 theta=v[:,0]/RADIUS;r=v[:,1].copy()
 v[:,0]=r*np.sin(theta);v[:,1]=r*np.cos(theta)-RADIUS
 return v

wall=mesh_copy(sources['wall'],True);v=coords(wall)
# The generated panel's straight edge is slightly skewed in source space.
# Measure the lower course, then remove its broad skew/bow before bending.
xs=np.linspace(-.43,.43,35);front=[]
for x in xs:
 sample=v[(abs(v[:,0]-x)<.018)&(v[:,2]>.012)&(v[:,2]<.035)]
 front.append(float(np.quantile(sample[:,1],.025)))
fit=np.polynomial.polynomial.polyfit(xs,front,2)
depth=v[:,1]-np.polynomial.polynomial.polyval(v[:,0],fit)
# The imported plaster carries broad inflated ripples. Flatten only the front
# inset, easing at its stone frame; keep all atlas coordinates and carved trim.
weight=np.clip(np.minimum.reduce([(.365-abs(v[:,0]))/.025,(v[:,2]-.075)/.02,(.258-v[:,2])/.02]),0,1)
weight*=((depth>.012)&(depth<.085))
depth=depth*(1-.85*weight)+.035*(.85*weight)
v[:,0]*=BAY/(2*HALF)
# Inner low course lies on the same circle across all three bay sockets.
v[:,1]=INNER+np.where(depth<.004,np.clip(depth,0,.004)*.15,depth-.0034)*1.30
v[:,2]=np.maximum(0,(v[:,2]-.003))*HEIGHT/(.3278614283-.003)+GROUND
wall=finish(wall,cylindrical(v))

pier=mesh_copy(sources['pillar']);v=coords(pier)
# Preserve the source's stepped limestone plinth instead of compressing its
# front into the circular wall line. Pillars intentionally project over the
# sand, just like their capitals; wall bays still follow the clean inner arc.
# A slightly broader foot gives the column a convincing bearing surface while
# retaining its original carved geometry, atlas UVs and weathered stone.
t=np.clip((v[:,2]-.10)/.08,0,1)
foot_weight=1-t*t*(3-2*t)
foot_scale=1+.04*foot_weight
v[:,0]*=1.64*foot_scale;v[:,1]=8.07+v[:,1]*1.64*foot_scale
v[:,2]=v[:,2]*1.38+GROUND+(.012-GROUND)*foot_weight
# Seat the lowest underside just below the sand's 0.0156 minimum height.
# This avoids a floating gap without burying the projecting foundation block.
pier=finish(pier,cylindrical(v))

def ornament(name,width_scale,height_scale,bottom,depth_scale):
 mesh=mesh_copy(sources[name]);v=coords(mesh)
 back=float(np.quantile(v[:,1],.985))
 v[:,0]*=width_scale;v[:,1]=7.975+(v[:,1]-back)*depth_scale
 v[:,2]=v[:,2]*height_scale+bottom
 return finish(mesh,cylindrical(v))

ornaments={
 'lion':ornament('lion',.68,.68,.28,.32),
 'laurel':ornament('laurel',2.18,2.18,.53,.9),
 'banner':ornament('banner',1.08,1.08,.20,.7),
}
for o in sources.values():o.hide_render=True;o.hide_set(True)
objects=[]
def place(name,mesh,a):
 obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
 obj.location=(RADIUS*math.cos(a),RADIUS*math.sin(a),0);obj.rotation_euler.z=a-math.pi/2
 objects.append(obj);return obj
for i,decoration in enumerate(['laurel','lion','banner']):
 a=3*math.pi/4+(i-1)*STEP
 place(f'Wall_bay_{i+1}',wall,a);place(f'{decoration}_relief',ornaments[decoration],a)
for i in range(4):place(f'Shared_pillar_{i+1}',pier,3*math.pi/4+(i-1.5)*STEP)

# Explicit socket empties stay in the editable file; excluded from runtime.
for i in range(4):
 a=3*math.pi/4+(i-1.5)*STEP
 marker=bpy.data.objects.new(f'Socket_{i+1}',None);bpy.context.collection.objects.link(marker)
 marker.location=(RADIUS*math.cos(a),RADIUS*math.sin(a),0);marker.empty_display_size=.1
bpy.ops.object.select_all(action='DESELECT')
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
bpy.ops.export_scene.gltf(filepath=str(OUT/'three-bay-raw.glb'),export_format='GLB',use_selection=True,
 export_yup=True,export_texcoords=True,export_normals=True,export_tangents=True,export_cameras=False,export_lights=False)
report={'bayCount':3,'pillarCount':4,'guideRadius':RADIUS,'innerRadius':INNER,'bayAngleDegrees':22.5,
 'wallHeight':HEIGHT,'pillarHeight':1.38,'groundContact':GROUND,'sourceFrontFit':fit.tolist(),
 'pillarFoundation':{'groundContact':.012,'widthMultiplier':1.04,
  'profile':'Original stepped plinth restored; 4% wider foot, eased into unchanged shaft',
  'capitalAndUpperShaftUnchanged':True,'atlasUVsUnchanged':True},
 'decorations':['laurel','lion','banner'],'gateStatus':'Preserved in Blender source; not placed in the game',
 'originalUVsPreserved':True,'sourceGLBsUnmodified':True,
 'uniqueTriangles':{n:len(m.polygons) for n,m in [('wall',wall),('pillar',pier),*ornaments.items()]}}
(OUT/'assembly.json').write_text(json.dumps(report,indent=2))
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=8;scene.cycles.use_denoising=True
scene.render.threads_mode='FIXED';scene.render.threads=8;scene.world.color=(.3,.3,.3);scene.view_settings.view_transform='AgX'
target=Vector((-5.4,5.4,.6))
for pos,power,size in [((-2,0,10),1400,8),((-10,0,5),600,6)]:
 bpy.ops.object.light_add(type='AREA',location=pos);obj=bpy.context.object
 obj.data.energy=power;obj.data.shape='DISK';obj.data.size=size;obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-1,1,4.2));cam=bpy.context.object
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=10;scene.camera=cam
scene.render.resolution_x=1400;scene.render.resolution_y=850;scene.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'first-arena-three-bay.blend'))
print('ASSEMBLY',json.dumps(report),flush=True)
