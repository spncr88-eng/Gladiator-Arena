"""Fit the three-section Tripo test to a circular architectural plinth.

Preserve source atlases/sculpt; replace approximate per-panel grounding with a
shared cylindrical lower course. Run in Blender; source files are never changed.
"""
import bpy, bmesh, math, json, numpy as np
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT.parent/'outputs/wall-clean-circle';OUT.mkdir(parents=True,exist_ok=True)
RADIUS=8.35;STEP=math.pi/8;SOCKET=.365;SCALE=RADIUS*STEP/(2*SOCKET)
INNER=7.990;CUT=.035;GROUND=-.006
bpy.ops.wm.open_mainfile(filepath=str(ROOT.parent/'outputs/modular-wall/wall-modules.blend'))
panel=bpy.data.objects['Wall_panel']
pillar=bpy.data.objects['Shared_pillar']
end=bpy.data.objects['Right_end_pillar']
source=bpy.data.objects['Preserved reduced source']

def coords(mesh):
    v=np.empty(len(mesh.vertices)*3);mesh.vertices.foreach_get('co',v);return v.reshape(-1,3)

def cut_copy(obj,name,planes):
    mesh=obj.data.copy();bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
    for origin,normal in planes:
        bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
            dist=1e-7,plane_co=origin,plane_no=normal,clear_outer=True,clear_inner=False)
    # These cuts meet the plinth or another bay. No visible cap/texture invention.
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.normal_update();bm.to_mesh(mesh);bm.free()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    return obj

def envelope(mesh,xs,zlo,zhi,width=.014):
    v=coords(mesh);ys=[]
    for x in xs:
        rows=v[(abs(v[:,0]-x)<width)&(v[:,2]>zlo)&(v[:,2]<zhi)]
        ys.append(np.quantile(rows[:,1],.025))
    return np.array(ys)

# Measure remaining low-frequency bow on the undisturbed bottom course, where
# reliefs cannot bias the estimate. Its small translation leaves carving depth
# and every loop UV intact, including the lion, laurels, and egg-and-dart trim.
xs=np.linspace(-.32,.32,33)
profile=envelope(panel.data,xs,.014,.032)
fit=np.polynomial.polynomial.polyfit(xs,profile,4)
body=cut_copy(panel,'Corrected panel',[((0,0,CUT),(0,0,-1))])
v=coords(body.data)
v[:,1]-=np.polynomial.polynomial.polyval(np.clip(v[:,0],-.33,.33),fit)-fit[0]
body.data.vertices.foreach_set('co',v.ravel())

# Preserve the authentic stone course from the full source rather than using
# the concealed stretched tongues of the former modular extraction.
base=cut_copy(source,'Continuous circular plinth',[
    ((-SOCKET,0,0),(-1,0,0)),((SOCKET,0,0),(1,0,0)),((0,0,CUT),(0,0,1))])
bxs=np.linspace(-SOCKET,SOCKET,149)
front=envelope(source.data,bxs,.014,.031,width=.006)
v=coords(base.data);f=np.interp(v[:,0],bxs,front)
depth=v[:,1]-f
# The inner vertical face follows a true cylinder. Preserve only tiny chips;
# larger source waviness would recreate a scalloped floor/wall boundary.
target=(INNER-RADIUS)/SCALE
v[:,1]=target+np.where(depth<.004,np.clip(depth,0,.004)*.12,depth-.00352)
v[:,2]=np.maximum(0,(v[:,2]-.006)*(CUT/(CUT-.006)))
base.data.vertices.foreach_set('co',v.ravel())

# Close the exposed horizontal ledge with the sculpt's own coping surface.
# Reusing actual top-stone faces keeps their existing atlas patches intact;
# a newly filled ngon would interpolate across unrelated atlas islands.
ledge=cut_copy(source,'Original coping stone ledge',[
    ((-SOCKET,0,0),(-1,0,0)),((SOCKET,0,0),(1,0,0)),((0,0,.275),(0,0,-1))])
top_front=envelope(source.data,bxs,.276,.289,width=.006)
v=coords(ledge.data);d=v[:,1]-np.interp(v[:,0],bxs,top_front)
v[:,1]=target+np.maximum(0,d-.004)
v[:,2]=CUT
ledge.data.vertices.foreach_set('co',v.ravel())
bm=bmesh.new();bm.from_mesh(ledge.data)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1e-7)
bmesh.ops.triangulate(bm,faces=list(bm.faces))
bm.normal_update();bm.to_mesh(ledge.data);bm.free()

pier=cut_copy(pillar,'Shared carved pillar',[((0,0,CUT),(0,0,-1))])
terminal=cut_copy(end,'Finished end pillar',[((0,0,CUT),(0,0,-1))])

def bend(mesh,is_base=False,is_pier=False):
    result=mesh.copy();v=coords(result)
    theta=v[:,0]*SCALE/RADIUS
    r=RADIUS+v[:,1]*SCALE
    if is_pier:
        # Foot mouldings sit behind the circular plinth's inner lip. Capitals
        # and the carved shaft keep their intentional projecting silhouettes.
        blend=np.clip((.075-v[:,2])/.025,0,1)
        r+=np.maximum(0,INNER+.014-r)*blend
    v[:,0]=r*np.sin(theta);v[:,1]=r*np.cos(theta)-RADIUS
    if is_base:
        v[:,2]=v[:,2]*(SCALE+(.008-GROUND)/CUT)+GROUND
    else:
        v[:,2]=v[:,2]*SCALE+.008
    result.vertices.foreach_set('co',v.ravel());result.update()
    if result.has_custom_normals:result.normals_split_custom_set([(0,0,0)]*len(result.loops))
    for face in result.polygons:face.use_smooth=True
    return result

for o in list(bpy.context.scene.objects):o.hide_render=True;o.hide_set(True)
objects=[]
body_mesh=bend(body.data);base_mesh=bend(base.data,True);ledge_mesh=bend(ledge.data)
for i in range(3):
    a=3*math.pi/4+(i-1)*STEP
    for name,mesh in [('Panel',body_mesh),('Circular_plinth',base_mesh),('Stone_ledge',ledge_mesh)]:
        o=bpy.data.objects.new(f'{name}_{i+1}',mesh);bpy.context.collection.objects.link(o)
        o.location=(RADIUS*math.cos(a),RADIUS*math.sin(a),0)
        o.rotation_euler.z=a-math.pi/2;objects.append(o)
for i in range(4):
    a=3*math.pi/4+(i-1.5)*STEP
    mesh=bend(terminal.data if i==3 else pier.data,is_pier=True)
    o=bpy.data.objects.new(f'Pillar_{i+1}',mesh);bpy.context.collection.objects.link(o)
    o.location=(RADIUS*math.cos(a),RADIUS*math.sin(a),0)
    o.rotation_euler.z=a-math.pi/2;objects.append(o)

# Analytic circle guide stays in the editable Blender source, never in the GLB.
curve=bpy.data.curves.new('Inner radius guide 7.990','CURVE');curve.dimensions='3D'
spline=curve.splines.new('POLY');spline.points.add(512)
for i,p in enumerate(spline.points):
    a=math.tau*i/512;p.co=(INNER*math.cos(a),INNER*math.sin(a),.025,1)
guide=bpy.data.objects.new('Architectural circle guide — non-export',curve);bpy.context.collection.objects.link(guide)
guide.hide_render=True;guide.display_type='WIRE'

bpy.ops.object.select_all(action='DESELECT')
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=objects[0]
bpy.ops.export_scene.gltf(filepath=str(OUT/'three-section-circle-raw.glb'),export_format='GLB',
    use_selection=True,export_yup=True,export_texcoords=True,export_normals=True,
    export_tangents=True,export_cameras=False,export_lights=False)

report={'innerPlinthRadius':INNER,'panelGuideRadius':RADIUS,'panels':3,'pillars':4,
    'bayAngleDegrees':22.5,'sourceUVsPreserved':True,'sourceTexturesResized':False,
    'method':'Measured source bow correction, cylindrical stone plinth, curved shared pillar feet',
    'sourceBowPolynomial':fit.tolist(),'groundContactY':GROUND,
    'plinthMaximumFrontRadialDeviation':.004*.12*SCALE,
    'uniqueBaseTriangles':len(base_mesh.polygons),'uniquePanelTriangles':len(body_mesh.polygons)}
(OUT/'circle-fit.json').write_text(json.dumps(report,indent=2))
print('CIRCLE_FIT',json.dumps(report),flush=True)

scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU'
scene.cycles.samples=8;scene.cycles.use_denoising=True;scene.render.threads_mode='FIXED';scene.render.threads=8
scene.world.color=(.22,.22,.22);scene.view_settings.view_transform='AgX'
target=Vector((-5.3,5.3,.6))
for position,energy,size in [((-2,-3,10),1500,8),((-10,0,6),700,6)]:
    bpy.ops.object.light_add(type='AREA',location=position);l=bpy.context.object
    l.data.energy=energy;l.data.shape='DISK';l.data.size=size;l.rotation_euler=(target-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-.5,.5,5.2));cam=bpy.context.object
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=10.5;scene.camera=cam
scene.render.resolution_x=1400;scene.render.resolution_y=850;scene.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'three-section-clean-circle.blend'))
