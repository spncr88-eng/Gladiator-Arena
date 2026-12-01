"""Model Roman wall architecture, cast laurels and static cloth for the arena.

Blender --background --python tools/arena/build_roman_wall_details.py
Runtime reuses the existing sandstone edge maps; the GLB contains geometry/UVs.
"""
import bpy
import json
import math
import re
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/models/arena/perimeter'
SOURCE = ROOT.parent / 'outputs/roman-wall-details'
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
groups = {}
random.seed(41)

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
    groups.setdefault(group, []).append(obj)

def mesh_part(name, vertices, faces, group, coords=None, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    layer = mesh.uv_layers.new(name='Surface UV')
    for poly in mesh.polygons:
        poly.use_smooth = smooth
        for loop in poly.loop_indices:
            v = mesh.loops[loop].vertex_index
            layer.data[loop].uv = coords[v] if coords else (vertices[v][0]/0.6, vertices[v][2]/0.6)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    groups.setdefault(group, []).append(obj)
    return obj

def panel_point(angle, u, z, depth=0):
    a = angle + u/(inner+0.09)
    radius = inner+0.09-depth
    return (radius*math.cos(a), radius*math.sin(a), z)

def relief_line(name, angle, points, radius, group):
    # Direct tube mesh avoids curve conversion overhead and keeps predictable UVs.
    vertices, coords = [], []
    for i, (x,z,depth) in enumerate(points):
        before, after = points[max(0,i-1)], points[min(len(points)-1,i+1)]
        dx, dz = after[0]-before[0], after[1]-before[1]
        length = math.hypot(dx,dz) or 1
        for j in range(6):
            a = j*math.tau/6
            vertices.append(panel_point(angle,x-dz/length*math.cos(a)*radius,z+dx/length*math.cos(a)*radius,depth+math.sin(a)*radius))
            coords.append((i/4,j/6))
    faces = []
    for i in range(len(points)-1):
        for j in range(6):
            faces.append((i*6+j,i*6+(j+1)%6,(i+1)*6+(j+1)%6,(i+1)*6+j))
    mesh_part(name,vertices,faces,group,coords,True)

def leaf(angle,x,z,direction,length,width,group,depth=0.025):
    # Pointed, slightly convex cast leaf, with a small raised central vein.
    outline = [(0,0),(-.7,.2),(-1,.45),(-.8,.7),(0,1),(.8,.7),(1,.45),(.7,.2)]
    vertices = []
    for u,v in outline:
        lx, lz = u*width, (v-.5)*length
        vertices.append(panel_point(angle,x+lx*math.cos(direction)-lz*math.sin(direction),z+lx*math.sin(direction)+lz*math.cos(direction),depth))
    ridge = min(.012, length*.08)
    vertices.append(panel_point(angle,x,z,depth+ridge))
    faces = [(i,(i+1)%8,8) for i in range(8)]
    faces.append(tuple(reversed(range(8))))
    mesh_part('Cast laurel leaf',vertices,faces,group,smooth=True)
    points = []
    for t in [-.32,0,.32]:
        points.append((x-math.sin(direction)*length*t,z+math.cos(direction)*length*t,depth+ridge+.002))
    relief_line('Leaf vein',angle,points,0.0025,group)

def wreath(angle, center_z, radius, group, depth=0.028):
    for side in [-1,1]:
        points = []
        for j in range(17):
            t = -.5*math.pi+j*math.pi/16
            points.append((side*math.cos(t)*radius,center_z+math.sin(t)*radius,depth))
        relief_line('Laurel stem',angle,points,0.006,group)
        for j in range(10):
            t = -.43*math.pi+j*.85*math.pi/9
            x,z = side*math.cos(t)*radius,center_z+math.sin(t)*radius
            direction = side*(t-.4)
            leaf(angle,x,z,direction,radius*.50,radius*.085,group,depth+0.003)

def badge(angle, group):
    # Thin bronze backing and rim, following the wall curvature.
    radius, z = .265,.60
    vertices = [panel_point(angle,0,z,.105)]
    vertices += [panel_point(angle,math.cos(j*math.tau/48)*radius,z+math.sin(j*math.tau/48)*radius,.105) for j in range(48)]
    mesh_part('Recessed bronze medallion',vertices,[(0,j+1,(j+1)%48+1) for j in range(48)],group)
    points = [(math.cos(j*math.tau/64)*radius,z+math.sin(j*math.tau/64)*radius,.117) for j in range(65)]
    relief_line('Medallion raised rim',angle,points,.012,group)
    wreath(angle,z,.185,group,.123)
    for side in [-1,1]:
        stem = [(side*(.34+i*.075),.57+.04*math.sin(i/14*math.pi),.023) for i in range(15)]
        relief_line('Swept laurel branch',angle,stem,.008,group)
        for j in range(13):
            x = side*(.39+j*.076)
            z = .57+.04*math.sin(j/13*math.pi)
            leaf(angle,x,z+.055,side*.65,.17,.035,group)
            leaf(angle,x,z-.04,side*2.2,.135,.028,group)

def cloth_point(angle,x,t):
    # Static cloth drapes over the cap and hangs clear of the floor.
    z = .90 - .66*t
    depth = .11 + .013*math.sin(x*30+1.1)*math.sin(t*math.pi*.85) + .008*math.sin(t*7+x*8)
    z += .012*math.cos(x*17)*t
    return panel_point(angle,x,z,depth)

def banner(angle, cloth_group, gold_group):
    nx, nz, width = 24,32,.68
    vertices,coords = [],[]
    for j in range(nz+1):
        for i in range(nx+1):
            x,t = (i/nx-.5)*width,j/nz
            vertices.append(cloth_point(angle,x,t))
            coords.append((i/nx,j/nz))
    faces=[]
    for j in range(nz):
        for i in range(nx):
            a=j*(nx+1)+i
            # Inner-facing winding.
            faces.append((a,a+nx+1,a+nx+2,a+1))
    mesh_part('Draped crimson banner',vertices,faces,cloth_group,coords,True)
    # Cloth folds back across the coping instead of disappearing into the stone.
    top, top_uv = [], []
    for j in range(5):
        for i in range(nx+1):
            x=(i/nx-.5)*width
            front=cloth_point(angle,x,0)
            r=math.hypot(front[0],front[1])*(1-j/4)+(outer-.02)*j/4
            a=angle+x/(inner+.09)
            top.append((r*math.cos(a),r*math.sin(a),.90+.004*math.sin(x*30)*math.sin(j/4*math.pi)))
            top_uv.append((i/nx,-j/8))
    mesh_part('Banner folded over coping',top,[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(4) for i in range(nx)],cloth_group,top_uv,True)
    # Thin sewn gold borders follow the actual folds rather than floating flat.
    for edge in [-1,1]:
        strip=[]
        for j in range(nz+1):
            for dx in [-.007,.007]:
                p=cloth_point(angle,edge*(width/2-.035)+dx,j/nz)
                strip.append((p[0]*.9998,p[1]*.9998,p[2]))
        mesh_part('Banner gold selvedge',strip,[(j*2,j*2+2,j*2+3,j*2+1) for j in range(nz)],gold_group)
    wreath(angle,.58,.125,gold_group,.135)
    for i in range(19):
        x=(i/18-.5)*.62
        relief_line('Banner fringe',angle,[(x,.255,.123),(x+.003,.21,.124)],.004,gold_group)
    relief_line('Banner lower braid',angle,[((i/24-.5)*.66,.258,.126) for i in range(25)],.009,gold_group)

# Sixteen bays, grouped into eight removable upper-wall sections. The original
# low foundation remains a separate unchanged asset beneath these details.
for bay in range(16):
    sector=bay//2
    stone, plaster, gold = f'Stone_S{sector}',f'Plaster_S{sector}',f'Gold_S{sector}'
    mid=bay*math.tau/16
    a0,a1=mid-math.pi/16,mid+math.pi/16
    arc('Stone wall core',inner+.13,outer-.035,.34,.79,a0,a1,stone,.012)
    # Recessed terracotta plaster on both faces, contained by stone framing.
    arc('Inner red panel',inner+.085,inner+.14,.39,.735,a0+.025,a1-.025,plaster,.004)
    arc('Outer red panel',outer-.04,outer-.015,.39,.735,a0+.025,a1-.025,plaster,.004)
    arc('Lower moulding',inner+.035,outer+.005,.34,.40,a0,a1,stone,.009)
    arc('Upper moulding',inner+.035,outer+.005,.735,.80,a0,a1,stone,.009)
    for block in range(4):
        start=a0+(a1-a0)*block/4+.001
        end=a0+(a1-a0)*(block+1)/4-.001
        arc('Worn coping',inner+.005,outer+.025,.80,.88+random.uniform(-.004,.004),start,end,stone,random.uniform(.011,.017))
    # Projecting pier and recessed central stone tablet.
    arc('Pier shaft',inner+.025,outer+.02,.34,.875,a0-.022,a0+.022,stone,.012)
    arc('Pier tablet',inner+.012,inner+.03,.43,.745,a0-.014,a0+.014,stone,.007)
    arc('Pier capital',inner,outer+.045,.875,.94,a0-.028,a0+.028,stone,.012)
    if bay in [2,6,10,14]:
        badge(mid,gold)
    if bay in [4,8]:
        banner(mid,f'Fabric_S{sector}',gold)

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
    mat.diffuse_color = ((0.16,0.025,0.012,1) if name.startswith(('Plaster','Fabric')) else (0.48,0.30,0.10,1) if name.startswith('Gold') else (0.43,0.28,0.13,1))
    obj.data.materials.append(mat)
    objects.append(obj)

bpy.ops.object.select_all(action='DESELECT')
for obj in objects:
    obj.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE / 'roman-wall-details.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT / 'roman-wall-details.glb'), export_format='GLB',
    use_selection=True, export_yup=True, export_texcoords=True, export_normals=True,
    export_tangents=True, export_materials='NONE', export_cameras=False, export_lights=False)
for obj in objects:
    obj.data.calc_loop_triangles()
report = {
    'boardRadius': rings, 'authoredHexSize': 1, 'gameHexSizeAtBuild': size,
    'tileCornerExtent': extent, 'innerRadius': inner, 'outerRadius': outer,
    'height': 0.94, 'clearance': 0.16, 'textureRepeatWorldUnits': 0.6,
    'meshCount': len(objects), 'triangles': sum(len(o.data.loop_triangles) for o in objects),
    'upAxis': 'Y', 'origin': 'board center, bottom at Y=0',
    'materials': 'Existing sandstone edge maps, original Blender red_plaster and bronze bakes; no paid assets',
    'role': 'Roman wall detailing above preserved circular foundation; decorative only, no gameplay collision or raycasts',
    'bays': 16, 'upperSections': 8, 'banners': 2, 'laurelMedallions': 4,
    'generator': 'tools/arena/build_roman_wall_details.py',
}
(OUT / 'details-manifest.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
