"""Separate the approved Tripo sculpt, retaining UVs and all original 4K maps.

Run after tools/miniatures/prepare_wall.mjs has prepared work/wall-prepared.glb.
Creates reusable panel/pillar and three-panel circle/oval fit studies only.
"""
import bpy, bmesh, json, math, bisect, sys
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT.parent/'outputs/modular-wall'
RUNTIME=ROOT/'public/models/arena/modular-wall'
RUNTIME.mkdir(parents=True,exist_ok=True)
RADIUS=8.35
STEP=math.pi/8
SOCKET=.365
SCALE=RADIUS*(STEP/2)/SOCKET
if '--reuse-modules' in sys.argv:
    bpy.ops.wm.open_mainfile(filepath=str(OUT/'wall-modules.blend'))
    panel=bpy.data.objects['Wall_panel'];pillar=bpy.data.objects['Shared_pillar'];end_pillar=bpy.data.objects['Right_end_pillar']
else:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(ROOT.parent/'work/wall-prepared.glb'))
    source=next(o for o in bpy.context.scene.objects if o.type=='MESH')
    bpy.context.view_layer.objects.active=source
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    source.name='Preserved reduced source'
    
    def section(name, lower=None, upper=None, tongue=0):
        mesh=source.data.copy(); obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        bm=bmesh.new();bm.from_mesh(mesh)
        # glTF duplicates vertices at atlas seams; weld positions while retaining
        # loop UVs so the cut boundaries can be closed as continuous surfaces.
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001)
        for cut,normal in [(lower,(-1,0,0)),(upper,(1,0,0))]:
            if cut is None:continue
            result=bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
                dist=.000001,plane_co=(cut,0,0),plane_no=normal,clear_outer=True,clear_inner=False)
            # Caps are recessed inside the shared pier, never used as visible stone.
            edges=[e for e in result['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_boundary]
            if edges and tongue:
                extended=bmesh.ops.extrude_edge_only(bm,edges=edges)
                for vert in extended['geom']:
                    if isinstance(vert,bmesh.types.BMVert):vert.co.x+=normal[0]*tongue
                edges=[e for e in extended['geom'] if isinstance(e,bmesh.types.BMEdge) and e.is_boundary]
            if edges:
                filled=bmesh.ops.holes_fill(bm,edges=edges,sides=0)
                uv=bm.loops.layers.uv.active
                for face in filled['faces']:
                    for loop in face.loops:
                        neighbors=[l for l in loop.vert.link_loops if l.face not in filled['faces']]
                        if neighbors:loop[uv].uv=neighbors[0][uv].uv
        bmesh.ops.triangulate(bm,faces=list(bm.faces))
        bm.normal_update();bm.to_mesh(mesh);bm.free()
        for f in mesh.polygons:f.use_smooth=True
        if mesh.has_custom_normals:mesh.normals_split_custom_set([(0,0,0)]*len(mesh.loops))
        return obj
    
    panel=section('Wall_panel',lower=-.330,upper=.330,tongue=.060)
    pillar=section('Shared_pillar',upper=-.347)
    end_pillar=section('Right_end_pillar',lower=.347)
    # Unbend the gently curved source to a canonical panel; UV coordinates are
    # unchanged. This removes its baked-in plan curvature, not its surface detail.
    for v in panel.data.vertices:
        x,y,z=v.co;v.co=(x,y+.34*x*x-.045,z)
    # The original left pier is already turned ~16 degrees. Rigidly straighten it.
    angle=math.atan(.68*.425)
    for v in pillar.data.vertices:
        x,y,z=v.co;x+=.425;y+=.020
        v.co=(math.cos(angle)*x+math.sin(angle)*y,-math.sin(angle)*x+math.cos(angle)*y,z)
    for v in end_pillar.data.vertices:
        x,y,z=v.co;x-=.425;y+=.020
        v.co=(math.cos(angle)*x-math.sin(angle)*y,math.sin(angle)*x+math.cos(angle)*y,z)
    source.hide_render=True;source.hide_set(True)
    
def export(path,objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:obj.hide_set(False);obj.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
        export_yup=True,export_texcoords=True,export_normals=True,export_tangents=True,
        export_cameras=False,export_lights=False,export_extras=True)

panel['leftSocket']=[-SOCKET,0,0];panel['rightSocket']=[SOCKET,0,0]
panel['hiddenOverlap']=.060
pillar['role']='One shared pier per joint, rotated to the angle bisector'
export(OUT/'wall-modules.glb',[panel,pillar,end_pillar])
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'wall-modules.blend'))
panel.hide_render=True;pillar.hide_render=True;end_pillar.hide_render=True

def bend(mesh,radius,scale):
    result=mesh.copy()
    for v in result.vertices:
        x,y,z=v.co;theta=x*scale/radius;r=radius+y*scale
        v.co=(r*math.sin(theta),r*math.cos(theta)-radius,z*scale)
    result.update()
    if result.has_custom_normals:result.normals_split_custom_set([(0,0,0)]*len(result.loops))
    return result

def build_circle():
    meshes=[]; bent=bend(panel.data,RADIUS,SCALE)
    for i in range(3):
        a=math.pi*3/4+(i-1)*STEP
        obj=bpy.data.objects.new(f'Panel_{i+1}',bent);bpy.context.collection.objects.link(obj)
        obj.location=(RADIUS*math.cos(a),RADIUS*math.sin(a),.008)
        obj.rotation_euler.z=a-math.pi/2;meshes.append(obj)
    for i in range(4):
        a=math.pi*3/4+(i-1.5)*STEP
        obj=bpy.data.objects.new(f'Pillar_{i+1}',end_pillar.data if i==3 else pillar.data);bpy.context.collection.objects.link(obj)
        obj.location=(RADIUS*math.cos(a),RADIUS*math.sin(a),.008)
        obj.rotation_euler.z=a-math.pi/2;obj.scale=(SCALE,)*3;meshes.append(obj)
    return meshes

circle=build_circle()
export(RUNTIME/'three-section-circle.glb',circle)
export(OUT/'three-section-circle.glb',circle)
report={'sourceTriangles':4792908,'uniquePanelTriangles':len(panel.data.polygons),
    'uniquePillarTriangles':len(pillar.data.polygons),'panels':3,'pillars':4,
    'radius':RADIUS,'bayAngleDegrees':22.5,'scale':SCALE,
    'height':.304333627*SCALE,'uvs':'Original Tripo atlas, unchanged; only hidden cut faces capped',
    'textures':'Original 4096px base color, tangent normal and packed roughness/metalness',
    'circleAngularRangeDegrees':[101.25,168.75],
    'sourceFile':'ancient stone wall 3d model.glb',
    'sourceUnmodified':True,'paidGenerationUsed':False}
(RUNTIME/'manifest.json').write_text(json.dumps(report,indent=2)+'\n')
print('MODULAR_REPORT',json.dumps(report),flush=True)

# Studio fit inspection. Oval is a separate study, never changes game topology.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU'
scene.cycles.samples=8;scene.cycles.use_denoising=True
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.world.color=(.22,.22,.22);scene.view_settings.view_transform='AgX'
center=Vector((-5.3,5.3,.6))
for name,location,power,size in [('key',(-2,-3,10),1500,8),('fill',(-10,0,6),700,6)]:
    bpy.ops.object.light_add(type='AREA',location=location);light=bpy.context.object
    light.name=name;light.data.energy=power;light.data.shape='DISK';light.data.size=size
    light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();camera=bpy.context.object;scene.camera=camera;camera.data.type='ORTHO';camera.data.ortho_scale=10.8
scene.render.resolution_x=1600;scene.render.resolution_y=850;scene.render.resolution_percentage=100
def render(name,location,target,ortho):
    camera.location=location;camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=ortho;scene.render.filepath=str(OUT/f'{name}.png');bpy.ops.render.render(write_still=True) if '--no-renders' not in sys.argv else None
render('three-section-circle',(-.5,.5,5.2),center,10.5)
render('circle-joint-close',(-2,2,3),(-3.2,6.9,.65),3.0)
render('circle-top',(-5.3,5.29,12),center,10.5)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'three-section-circle.blend'))

# Oval proof: locally bend panels to the ellipse's curvature and place each end
# at a shared socket. Curvature varies; panels get small geometric adjustments,
# never a new UV projection. Full ring closure remains a future layout decision.
for o in circle:o.hide_render=True;o.hide_set(True)
oval=[];a,b=10.5,8.35
# Equal arc lengths preserve the relief's scale as the ellipse curvature varies.
ts=[math.radians(36)+i*math.pi/4096 for i in range(2049)]
lengths=[0.0]
for t0,t1 in zip(ts,ts[1:]):
    tm=(t0+t1)/2
    lengths.append(lengths[-1]+(t1-t0)*math.hypot(a*math.sin(tm),b*math.cos(tm)))
def parameter(distance):
    j=max(1,min(len(ts)-1,bisect.bisect_left(lengths,distance)))
    f=(distance-lengths[j-1])/(lengths[j]-lengths[j-1])
    return ts[j-1]+f*(ts[j]-ts[j-1])
length=2*SOCKET*SCALE
angles=[parameter(i*length) for i in range(4)]
for i,(t0,t1) in enumerate(zip(angles,angles[1:])):
    mesh=panel.data.copy()
    for v in mesh.vertices:
        x,y,z=v.co;t=parameter(i*length+(x+SOCKET)*SCALE)
        normal=Vector((math.cos(t)/a,math.sin(t)/b,0)).normalized()
        v.co=(a*math.cos(t)+normal.x*y*SCALE,b*math.sin(t)+normal.y*y*SCALE,z*SCALE)
    if mesh.has_custom_normals:mesh.normals_split_custom_set([(0,0,0)]*len(mesh.loops))
    obj=bpy.data.objects.new(f'Oval_panel_{i+1}',mesh);bpy.context.collection.objects.link(obj);oval.append(obj)
for i,t in enumerate(angles):
    n=Vector((math.cos(t)/a,math.sin(t)/b,0)).normalized()
    obj=bpy.data.objects.new(f'Oval_pillar_{i+1}',end_pillar.data if i==3 else pillar.data);bpy.context.collection.objects.link(obj)
    obj.location=(a*math.cos(t),b*math.sin(t),0);obj.rotation_euler.z=math.atan2(n.y,n.x)-math.pi/2;obj.scale=(SCALE,)*3;oval.append(obj)
export(OUT/'three-section-oval.glb',oval)
render('three-section-oval',(1,0,6),(4.1,6.7,.6),11)
render('oval-top',(4.1,6.69,14),(4.1,6.7,.6),11)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'three-section-oval.blend'))
