"""Blender-authored sandy apron outside the unchanged playable hex footprint.

blender --background --python-exit-code 1 --python tools/arena/build_terrain_border.py
Uses the downloaded CC0 Sandy Gravel 02 maps; see terrain/README.md.
"""
import bpy
import bmesh
import json
import math
import random
import re
import numpy as np
from pathlib import Path
from mathutils import Euler, Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/models/arena/terrain'
SOURCE = ROOT.parent / 'outputs/arena-terrain'
SOURCE.mkdir(parents=True, exist_ok=True)
config = (ROOT / 'src/data/arena.ts').read_text()
rings = int(re.search(r'radius:\s*(\d+)', config)[1])
wall = json.loads((OUT.parent / 'perimeter/manifest.json').read_text())
wall_inner = wall['innerRadius']
period = 2.5
rng = random.Random(7851)

# Cancel shared ideal-cell edges to obtain the exact stepped outer boundary.
# Terrain tucks just below its outside tiles; it never fills interior seams.
edges = {}
for q in range(-rings, rings+1):
    for r in range(max(-rings,-q-rings), min(rings,-q+rings)+1):
        x,y = 1.5*q, math.sqrt(3)*(r+q/2)
        points = [(x+math.cos(k*math.tau/6), y+math.sin(k*math.tau/6)) for k in range(6)]
        for k in range(6):
            a,b = points[k],points[(k+1)%6]
            key = tuple(sorted((tuple(round(v,6) for v in a),tuple(round(v,6) for v in b))))
            if key in edges:
                del edges[key]
            else:
                edges[key] = (a,b)
segments = list(edges.values())

def cross(a,b):
    return a[0]*b[1]-a[1]*b[0]

def boundary_radius(angle):
    direction = (math.cos(angle),math.sin(angle))
    hits = []
    for a,b in segments:
        edge = (b[0]-a[0],b[1]-a[1])
        den = cross(direction,edge)
        if abs(den)<1e-9:
            continue
        radius,t = cross(a,edge)/den,cross(a,direction)/den
        if radius>0 and -1e-7<=t<=1+1e-7:
            hits.append(radius)
    return max(hits)

height_image = bpy.data.images.load(str(OUT/'sandy-gravel-height.jpg'), check_existing=True)
height_image.colorspace_settings.name = 'Non-Color'
w,h = height_image.size[:]
height_pixels = np.array(height_image.pixels[:],dtype=np.float32).reshape(h,w,4)[:,:,0]

def ground_height(x,y,t):
    u,v = (x/period+.173)%1,(y/period+.391)%1
    sampled = float(height_pixels[int(v*(h-1)),int(u*(w-1))])
    # Shallow, compacted relief: always below the 0.08 stone top.
    return .015 + .010*sampled + .008*t*t + .003*math.sin(x*4+y*2)*math.sin(y*3)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def make_mesh(name,vertices,faces,colors,uv_period,smooth):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    uv=mesh.uv_layers.new(name='World scale surface UV')
    color=mesh.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
    for i,value in enumerate(colors):
        color.data[i].color=(*value,1)
    for polygon in mesh.polygons:
        polygon.use_smooth=smooth
        for loop in polygon.loop_indices:
            x,y,_=vertices[mesh.loops[loop].vertex_index]
            uv.data[loop].uv=(x/uv_period+.173,y/uv_period+.391)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    return obj

angles = {round(i*math.tau/960,9) for i in range(960)}
angles.update(round(math.atan2(p[1],p[0])%math.tau,9) for segment in segments for p in segment)
angles=sorted(angles)
steps=16
vertices,colors,faces=[],[],[]
for angle in angles:
    ri=boundary_radius(angle)-.016
    for j in range(steps+1):
        t=j/steps
        radius=ri+(wall_inner+.035-ri)*t
        x,y=radius*math.cos(angle),radius*math.sin(angle)
        vertices.append((x,y,ground_height(x,y,t)))
        # Very soft dirt accumulation beside the stonework, not a painted outline.
        shade=.98-.10*math.exp(-t*12)-.12*t**5
        colors.append((shade,shade,shade))
for i in range(len(angles)):
    nxt=(i+1)%len(angles)
    for j in range(steps):
        a,b=i*(steps+1)+j,nxt*(steps+1)+j
        faces.extend([(a,a+1,b+1),(a,b+1,b)])
ground=make_mesh('Compacted sand apron',vertices,faces,colors,period,True)

# Small angular sandstone fragments, merged into one mesh for one draw call.
bm=bmesh.new()
bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1)
bm.verts.ensure_lookup_table()
base_points=[tuple(v.co) for v in bm.verts]
base_faces=[tuple(v.index for v in f.verts) for f in bm.faces]
bm.free()
vertices,colors,faces=[],[],[]
rock_count=0
for attempt in range(1800):
    if rock_count>=380:
        break
    angle=rng.random()*math.tau
    ri=boundary_radius(angle)
    width=wall_inner-ri
    t=rng.uniform(.1,.95)
    if width<.24:
        continue
    radius=ri+.09+(width-.17)*t
    x,y=radius*math.cos(angle),radius*math.sin(angle)
    # Finer, sparse grit across the apron; a few larger chips toward the wall.
    size=rng.uniform(.012,.035) if rng.random()<.88 else rng.uniform(.035,.055)
    z=ground_height(x,y,t)-.003
    turn=Euler((rng.uniform(-.2,.2),rng.uniform(-.2,.2),rng.random()*math.tau)).to_matrix()
    offset=len(vertices)
    shade=rng.uniform(.60,.96)
    for vx,vy,vz in base_points:
        p=turn @ Vector((vx*size*rng.uniform(.8,1.2),vy*size*rng.uniform(.65,1.2),vz*size*.42))
        vertices.append((x+p.x,y+p.y,z+p.z+size*.27))
        colors.append((shade,shade*.98,shade*.94))
    faces.extend(tuple(offset+i for i in f) for f in base_faces)
    rock_count+=1
rocks=make_mesh('Scattered sandstone grit',vertices,faces,colors,.6,False)

# Editable Blender source includes real PBR materials; GLB geometry shares maps
# with the runtime rather than embedding duplicate image payloads.
for obj,is_ground in [(ground,True),(rocks,False)]:
    mat=bpy.data.materials.new(obj.name)
    mat.use_nodes=True
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    bsdf=nodes.get('Principled BSDF')
    image=nodes.new('ShaderNodeTexImage')
    image.image=bpy.data.images.load(str(OUT/'sandy-gravel-diffuse.jpg' if is_ground else OUT.parent/'tile-edges/sandstone-edge-color.png'),check_existing=True)
    links.new(image.outputs['Color'],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=.95
    obj.data.materials.append(mat)

bpy.ops.object.select_all(action='DESELECT')
for obj in [ground,rocks]:
    obj.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/'arena-terrain.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'terrain-border.glb'),export_format='GLB',use_selection=True,
    export_yup=True,export_texcoords=True,export_normals=True,export_materials='NONE',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_cameras=False,export_lights=False)
for obj in [ground,rocks]:
    obj.data.calc_loop_triangles()
report={'boardRadius':rings,'authoredHexSize':1,'upAxis':'Y','origin':'board center',
    'wallInnerRadius':wall_inner,'surfaceHeightRange':[min(v.co.z for v in ground.data.vertices),max(v.co.z for v in ground.data.vertices)],
    'texturePeriod':period,'boundaryEdges':len(segments),'meshes':2,'pebbles':rock_count,
    'triangles':sum(len(o.data.loop_triangles) for o in [ground,rocks]),
    'source':'https://polyhaven.com/a/sandy_gravel_02','license':'CC0-1.0','author':'Dario Barresi',
    'generator':'tools/arena/build_terrain_border.py'}
(OUT/'manifest.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
