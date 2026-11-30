"""Shared Blender shapes and glTF export for the Willow Valley cast."""
from pathlib import Path
from math import cos, sin, pi, radians
import random
import bpy
from mathutils import Euler, Matrix, Vector

OUT = Path(__file__).resolve().parent
rng = random.Random(24)
bpy.ops.wm.read_factory_settings(use_empty=True)
space = Matrix.Rotation(pi / 2, 3, 'X')
materials = {}


def vec(p):
    return Vector((p[0], -p[2], p[1]))


def material(name, color):
    if name not in materials:
        m = bpy.data.materials.new(name)
        values = [int(color[i:i+2], 16) / 255 for i in (0, 2, 4)]
        m.diffuse_color = tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in values) + (1,)
        m.use_nodes = True
        shader = m.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = m.diffuse_color
        shader.inputs["Roughness"].default_value = .78
        materials[name] = m
    return materials[name]


def pivot(name, pos=(0,0,0), parent=None):
    ob = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    ob.location = vec(pos)
    return ob


def style(ob, name, mat, pos, parent, rot):
    ob.name = name
    ob.parent = parent
    ob.location = vec(pos)
    ob.rotation_euler = (space @ Euler(tuple(radians(a) for a in rot)).to_matrix() @ space.transposed()).to_euler()
    ob.data.materials.append(mat)
    return ob


def oval(name, pos, size, mat, parent=None, rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14)
    ob = style(bpy.context.object, name, mat, pos, parent, rot)
    ob.scale = (size[0],size[2],size[1])
    for poly in ob.data.polygons:
        poly.use_smooth = True
    return ob


def beam(name, a, b, bottom, top, mat, parent=None, sides=16):
    start, end = vec(a), vec(b)
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=bottom, radius2=top, depth=(end-start).length)
    ob = bpy.context.object
    ob.name, ob.parent = name, parent
    ob.location = (start+end)/2
    ob.rotation_euler = (end-start).to_track_quat('Z','Y').to_euler()
    ob.data.materials.append(mat)
    for poly in ob.data.polygons:
        poly.use_smooth = len(poly.vertices) == 4
    return ob


def stroke(name, points, radius, mat, parent=None):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions, curve.resolution_u = '3D', 8
    curve.bevel_depth, curve.bevel_resolution = radius, 3
    spline = curve.splines.new('BEZIER')
    spline.bezier_points.add(len(points)-1)
    for point, p in zip(spline.bezier_points, points):
        point.co = vec(p)
        point.handle_left_type = point.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    ob.data.materials.append(mat)
    return ob


def plate(name, shape, depth, mat, parent, bevel=.02):
    count = len(shape)
    verts = [vec((x,y,z)) for z in (-depth/2,depth/2) for x,y in shape]
    faces = [tuple(reversed(range(count))), tuple(range(count, count*2))]
    faces += [(i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    mesh.materials.append(mat)
    edge = ob.modifiers.new("Soft edges", 'BEVEL')
    edge.width, edge.segments = bevel, 3
    ob.modifiers.new("Normals", 'WEIGHTED_NORMAL')
    return ob


def export_scene(title,slug):
    # Join fixed meshes at each pivot. Retain each material and every animatable pivot.
    for ob in list(bpy.context.scene.objects):
        if ob.type == 'CURVE':
            bpy.ops.object.select_all(action='DESELECT')
            ob.select_set(True)
            bpy.context.view_layer.objects.active=ob
            bpy.ops.object.convert(target='MESH')
    for ob in [obj for obj in bpy.context.scene.objects if obj.type == 'EMPTY']:
        children=[ch for ch in ob.children if ch.type=='MESH']
        if len(children)<2:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for child in children:
            child.select_set(True)
            for mod in list(child.modifiers):
                bpy.context.view_layer.objects.active=child
                bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.context.view_layer.objects.active=children[0]
        bpy.ops.object.join()
        bpy.context.object.name=ob.name+" detail"

    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                area.spaces.active.region_3d.view_rotation=Euler((radians(78),0,radians(-10))).to_quaternion()
                area.spaces.active.region_3d.view_distance=7.4
                area.spaces.active.region_3d.view_location=(0,0,1.1)
                area.spaces.active.shading.color_type='MATERIAL'
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(title+".blend")),compress=True)
    # Keep the groom's authored strand normals as its tips bend.
    bpy.ops.export_scene.gltf(filepath=str(OUT/(slug+".glb")),export_format='GLB',export_yup=True,export_animations=False,export_morph_normal=False)
