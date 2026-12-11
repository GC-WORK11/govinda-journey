import bpy
import json
import math
import os
import random
from mathutils import Vector

random.seed(19)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT_DIR = os.path.join(ROOT, 'public', 'models', 'v6')
PREVIEW_DIR = os.path.join(OUT_DIR, 'previews')
GLB_PATH = os.path.join(OUT_DIR, 'clay-story-kit.glb')
MANIFEST_PATH = os.path.join(OUT_DIR, 'clay-story-kit.manifest.json')
os.makedirs(PREVIEW_DIR, exist_ok=True)

C = {
    'cream': '#f3e9da', 'paper': '#fbf6ee', 'sand': '#e8d6b8',
    'terracotta': '#d9825b', 'brick': '#b5654a', 'leaf': '#8fb36b',
    'leafDark': '#6f9a55', 'moss': '#a7bd80', 'earth': '#b48a63',
    'earthDark': '#8a6748', 'stone': '#c9bfb0', 'stoneLight': '#ddd5c6',
    'wood': '#a87a52', 'woodLight': '#c99c6e', 'water': '#8fc1c9',
    'waterLight': '#b8dade', 'sky': '#cfe3e8', 'ink': '#3b3330',
    'claySkin': '#d9a176', 'claySkinLight': '#e6b98d', 'amber': '#d7a84f'
}


def hex_rgba(h):
    h = h.lstrip('#')
    def linear(channel):
        c = int(channel, 16) / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(linear(h[i:i+2]) for i in (0, 2, 4)) + (1.0,)


def reset_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        pass


def material(name, color, roughness=0.92):
    m = bpy.data.materials.new(name)
    m.diffuse_color = hex_rgba(color)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = hex_rgba(color)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = 0.0
    return m


MATS = {
    'Clay_Cream': material('Clay_Cream', C['cream']),
    'Clay_Paper': material('Clay_Paper', C['paper'], 0.96),
    'Clay_Sand': material('Clay_Sand', C['sand']),
    'Clay_Terracotta': material('Clay_Terracotta', C['terracotta']),
    'Clay_Brick': material('Clay_Brick', C['brick']),
    'Clay_Leaf': material('Clay_Leaf', C['leaf']),
    'Clay_LeafDark': material('Clay_LeafDark', C['leafDark']),
    'Clay_Moss': material('Clay_Moss', C['moss']),
    'Clay_Earth': material('Clay_Earth', C['earth']),
    'Clay_EarthDark': material('Clay_EarthDark', C['earthDark']),
    'Clay_Stone': material('Clay_Stone', C['stone']),
    'Clay_StoneLight': material('Clay_StoneLight', C['stoneLight']),
    'Clay_Wood': material('Clay_Wood', C['wood']),
    'Clay_WoodLight': material('Clay_WoodLight', C['woodLight']),
    'Clay_Water': material('Clay_Water', C['water']),
    'Clay_Sky': material('Clay_Sky', C['sky']),
    'Clay_Ink': material('Clay_Ink', C['ink'], 0.88),
    'Clay_SignSkin': material('Clay_SignSkin', C['claySkin']),
    'Clay_SignSkinLight': material('Clay_SignSkinLight', C['claySkinLight']),
    'Clay_Amber': material('Clay_Amber', C['amber']),
}


def parent(obj, root):
    obj.parent = root
    return obj


def smooth(obj):
    if hasattr(obj.data, 'polygons'):
        for p in obj.data.polygons:
            p.use_smooth = True


def rounded_box(name, loc, dims, mat, bevel=0.06, rot=(0, 0, 0), root=None, segments=2):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = (dims[0] / 2, dims[1] / 2, dims[2] / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = o.modifiers.new('soft hand-rounded edges', 'BEVEL')
        mod.width = min(bevel, min(dims) * 0.45)
        mod.segments = segments
        mod.limit_method = 'ANGLE'
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
    smooth(o)
    o.data.materials.append(mat)
    if root:
        parent(o, root)
    return o


def uv_blob(name, loc, scale, mat, root=None, segments=14, rings=10, wobble=0.035, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for v in o.data.vertices:
        n = v.co.normalized() if v.co.length else Vector((0, 0, 1))
        k = 1.0 + wobble * math.sin(v.co.x * 8.1 + v.co.y * 5.3 + v.co.z * 6.7)
        k += wobble * 0.35 * math.sin(v.co.z * 17.0 + v.co.x * 3.0)
        v.co.x *= k
        v.co.y *= k
        v.co.z *= k
    smooth(o)
    o.data.materials.append(mat)
    if root:
        parent(o, root)
    return o


def cylinder_between(name, a, b, r1, r2, mat, root=None, vertices=10):
    a, b = Vector(a), Vector(b)
    vec = b - a
    length = vec.length
    mid = (a + b) * 0.5
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=r1, radius2=r2, depth=length, location=mid)
    o = bpy.context.object
    o.name = name
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = vec.to_track_quat('Z', 'Y')
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth(o)
    o.data.materials.append(mat)
    if root:
        parent(o, root)
    return o


def cylinder(name, loc, radius, depth, mat, root=None, vertices=12, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    smooth(o)
    o.data.materials.append(mat)
    if root:
        parent(o, root)
    return o


def sphere_joint(name, loc, radius, mat, root=None, scale=(1, 1, 1), segments=12, rings=8):
    return uv_blob(name, loc, (radius * scale[0], radius * scale[1], radius * scale[2]), mat, root, segments, rings, 0.018)


def torus(name, loc, major_radius, minor_radius, mat, root=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major_radius, minor_radius=minor_radius, major_segments=18, minor_segments=6, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    smooth(o)
    o.data.materials.append(mat)
    if root:
        parent(o, root)
    return o


def tube_curve(name, points, radius, mat, root=None, resolution=2, cyclic=False):
    control = [Vector(p) for p in points]
    dense = []
    if len(control) > 2 and not cyclic:
        extended = [control[0]] + control + [control[-1]]
        samples = max(8, resolution * 4)
        for i in range(1, len(extended) - 2):
            p0, p1, p2, p3 = extended[i - 1], extended[i], extended[i + 1], extended[i + 2]
            for j in range(samples):
                t = j / samples
                t2, t3 = t * t, t * t * t
                dense.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
        dense.append(control[-1])
    else:
        dense = control
    cu = bpy.data.curves.new(name + '_curve', 'CURVE')
    cu.dimensions = '3D'
    cu.resolution_u = max(3, resolution)
    cu.bevel_depth = radius
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    sp.points.add(len(dense) - 1)
    for bp, co in zip(sp.points, dense):
        bp.co = (co.x, co.y, co.z, 1.0)
    sp.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.object
    obj.name = name
    smooth(obj)
    obj.select_set(False)
    if root:
        parent(obj, root)
    return obj


def make_root(name, x):
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    root.empty_display_type = 'CUBE'
    root.empty_display_size = 0.25
    root.location.x = x
    return root


def add_finger(root, prefix, base, pts, radii, mat):
    joints = [Vector(base)] + [Vector(p) for p in pts]
    cu = bpy.data.curves.new(prefix + '_curve', 'CURVE')
    cu.dimensions = '3D'
    cu.resolution_u = 3
    cu.bevel_depth = radii[0]
    cu.bevel_resolution = 3
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(joints) - 1)
    for i, (bp, co) in enumerate(zip(sp.bezier_points, joints)):
        bp.co = co
        bp.handle_left_type = 'AUTO'
        bp.handle_right_type = 'AUTO'
        bp.radius = radii[min(i, len(radii) - 1)] / radii[0]
    obj = bpy.data.objects.new(prefix + '_continuous_clay_finger', cu)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.object
    obj.name = prefix + '_continuous_clay_finger'
    smooth(obj)
    obj.select_set(False)
    parent(obj, root)
    sphere_joint(f'{prefix}_soft_tip', joints[-1], radii[-1] * 1.08, mat, root, scale=(0.92, 0.92, 1.08))


def build_hand_sign():
    root = make_root('Asset_HandSign', 0.0)
    rounded_box('HandSign_plinth', (0, 0, 0.11), (0.98, 0.72, 0.22), MATS['Clay_Terracotta'], 0.1, root=root)
    rounded_box('HandSign_plinth_top', (0, 0, 0.245), (0.78, 0.54, 0.09), MATS['Clay_Sand'], 0.055, root=root)
    cylinder_between('HandSign_wrist', (0, 0, 0.28), (0.02, 0.0, 0.72), 0.18, 0.22, MATS['Clay_SignSkin'], root, 12)
    uv_blob('HandSign_palm', (0.02, -0.005, 1.05), (0.38, 0.18, 0.48), MATS['Clay_SignSkin'], root, 18, 12, 0.045, rot=(0.05, 0.0, -0.05))
    finger_data = [
        ('HandSign_index', (-0.22, -0.01, 1.39), [(-0.34, -0.02, 1.66), (-0.39, -0.025, 1.92), (-0.38, -0.03, 2.13)], [0.105, 0.092, 0.074, 0.062]),
        ('HandSign_middle', (-0.06, 0.0, 1.46), [(-0.08, -0.01, 1.78), (-0.06, -0.015, 2.07), (-0.02, -0.02, 2.29)], [0.11, 0.096, 0.078, 0.064]),
        ('HandSign_ring', (0.11, 0.0, 1.43), [(0.18, -0.005, 1.71), (0.25, -0.01, 1.94), (0.34, -0.015, 2.08)], [0.104, 0.089, 0.071, 0.059]),
        ('HandSign_little', (0.27, 0.01, 1.33), [(0.39, 0.0, 1.52), (0.49, -0.005, 1.66), (0.57, -0.01, 1.74)], [0.086, 0.073, 0.059, 0.049]),
    ]
    for args in finger_data:
        add_finger(root, *args, MATS['Clay_SignSkin'])
    add_finger(root, 'HandSign_thumb', (-0.30, -0.01, 0.98), [(-0.51, -0.02, 1.08), (-0.66, -0.03, 1.25), (-0.73, -0.035, 1.42)], [0.12, 0.105, 0.086, 0.071], MATS['Clay_SignSkinLight'])
    palm_lines = [
        [(-0.19, -0.174, 1.22), (-0.06, -0.19, 1.12), (0.11, -0.178, 1.06)],
        [(-0.14, -0.178, 0.94), (-0.01, -0.193, 1.01), (0.16, -0.174, 1.14)],
        [(-0.22, -0.162, 1.10), (-0.12, -0.184, 1.02), (-0.02, -0.19, 0.91)],
    ]
    for i, pts in enumerate(palm_lines):
        tube_curve(f'HandSign_palm_line_{i+1}', pts, 0.012, MATS['Clay_Brick'], root)
    for i, (x, z, s) in enumerate([(-0.28, 1.2, 0.028), (0.24, 0.91, 0.023), (0.08, 1.34, 0.018)]):
        uv_blob(f'HandSign_clay_dimple_{i+1}', (x, -0.176, z), (s, s * 0.23, s), MATS['Clay_SignSkinLight'], root, 10, 6, 0.02)
    return root


def build_compute_rack():
    root = make_root('Asset_ComputeRack', 3.2)
    rounded_box('ComputeRack_base', (0, 0, 0.09), (1.35, 0.78, 0.18), MATS['Clay_EarthDark'], 0.06, root=root)
    for x in (-0.58, 0.58):
        rounded_box(f'ComputeRack_post_{x:+.2f}', (x, 0, 0.84), (0.12, 0.14, 1.55), MATS['Clay_Wood'], 0.035, root=root)
    for z in (0.25, 0.84, 1.43):
        rounded_box(f'ComputeRack_rail_{z:.2f}', (0, 0, z), (1.23, 0.13, 0.11), MATS['Clay_WoodLight'], 0.035, root=root)
    positions = [(-0.29, -0.06, 0.50), (0.29, -0.055, 0.50), (-0.29, -0.06, 1.08), (0.29, -0.055, 1.08)]
    colors = [MATS['Clay_Cream'], MATS['Clay_Sand'], MATS['Clay_StoneLight'], MATS['Clay_Cream']]
    for i, (x, y, z) in enumerate(positions):
        rounded_box(f'ComputeRack_machine_{i+1}', (x, y, z), (0.48, 0.54, 0.38), colors[i], 0.055, rot=(0, 0, (i - 1.5) * 0.012), root=root)
        rounded_box(f'ComputeRack_machine_{i+1}_face', (x, -0.342, z), (0.39, 0.035, 0.27), MATS['Clay_Stone'], 0.018, root=root)
        for k in range(3):
            rounded_box(f'ComputeRack_machine_{i+1}_vent_{k+1}', (x - 0.09 + k * 0.07, -0.365, z + 0.055), (0.035, 0.012, 0.09), MATS['Clay_Ink'], 0.006, root=root, segments=1)
        ledmat = MATS['Clay_Leaf'] if i % 2 == 0 else MATS['Clay_Amber']
        uv_blob(f'ComputeRack_machine_{i+1}_status_seed', (x + 0.145, -0.374, z - 0.065), (0.028, 0.012, 0.028), ledmat, root, 8, 6, 0.01)
        cylinder(f'ComputeRack_machine_{i+1}_port', (x + 0.135, -0.371, z + 0.07), 0.025, 0.018, MATS['Clay_Ink'], root, 10, rot=(math.pi/2, 0, 0))
    cables = [
        ('ComputeRack_cable_terracotta_main', [(-0.30, -0.39, 0.50), (-0.55, -0.50, 0.66), (-0.57, -0.51, 0.91), (-0.29, -0.39, 1.07)], MATS['Clay_Terracotta']),
        ('ComputeRack_cable_leaf_side_arc', [(0.29, -0.39, 0.52), (0.55, -0.51, 0.69), (0.57, -0.52, 0.92), (0.29, -0.39, 1.06)], MATS['Clay_LeafDark']),
        ('ComputeRack_cable_ink_lower_arc', [(-0.29, -0.40, 0.44), (-0.12, -0.51, 0.35), (0.12, -0.51, 0.35), (0.29, -0.40, 0.44)], MATS['Clay_Ink']),
        ('ComputeRack_cable_sand_upper_arc', [(-0.29, -0.40, 1.13), (-0.12, -0.50, 1.23), (0.12, -0.50, 1.23), (0.29, -0.40, 1.13)], MATS['Clay_Sand']),
    ]
    for name, pts, mat in cables:
        tube_curve(name, pts, 0.025, mat, root)
    for i, z in enumerate((0.18, 1.55)):
        cylinder(f'ComputeRack_pegged_cap_{i+1}', (-0.58, -0.08, z), 0.075, 0.04, MATS['Clay_Terracotta'], root, 12, rot=(math.pi/2, 0, 0))
    return root


def build_air_sensor():
    root = make_root('Asset_AirSensor', 6.0)
    rounded_box('AirSensor_foot', (0, 0, 0.08), (0.55, 0.48, 0.16), MATS['Clay_Stone'], 0.055, root=root)
    cylinder('AirSensor_pole', (0, 0, 0.75), 0.055, 1.35, MATS['Clay_EarthDark'], root, 12)
    cylinder('AirSensor_pole_cap', (0, 0, 1.44), 0.08, 0.06, MATS['Clay_Terracotta'], root, 12)
    rounded_box('AirSensor_housing', (0, -0.025, 1.66), (0.54, 0.36, 0.55), MATS['Clay_Cream'], 0.075, rot=(0.025, -0.02, 0.01), root=root)
    rounded_box('AirSensor_housing_lid', (0, -0.02, 1.96), (0.64, 0.43, 0.12), MATS['Clay_Terracotta'], 0.045, rot=(0.0, 0.0, -0.025), root=root)
    rounded_box('AirSensor_solar_seed', (0.08, -0.025, 2.045), (0.34, 0.24, 0.035), MATS['Clay_Water'], 0.018, rot=(0, 0, -0.025), root=root, segments=1)
    for i in range(4):
        rounded_box(f'AirSensor_vent_slit_{i+1}', (-0.15 + i * 0.1, -0.214, 1.61), (0.045, 0.018, 0.19), MATS['Clay_Ink'], 0.009, root=root, segments=1)
    uv_blob('AirSensor_sensor_eye', (0.19, -0.222, 1.79), (0.055, 0.018, 0.055), MATS['Clay_LeafDark'], root, 10, 6, 0.012)
    cylinder('AirSensor_antenna_stem', (-0.2, 0, 2.18), 0.018, 0.34, MATS['Clay_Ink'], root, 8, rot=(0.18, 0.0, -0.12))
    sphere_joint('AirSensor_antenna_tip', (-0.24, 0.0, 2.34), 0.045, MATS['Clay_Terracotta'], root)
    tube_curve('AirSensor_cable_drop', [(0.22, 0.06, 1.55), (0.31, 0.12, 1.28), (0.19, 0.09, 1.02), (0.08, 0.04, 0.91)], 0.018, MATS['Clay_Ink'], root)
    weather = [(-0.19, -0.226, 1.82, 0.055, MATS['Clay_Sand']), (0.19, -0.226, 1.53, 0.044, MATS['Clay_Moss']), (-0.04, -0.228, 1.91, 0.036, MATS['Clay_Brick']), (0.08, -0.229, 1.71, 0.027, MATS['Clay_Earth'])]
    for i, (x, y, z, s, mat) in enumerate(weather):
        uv_blob(f'AirSensor_weathered_patch_{i+1}', (x, y, z), (s, s * 0.18, s * 0.65), mat, root, 9, 6, 0.04)
    rounded_box('AirSensor_tiny_leaf', (0.16, 0.08, 0.23), (0.18, 0.05, 0.08), MATS['Clay_Leaf'], 0.035, rot=(0.2, 0.0, -0.4), root=root)
    return root


def ink_marks_on_card(root, prefix, center, angle, z, width, height, count=3):
    cx, cy = center
    ca, sa = math.cos(angle), math.sin(angle)
    for row in range(count):
        local_y = -height * 0.24 + row * height * 0.18
        length = width * (0.52 + 0.12 * ((row + 1) % 2))
        x0 = -length * 0.5
        pts = []
        for j in range(4):
            lx = x0 + length * j / 3
            ly = local_y + math.sin(j * 1.7 + row) * height * 0.018
            wx = cx + lx * ca - ly * sa
            wy = cy + lx * sa + ly * ca
            pts.append((wx, wy, z))
        tube_curve(f'{prefix}_ink_line_{row+1}', pts, 0.0065, MATS['Clay_Ink'], root, resolution=1)


def build_evidence_desk():
    root = make_root('Asset_EvidenceDesk', 8.8)
    rounded_box('EvidenceDesk_tabletop', (0, 0, 0.76), (1.55, 0.92, 0.16), MATS['Clay_Wood'], 0.07, root=root)
    rounded_box('EvidenceDesk_front_lip', (0, -0.48, 0.67), (1.45, 0.09, 0.18), MATS['Clay_WoodLight'], 0.035, root=root)
    for i, (x, y) in enumerate([(-0.62, -0.32), (0.62, -0.32), (-0.62, 0.32), (0.62, 0.32)]):
        cylinder_between(f'EvidenceDesk_leg_{i+1}', (x, y, 0.08), (x * 0.92, y * 0.92, 0.70), 0.055, 0.07, MATS['Clay_EarthDark'], root, 10)
    cards = [(-0.38, -0.12, -0.16), (0.18, -0.19, 0.11), (0.40, 0.18, -0.08)]
    for i, (x, y, ang) in enumerate(cards):
        rounded_box(f'EvidenceDesk_paper_card_{i+1}', (x, y, 0.855 + i * 0.004), (0.48, 0.31, 0.025), MATS['Clay_Paper'], 0.018, rot=(0, 0, ang), root=root, segments=1)
        ink_marks_on_card(root, f'EvidenceDesk_card_{i+1}', (x, y), ang, 0.874 + i * 0.004, 0.48, 0.31, 3)
    cylinder_between('EvidenceDesk_pencil_body', (-0.13, 0.27, 0.89), (0.27, 0.34, 0.89), 0.025, 0.025, MATS['Clay_Terracotta'], root, 8)
    cylinder_between('EvidenceDesk_pencil_tip', (0.27, 0.34, 0.89), (0.35, 0.355, 0.89), 0.025, 0.003, MATS['Clay_Ink'], root, 8)
    cylinder('EvidenceDesk_cup', (-0.59, 0.21, 0.96), 0.105, 0.23, MATS['Clay_Cream'], root, 14)
    cylinder('EvidenceDesk_cup_tea', (-0.59, 0.21, 1.082), 0.082, 0.012, MATS['Clay_Earth'], root, 14)
    tube_curve('EvidenceDesk_cup_handle', [(-0.49, 0.21, 1.02), (-0.42, 0.21, 0.98), (-0.49, 0.21, 0.91)], 0.018, MATS['Clay_Cream'], root)
    rounded_box('EvidenceDesk_evidence_rail', (0.0, 0.43, 1.28), (1.26, 0.09, 0.68), MATS['Clay_Sand'], 0.045, rot=(math.radians(-5), 0, 0), root=root)
    rail_cards = [(-0.38, 0.375, 1.34, -0.07), (0.02, 0.365, 1.47, 0.05), (0.38, 0.375, 1.29, 0.10)]
    pin_positions = []
    for i, (x, y, z, ang) in enumerate(rail_cards):
        rounded_box(f'EvidenceDesk_rail_card_{i+1}', (x, y, z), (0.30, 0.022, 0.22), MATS['Clay_Paper'], 0.014, rot=(math.radians(-5), 0, ang), root=root, segments=1)
        pin_positions.append((x, y - 0.018, z + 0.08))
        sphere_joint(f'EvidenceDesk_pin_{i+1}', pin_positions[-1], 0.027, MATS['Clay_Terracotta'], root, scale=(1, 0.45, 1), segments=9, rings=6)
        for row in range(2):
            zline = z - 0.035 - row * 0.045
            tube_curve(f'EvidenceDesk_rail_card_{i+1}_ink_{row+1}', [(x - 0.09, y - 0.018, zline), (x + 0.01, y - 0.020, zline + 0.008), (x + 0.09, y - 0.018, zline)], 0.0055, MATS['Clay_Ink'], root, resolution=1)
    tube_curve('EvidenceDesk_thread_one', [pin_positions[0], (-0.18, 0.34, 1.52), pin_positions[1]], 0.008, MATS['Clay_Brick'], root)
    tube_curve('EvidenceDesk_thread_two', [pin_positions[1], (0.23, 0.34, 1.48), pin_positions[2]], 0.008, MATS['Clay_Brick'], root)
    cylinder('EvidenceDesk_magnifier_lens', (-0.18, -0.34, 0.895), 0.092, 0.014, MATS['Clay_Water'], root, 18)
    torus('EvidenceDesk_magnifier_rim', (-0.18, -0.34, 0.905), 0.094, 0.014, MATS['Clay_Ink'], root)
    cylinder_between('EvidenceDesk_magnifier_handle', (-0.095, -0.34, 0.895), (0.12, -0.37, 0.875), 0.022, 0.027, MATS['Clay_Ink'], root, 8)
    return root


def build_classroom_horizon():
    root = make_root('Asset_ClassroomHorizon', 12.1)
    rounded_box('ClassroomHorizon_floor_step', (0, -0.08, 0.08), (2.25, 0.86, 0.16), MATS['Clay_StoneLight'], 0.055, root=root)
    rounded_box('ClassroomHorizon_back_sky', (0, 0.28, 1.29), (1.75, 0.08, 1.84), MATS['Clay_Sky'], 0.035, root=root)
    rounded_box('ClassroomHorizon_horizon_leaf', (0, 0.225, 0.92), (1.72, 0.045, 0.25), MATS['Clay_Leaf'], 0.02, root=root, segments=1)
    rounded_box('ClassroomHorizon_horizon_sand', (0, 0.218, 0.72), (1.72, 0.045, 0.18), MATS['Clay_Sand'], 0.018, root=root, segments=1)
    uv_blob('ClassroomHorizon_small_sun', (-0.47, 0.17, 1.72), (0.13, 0.035, 0.13), MATS['Clay_Amber'], root, 14, 8, 0.015)
    rounded_box('ClassroomHorizon_left_wall', (-0.91, 0, 1.10), (0.34, 0.34, 2.05), MATS['Clay_Cream'], 0.06, root=root)
    rounded_box('ClassroomHorizon_right_wall', (0.91, 0, 1.10), (0.34, 0.34, 2.05), MATS['Clay_Cream'], 0.06, root=root)
    rounded_box('ClassroomHorizon_lintel', (0, 0, 2.06), (2.12, 0.36, 0.30), MATS['Clay_Cream'], 0.065, root=root)
    rounded_box('ClassroomHorizon_threshold', (-0.32, -0.01, 0.28), (1.02, 0.38, 0.20), MATS['Clay_Terracotta'], 0.045, root=root)
    rounded_box('ClassroomHorizon_window_sill', (0.55, -0.01, 0.88), (0.62, 0.37, 0.16), MATS['Clay_Terracotta'], 0.04, root=root)
    rounded_box('ClassroomHorizon_window_top', (0.55, -0.01, 1.77), (0.68, 0.35, 0.16), MATS['Clay_Cream'], 0.04, root=root)
    for x in (0.25, 0.85):
        rounded_box(f'ClassroomHorizon_window_side_{x:.2f}', (x, -0.01, 1.33), (0.11, 0.35, 0.82), MATS['Clay_Cream'], 0.032, root=root)
    rounded_box('ClassroomHorizon_window_mullion_v', (0.55, -0.035, 1.33), (0.055, 0.29, 0.72), MATS['Clay_WoodLight'], 0.018, root=root)
    rounded_box('ClassroomHorizon_window_mullion_h', (0.55, -0.035, 1.33), (0.52, 0.29, 0.052), MATS['Clay_WoodLight'], 0.018, root=root)
    door = rounded_box('ClassroomHorizon_open_door', (-0.69, -0.27, 1.13), (0.64, 0.12, 1.67), MATS['Clay_Wood'], 0.045, rot=(0, 0, math.radians(-64)), root=root)
    rounded_box('ClassroomHorizon_door_inset_top', (-0.70, -0.34, 1.49), (0.43, 0.025, 0.48), MATS['Clay_WoodLight'], 0.03, rot=(0, 0, math.radians(-64)), root=root)
    rounded_box('ClassroomHorizon_door_inset_bottom', (-0.73, -0.35, 0.85), (0.43, 0.025, 0.43), MATS['Clay_WoodLight'], 0.03, rot=(0, 0, math.radians(-64)), root=root)
    sphere_joint('ClassroomHorizon_door_pull', (-0.51, -0.56, 1.11), 0.05, MATS['Clay_Amber'], root, scale=(1, 0.45, 1), segments=10, rings=6)
    for i, z in enumerate((0.64, 1.56)):
        cylinder(f'ClassroomHorizon_hinge_{i+1}', (-0.82, -0.18, z), 0.035, 0.16, MATS['Clay_EarthDark'], root, 10, rot=(math.pi/2, 0, 0))
    for i, (x, z, s) in enumerate([(-0.96, 1.82, 0.035), (0.96, 0.61, 0.028), (-0.78, 0.42, 0.024)]):
        uv_blob(f'ClassroomHorizon_plaster_wear_{i+1}', (x, -0.18, z), (s, s * 0.2, s * 0.65), MATS['Clay_Sand'], root, 9, 6, 0.03)
    return root


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def setup_preview_scene():
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = hex_rgba(C['paper'])
    bg.inputs['Strength'].default_value = 0.72
    bpy.ops.mesh.primitive_plane_add(size=30, location=(6.0, 0, -0.025))
    ground = bpy.context.object
    ground.name = 'PreviewGround_NOT_EXPORTED'
    ground.data.materials.append(MATS['Clay_Paper'])
    bpy.ops.object.light_add(type='AREA', location=(3.5, -4.5, 6.5))
    key = bpy.context.object
    key.name = 'PreviewKey_NOT_EXPORTED'
    key.data.energy = 950
    key.data.shape = 'DISK'
    key.data.size = 5.0
    look_at(key, (6, 0, 0.8))
    bpy.ops.object.light_add(type='AREA', location=(9.5, 2.8, 4.3))
    fill = bpy.context.object
    fill.name = 'PreviewFill_NOT_EXPORTED'
    fill.data.energy = 650
    fill.data.size = 4.0
    look_at(fill, (6, 0, 0.9))
    bpy.ops.object.camera_add(location=(0, -5, 2.5))
    cam = bpy.context.object
    cam.name = 'PreviewCamera_NOT_EXPORTED'
    cam.data.lens = 52
    scene.camera = cam
    return cam


def set_asset_render_visible(roots, active):
    for r in roots:
        state = r == active
        r.hide_render = not state
        for child in r.children_recursive:
            child.hide_render = not state


def render_previews(roots):
    cam = setup_preview_scene()
    specs = {
        'Asset_HandSign': ((0.0, -4.1, 2.1), (0, 0, 1.08), 52),
        'Asset_ComputeRack': ((3.2, -4.4, 2.15), (3.2, 0, 0.92), 54),
        'Asset_AirSensor': ((6.0, -4.1, 2.35), (6.0, 0, 1.18), 55),
        'Asset_EvidenceDesk': ((8.8, -4.6, 2.55), (8.8, 0.04, 0.92), 53),
        'Asset_ClassroomHorizon': ((11.15, -5.1, 2.45), (12.1, 0.05, 1.08), 56),
    }
    for root in roots:
        set_asset_render_visible(roots, root)
        loc, target, lens = specs[root.name]
        cam.location = loc
        cam.data.lens = lens
        look_at(cam, target)
        bpy.context.scene.render.filepath = os.path.join(PREVIEW_DIR, root.name.replace('Asset_', '').lower() + '.png')
        bpy.ops.render.render(write_still=True)
    for obj in list(bpy.data.objects):
        if obj.name.endswith('_NOT_EXPORTED'):
            bpy.data.objects.remove(obj, do_unlink=True)
    for r in roots:
        r.hide_render = False
        for child in r.children_recursive:
            child.hide_render = False


def mesh_tri_count(obj):
    if obj.type != 'MESH':
        return 0
    mesh = obj.data
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles)


def asset_stats(root):
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    tris = 0
    nodes = []
    mats = set()
    for obj in root.children_recursive:
        if obj.type != 'MESH':
            continue
        nodes.append(obj.name)
        tris += mesh_tri_count(obj)
        for m in obj.data.materials:
            if m:
                mats.add(m.name)
        for corner in obj.bound_box:
            world = obj.matrix_world @ Vector(corner)
            local = world - root.location
            mins.x = min(mins.x, local.x); mins.y = min(mins.y, local.y); mins.z = min(mins.z, local.z)
            maxs.x = max(maxs.x, local.x); maxs.y = max(maxs.y, local.y); maxs.z = max(maxs.z, local.z)
    # glTF export is Y-up: Blender X stays width, Blender Z becomes height, Blender Y becomes depth.
    dims = (round(maxs.x - mins.x, 3), round(maxs.z - mins.z, 3), round(maxs.y - mins.y, 3))
    return {
        'rootNode': root.name,
        'kitOffset': [round(root.location.x, 3), round(root.location.y, 3), round(root.location.z, 3)],
        'dimensionsMeters': {'x': dims[0], 'y': dims[1], 'z': dims[2]},
        'triangleCount': tris,
        'meshNodes': sorted(nodes),
        'materials': sorted(mats),
    }


def export_glb_and_manifest(roots):
    bpy.ops.object.select_all(action='DESELECT')
    for root in roots:
        root.select_set(True)
        for child in root.children_recursive:
            child.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_yup=True,
        export_extras=True,
    )
    stats = {r.name: asset_stats(r) for r in roots}
    suggested = {
        'Asset_HandSign': ('sign-language plaza / expressive welcome sculpture', 0.72),
        'Asset_ComputeRack': ('distributed-compute island rack', 0.82),
        'Asset_AirSensor': ('street air-quality sensor prop', 0.74),
        'Asset_EvidenceDesk': ('writer and evidence desk interactive vignette', 0.78),
        'Asset_ClassroomHorizon': ('open classroom threshold / horizon set piece', 0.86),
    }
    data = {
        'file': 'public/models/v6/clay-story-kit.glb',
        'generator': 'scripts/v6/assets/build_clay_story_kit.py',
        'style': 'warm matte procedural clay; rounded imperfect handmade forms; no baked text; no external assets',
        'coordinateNote': 'Each asset is under a named root node. Root offsets spread the kit for inspection; reposition roots in-game as needed. dimensionsMeters use glTF-style Y-up ordering (x width, y height, z depth), local to each root before suggestedScale.',
        'assets': []
    }
    for key, (use, scale) in suggested.items():
        item = stats[key]
        item['suggestedUse'] = use
        item['suggestedScale'] = scale
        data['assets'].append(item)
    data['totals'] = {
        'assets': len(data['assets']),
        'triangles': sum(a['triangleCount'] for a in data['assets']),
        'materials': sorted({m for a in data['assets'] for m in a['materials']}),
    }
    with open(MANIFEST_PATH, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)
    return data


def main():
    reset_scene()
    roots = [
        build_hand_sign(),
        build_compute_rack(),
        build_air_sensor(),
        build_evidence_desk(),
        build_classroom_horizon(),
    ]
    manifest = export_glb_and_manifest(roots)
    render_previews(roots)
    print('CLAY_KIT_DONE')
    print(json.dumps({'glb': GLB_PATH, 'manifest': MANIFEST_PATH, 'totals': manifest['totals']}, indent=2))


if __name__ == '__main__':
    main()
