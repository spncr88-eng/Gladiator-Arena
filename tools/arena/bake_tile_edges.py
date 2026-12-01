"""Bake original procedural sandstone for tile edges; approved top artwork is not used or edited.
Run: blender --background --python tools/arena/bake_tile_edges.py
"""
import bpy
import math
from pathlib import Path

destination = Path(__file__).resolve().parents[2] / 'public/models/arena/tile-edges'
destination.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.mesh.primitive_plane_add(size=2)
sample = bpy.context.object
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 16
scene.render.bake.use_pass_direct = False
scene.render.bake.use_pass_indirect = False
scene.render.bake.use_pass_color = True
scene.render.bake.margin = 0
mat = bpy.data.materials.new('Cut sandstone edge - procedural')
mat.use_nodes = True
sample.data.materials.append(mat)
nodes, links = mat.node_tree.nodes, mat.node_tree.links
shader = nodes.get('Principled BSDF')
uv = nodes.new('ShaderNodeTexCoord')
separate = nodes.new('ShaderNodeSeparateXYZ')
links.new(uv.outputs['UV'], separate.inputs[0])

# Embed UV on a 4D torus so all three maps repeat without a seam.
components = []
for axis in ['X', 'Y']:
    angle = nodes.new('ShaderNodeMath')
    angle.operation = 'MULTIPLY'
    angle.inputs[1].default_value = math.tau
    links.new(separate.outputs[axis], angle.inputs[0])
    for operation in ['COSINE', 'SINE']:
        node = nodes.new('ShaderNodeMath')
        node.operation = operation
        links.new(angle.outputs[0], node.inputs[0])
        components.append(node.outputs[0])
vector = nodes.new('ShaderNodeCombineXYZ')
for i in range(3):
    links.new(components[i], vector.inputs[i])

def noise(scale, detail):
    node = nodes.new('ShaderNodeTexNoise')
    node.noise_dimensions = '4D'
    node.inputs['Scale'].default_value = scale
    node.inputs['Detail'].default_value = detail
    links.new(vector.outputs[0], node.inputs['Vector'])
    links.new(components[3], node.inputs['W'])
    return node

coarse = noise(3.5, 4)
grain = noise(40, 2)
color = nodes.new('ShaderNodeValToRGB')
color.color_ramp.elements[0].position = 0.22
color.color_ramp.elements[0].color = (0.24, 0.125, 0.048, 1)
color.color_ramp.elements[1].position = 0.78
color.color_ramp.elements[1].color = (0.48, 0.31, 0.145, 1)
links.new(coarse.outputs['Fac'], color.inputs[0])
links.new(color.outputs[0], shader.inputs['Base Color'])
rough = nodes.new('ShaderNodeMapRange')
rough.inputs['To Min'].default_value = 0.72
rough.inputs['To Max'].default_value = 0.96
links.new(grain.outputs['Fac'], rough.inputs['Value'])
links.new(rough.outputs[0], shader.inputs['Roughness'])
relief = nodes.new('ShaderNodeBump')
relief.inputs['Strength'].default_value = 0.6
relief.inputs['Distance'].default_value = 0.016
links.new(coarse.outputs['Fac'], relief.inputs['Height'])
micro = nodes.new('ShaderNodeBump')
micro.inputs['Strength'].default_value = 0.35
micro.inputs['Distance'].default_value = 0.006
links.new(grain.outputs['Fac'], micro.inputs['Height'])
links.new(relief.outputs['Normal'], micro.inputs['Normal'])
links.new(micro.outputs['Normal'], shader.inputs['Normal'])
for channel, bake_type in [('color','DIFFUSE'),('normal','NORMAL'),('roughness','ROUGHNESS')]:
    image = bpy.data.images.new('sandstone-edge-' + channel, width=1024, height=1024, alpha=False)
    image.colorspace_settings.name = 'sRGB' if channel == 'color' else 'Non-Color'
    target = nodes.new('ShaderNodeTexImage')
    target.image = image
    nodes.active = target
    bpy.ops.object.bake(type=bake_type)
    image.filepath_raw = str(destination / ('sandstone-edge-' + channel + '.png'))
    image.file_format = 'PNG'
    image.save()
    nodes.remove(target)
print('Baked three 1024px edge maps to', destination)
