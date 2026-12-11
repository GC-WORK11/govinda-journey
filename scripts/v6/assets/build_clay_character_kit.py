import bpy
import json
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(__file__))
from build_clay_story_kit import (
    C, MATS, asset_stats, cylinder, cylinder_between, hex_rgba, look_at,
    make_root, parent, rounded_box, smooth, sphere_joint, torus, tube_curve, uv_blob,
)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT_DIR = os.path.join(ROOT, 'public', 'models', 'v6')
PREVIEW_DIR = os.path.join(OUT_DIR, 'previews-character')
GLB_PATH = os.path.join(OUT_DIR, 'clay-character-kit.glb')
MANIFEST_PATH = os.path.join(OUT_DIR, 'clay-character-kit.manifest.json')
os.makedirs(PREVIEW_DIR, exist_ok=True)


def clear_objects():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)


def build_spectacles():
    root = make_root('Asset_ResearcherSpectacles', 0.0)
    for side, x in [('left', -0.105), ('right', 0.105)]:
        torus(f'Spectacles_{side}_round_rim', (x, 0, 0.22), 0.082, 0.011, MATS['Clay_Ink'], root, rot=(math.pi / 2, 0, 0))
        cylinder(f'Spectacles_{side}_lens', (x, 0.002, 0.22), 0.071, 0.008, MATS['Clay_Water'], root, 20, rot=(math.pi / 2, 0, 0))
        uv_blob(f'Spectacles_{side}_nose_pad', (x * 0.30, -0.012, 0.18), (0.018, 0.010, 0.028), MATS['Clay_Sand'], root, 9, 6, 0.015)
    tube_curve('Spectacles_soft_bridge', [(-0.035, -0.002, 0.235), (0, -0.018, 0.255), (0.035, -0.002, 0.235)], 0.010, MATS['Clay_Ink'], root)
    tube_curve('Spectacles_left_temple', [(-0.184, 0.0, 0.225), (-0.225, 0.08, 0.225), (-0.235, 0.19, 0.19)], 0.010, MATS['Clay_Ink'], root)
    tube_curve('Spectacles_right_temple', [(0.184, 0.0, 0.225), (0.225, 0.08, 0.225), (0.235, 0.19, 0.19)], 0.010, MATS['Clay_Ink'], root)
    sphere_joint('Spectacles_left_hinge', (-0.184, -0.002, 0.225), 0.016, MATS['Clay_Amber'], root, scale=(1, 0.55, 1), segments=9, rings=6)
    sphere_joint('Spectacles_right_hinge', (0.184, -0.002, 0.225), 0.016, MATS['Clay_Amber'], root, scale=(1, 0.55, 1), segments=9, rings=6)
    return root


def build_engineer_cap():
    root = make_root('Asset_EngineerCap', 1.1)
    uv_blob('EngineerCap_soft_crown', (0, 0.015, 0.22), (0.225, 0.19, 0.125), MATS['Clay_LeafDark'], root, 16, 10, 0.045)
    cylinder('EngineerCap_lower_band', (0, 0.005, 0.135), 0.198, 0.075, MATS['Clay_Terracotta'], root, 18)
    band = bpy.context.object
    band.scale.y = 0.88
    rounded_box('EngineerCap_front_brim', (0, -0.158, 0.135), (0.30, 0.20, 0.055), MATS['Clay_LeafDark'], 0.052, rot=(math.radians(-4), 0, 0), root=root)
    rounded_box('EngineerCap_brim_underside', (0, -0.172, 0.112), (0.25, 0.15, 0.025), MATS['Clay_Brick'], 0.032, rot=(math.radians(-4), 0, 0), root=root, segments=1)
    sphere_joint('EngineerCap_top_button', (0, 0.01, 0.345), 0.035, MATS['Clay_Terracotta'], root, scale=(1.15, 1.15, 0.55), segments=10, rings=6)
    for i, x in enumerate((-0.09, 0.0, 0.09)):
        tube_curve(f'EngineerCap_crown_seam_{i+1}', [(x, -0.135, 0.16), (x * 0.55, -0.03, 0.25), (0, 0.01, 0.335)], 0.006, MATS['Clay_Leaf'], root, resolution=1)
    return root


def build_mentor_shawl():
    root = make_root('Asset_MentorShawl', 2.2)
    loop = torus('MentorShawl_neck_wrap', (0, 0, 0.46), 0.17, 0.052, MATS['Clay_Terracotta'], root)
    loop.scale.x = 1.22
    loop.scale.y = 0.72
    loop.scale.z = 0.82
    uv_blob('MentorShawl_left_shoulder_roll', (-0.18, -0.015, 0.43), (0.105, 0.07, 0.07), MATS['Clay_Brick'], root, 12, 8, 0.03)
    uv_blob('MentorShawl_right_shoulder_roll', (0.18, -0.015, 0.43), (0.105, 0.07, 0.07), MATS['Clay_Brick'], root, 12, 8, 0.03)
    rounded_box('MentorShawl_left_tail', (-0.075, -0.155, 0.235), (0.12, 0.045, 0.34), MATS['Clay_Terracotta'], 0.035, rot=(0.03, 0.0, math.radians(-4)), root=root)
    rounded_box('MentorShawl_right_tail', (0.075, -0.158, 0.215), (0.12, 0.045, 0.30), MATS['Clay_Brick'], 0.035, rot=(-0.02, 0.0, math.radians(5)), root=root)
    for i, z in enumerate((0.13, 0.22, 0.31)):
        rounded_box(f'MentorShawl_left_woven_band_{i+1}', (-0.078, -0.181, z), (0.125, 0.012, 0.022), MATS['Clay_Sand'], 0.007, rot=(0, 0, math.radians(-4)), root=root, segments=1)
    for i, z in enumerate((0.12, 0.215)):
        rounded_box(f'MentorShawl_right_woven_band_{i+1}', (0.078, -0.184, z), (0.125, 0.012, 0.022), MATS['Clay_Sand'], 0.007, rot=(0, 0, math.radians(5)), root=root, segments=1)
    for i, x in enumerate((-0.11, -0.075, -0.04, 0.04, 0.075, 0.11)):
        cylinder_between(f'MentorShawl_fringe_{i+1}', (x, -0.165, 0.075), (x + (0.006 if x < 0 else -0.006), -0.166, 0.025), 0.006, 0.004, MATS['Clay_Sand'], root, 6)
    return root


def build_student_backpack():
    root = make_root('Asset_StudentBackpack', 3.3)
    rounded_box('StudentBackpack_main_soft_pack', (0, 0.025, 0.34), (0.39, 0.22, 0.50), MATS['Clay_LeafDark'], 0.085, rot=(0.015, 0, 0), root=root)
    rounded_box('StudentBackpack_top_flap', (0, -0.085, 0.49), (0.34, 0.075, 0.18), MATS['Clay_Leaf'], 0.045, root=root)
    rounded_box('StudentBackpack_front_pocket', (0, -0.105, 0.255), (0.26, 0.075, 0.22), MATS['Clay_Terracotta'], 0.05, root=root)
    rounded_box('StudentBackpack_pocket_flap', (0, -0.145, 0.325), (0.25, 0.035, 0.09), MATS['Clay_Sand'], 0.025, root=root)
    tube_curve('StudentBackpack_top_handle', [(-0.08, 0.02, 0.60), (-0.04, 0.025, 0.69), (0.04, 0.025, 0.69), (0.08, 0.02, 0.60)], 0.022, MATS['Clay_Ink'], root)
    tube_curve('StudentBackpack_left_shoulder_strap', [(-0.13, 0.145, 0.53), (-0.19, 0.18, 0.39), (-0.17, 0.17, 0.19), (-0.11, 0.12, 0.10)], 0.025, MATS['Clay_Sand'], root)
    tube_curve('StudentBackpack_right_shoulder_strap', [(0.13, 0.145, 0.53), (0.19, 0.18, 0.39), (0.17, 0.17, 0.19), (0.11, 0.12, 0.10)], 0.025, MATS['Clay_Sand'], root)
    for side, x in [('left', -0.225), ('right', 0.225)]:
        rounded_box(f'StudentBackpack_{side}_side_pocket', (x, 0.015, 0.22), (0.075, 0.13, 0.17), MATS['Clay_Leaf'], 0.03, root=root)
    sphere_joint('StudentBackpack_front_button', (0, -0.166, 0.31), 0.025, MATS['Clay_Amber'], root, scale=(1, 0.45, 1), segments=9, rings=6)
    return root


def build_founder_headphones():
    root = make_root('Asset_FounderHeadphones', 4.4)
    tube_curve('FounderHeadphones_padded_headband', [(-0.19, 0, 0.19), (-0.15, 0.01, 0.38), (0, 0.015, 0.50), (0.15, 0.01, 0.38), (0.19, 0, 0.19)], 0.032, MATS['Clay_Ink'], root)
    tube_curve('FounderHeadphones_inner_band_cushion', [(-0.155, -0.005, 0.22), (-0.11, 0.0, 0.37), (0, 0.0, 0.45), (0.11, 0.0, 0.37), (0.155, -0.005, 0.22)], 0.018, MATS['Clay_Terracotta'], root)
    for side, x in [('left', -0.205), ('right', 0.205)]:
        uv_blob(f'FounderHeadphones_{side}_earcup', (x, 0, 0.17), (0.055, 0.095, 0.115), MATS['Clay_Ink'], root, 14, 9, 0.025)
        uv_blob(f'FounderHeadphones_{side}_cushion', (x * 0.96, -0.012, 0.17), (0.036, 0.073, 0.088), MATS['Clay_Terracotta'], root, 12, 8, 0.02)
        cylinder_between(f'FounderHeadphones_{side}_yoke', (x * 0.94, 0, 0.265), (x, 0, 0.22), 0.018, 0.016, MATS['Clay_Amber'], root, 9)
    tube_curve('FounderHeadphones_short_cable', [(0.22, 0.02, 0.12), (0.25, 0.06, 0.04), (0.20, 0.08, 0.0)], 0.010, MATS['Clay_Ink'], root)
    return root


def build_writer_notebook():
    root = make_root('Asset_WriterPenNotebook', 5.5)
    rounded_box('WriterNotebook_cover_base', (0, 0, 0.035), (0.40, 0.27, 0.035), MATS['Clay_LeafDark'], 0.025, root=root)
    rounded_box('WriterNotebook_left_pages', (-0.092, -0.002, 0.070), (0.18, 0.24, 0.026), MATS['Clay_Paper'], 0.014, rot=(0, math.radians(3.5), 0), root=root, segments=1)
    rounded_box('WriterNotebook_right_pages', (0.092, -0.002, 0.070), (0.18, 0.24, 0.026), MATS['Clay_Paper'], 0.014, rot=(0, math.radians(-3.5), 0), root=root, segments=1)
    rounded_box('WriterNotebook_center_fold', (0, -0.002, 0.074), (0.035, 0.245, 0.038), MATS['Clay_Sand'], 0.012, root=root, segments=1)
    for side, cx in [('left', -0.092), ('right', 0.092)]:
        for row in range(3):
            y = -0.065 + row * 0.052
            tube_curve(f'WriterNotebook_{side}_ink_line_{row+1}', [(cx - 0.055, y, 0.090), (cx, y + 0.006, 0.092), (cx + 0.052, y, 0.090)], 0.0038, MATS['Clay_Ink'], root, resolution=1)
    cylinder_between('WriterPen_clay_body', (-0.16, -0.19, 0.105), (0.12, -0.12, 0.11), 0.018, 0.018, MATS['Clay_Terracotta'], root, 10)
    cylinder_between('WriterPen_dark_tip', (0.12, -0.12, 0.11), (0.18, -0.108, 0.112), 0.018, 0.003, MATS['Clay_Ink'], root, 10)
    cylinder_between('WriterPen_end_cap', (-0.20, -0.200, 0.104), (-0.16, -0.19, 0.105), 0.020, 0.018, MATS['Clay_Amber'], root, 10)
    return root


def build_gpu_token():
    root = make_root('Asset_TinyGpuServerToken', 6.6)
    rounded_box('GpuToken_board', (0, 0, 0.22), (0.42, 0.055, 0.24), MATS['Clay_LeafDark'], 0.035, root=root)
    rounded_box('GpuToken_chip', (-0.075, -0.038, 0.235), (0.13, 0.025, 0.11), MATS['Clay_Ink'], 0.014, root=root, segments=1)
    rounded_box('GpuToken_chip_cap', (-0.075, -0.053, 0.235), (0.075, 0.012, 0.058), MATS['Clay_StoneLight'], 0.009, root=root, segments=1)
    torus('GpuToken_fan_ring', (0.12, -0.041, 0.235), 0.060, 0.012, MATS['Clay_Cream'], root, rot=(math.pi / 2, 0, 0))
    cylinder('GpuToken_fan_hub', (0.12, -0.054, 0.235), 0.022, 0.012, MATS['Clay_Amber'], root, 12, rot=(math.pi / 2, 0, 0))
    for i in range(4):
        angle = i * math.pi / 2
        x = 0.12 + math.cos(angle) * 0.031
        z = 0.235 + math.sin(angle) * 0.031
        cylinder_between(f'GpuToken_fan_blade_{i+1}', (0.12, -0.057, 0.235), (x, -0.057, z), 0.007, 0.010, MATS['Clay_Cream'], root, 6)
    for i in range(5):
        rounded_box(f'GpuToken_connector_tooth_{i+1}', (-0.15 + i * 0.055, -0.006, 0.082), (0.034, 0.035, 0.035), MATS['Clay_Amber'], 0.006, root=root, segments=1)
    for i, x in enumerate((-0.18, 0.19)):
        cylinder(f'GpuToken_capacitor_{i+1}', (x, -0.045, 0.29), 0.018, 0.025, MATS['Clay_Sand'], root, 10, rot=(math.pi / 2, 0, 0))
    tube_curve('GpuToken_tiny_trace_one', [(-0.16, -0.052, 0.18), (-0.03, -0.055, 0.18), (0.03, -0.055, 0.14)], 0.0045, MATS['Clay_Sand'], root, resolution=1)
    return root


def build_pointer_stick():
    root = make_root('Asset_WorkshopPointerStick', 7.7)
    tube_curve('PointerStick_slightly_bent_wood', [(-0.19, 0, 0.05), (-0.08, 0.008, 0.22), (0.07, -0.006, 0.43), (0.20, 0, 0.62)], 0.016, MATS['Clay_Wood'], root)
    tube_curve('PointerStick_grip', [(-0.205, 0, 0.025), (-0.16, 0.004, 0.12), (-0.10, 0.006, 0.22)], 0.026, MATS['Clay_Terracotta'], root)
    sphere_joint('PointerStick_soft_end_cap', (-0.205, 0, 0.025), 0.031, MATS['Clay_Ink'], root, scale=(0.9, 0.9, 1.1), segments=10, rings=6)
    sphere_joint('PointerStick_warm_tip', (0.20, 0, 0.62), 0.027, MATS['Clay_Amber'], root, scale=(0.9, 0.9, 1.15), segments=10, rings=6)
    rounded_box('PointerStick_leaf_wrap', (-0.075, 0.0, 0.255), (0.055, 0.040, 0.055), MATS['Clay_Leaf'], 0.016, rot=(0, math.radians(28), math.radians(-28)), root=root, segments=1)
    return root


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
    bpy.ops.mesh.primitive_plane_add(size=30, location=(3.8, 0, -0.025))
    ground = bpy.context.object
    ground.name = 'PreviewGround_NOT_EXPORTED'
    ground.data.materials.append(MATS['Clay_Paper'])
    bpy.ops.object.light_add(type='AREA', location=(1.0, -4.5, 5.8))
    key = bpy.context.object
    key.name = 'PreviewKey_NOT_EXPORTED'
    key.data.energy = 900
    key.data.shape = 'DISK'
    key.data.size = 4.5
    look_at(key, (3.7, 0, 0.35))
    bpy.ops.object.light_add(type='AREA', location=(7.5, 2.8, 3.9))
    fill = bpy.context.object
    fill.name = 'PreviewFill_NOT_EXPORTED'
    fill.data.energy = 620
    fill.data.size = 4.0
    look_at(fill, (3.8, 0, 0.3))
    bpy.ops.object.camera_add(location=(0, -3, 1.2))
    cam = bpy.context.object
    cam.name = 'PreviewCamera_NOT_EXPORTED'
    cam.data.lens = 58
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
    target_z = {
        'Asset_ResearcherSpectacles': 0.20,
        'Asset_EngineerCap': 0.18,
        'Asset_MentorShawl': 0.25,
        'Asset_StudentBackpack': 0.32,
        'Asset_FounderHeadphones': 0.25,
        'Asset_WriterPenNotebook': 0.08,
        'Asset_TinyGpuServerToken': 0.20,
        'Asset_WorkshopPointerStick': 0.32,
    }
    for root in roots:
        set_asset_render_visible(roots, root)
        x = root.location.x
        z = target_z[root.name]
        cam.location = (x + 0.48, -1.42, z + 0.43)
        cam.data.lens = 64
        look_at(cam, (x, 0, z))
        bpy.context.scene.render.filepath = os.path.join(PREVIEW_DIR, root.name.replace('Asset_', '').lower() + '.png')
        bpy.ops.render.render(write_still=True)
    for obj in list(bpy.data.objects):
        if obj.name.endswith('_NOT_EXPORTED'):
            bpy.data.objects.remove(obj, do_unlink=True)
    for r in roots:
        r.hide_render = False
        for child in r.children_recursive:
            child.hide_render = False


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
        'Asset_ResearcherSpectacles': ('round researcher spectacles for simple clay figures', 1.0),
        'Asset_EngineerCap': ('small engineer cap', 1.0),
        'Asset_MentorShawl': ('mentor shawl/scarf with hanging woven tails', 1.0),
        'Asset_StudentBackpack': ('student backpack with straps and pockets', 1.0),
        'Asset_FounderHeadphones': ('founder headphones', 1.0),
        'Asset_WriterPenNotebook': ('writer pen with folded/open pocket notebook', 1.0),
        'Asset_TinyGpuServerToken': ('tiny GPU/server collectible token', 1.0),
        'Asset_WorkshopPointerStick': ('small workshop pointer stick', 1.0),
    }
    data = {
        'file': 'public/models/v6/clay-character-kit.glb',
        'generator': 'scripts/v6/assets/build_clay_character_kit.py',
        'style': 'warm matte procedural clay accessory kit; rounded imperfect handmade forms; no baked text; no external assets',
        'coordinateNote': 'Each accessory is under a named root node. Root offsets spread the kit for inspection; reposition roots in-game as needed. dimensionsMeters use glTF-style Y-up ordering (x width, y height, z depth), local to each root before suggestedScale.',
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
    clear_objects()
    roots = [
        build_spectacles(),
        build_engineer_cap(),
        build_mentor_shawl(),
        build_student_backpack(),
        build_founder_headphones(),
        build_writer_notebook(),
        build_gpu_token(),
        build_pointer_stick(),
    ]
    manifest = export_glb_and_manifest(roots)
    render_previews(roots)
    print('CLAY_CHARACTER_KIT_DONE')
    print(json.dumps({'glb': GLB_PATH, 'manifest': MANIFEST_PATH, 'totals': manifest['totals']}, indent=2))


if __name__ == '__main__':
    main()
