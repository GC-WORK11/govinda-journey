import json
import os
import struct
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
GLB_PATH = os.path.join(ROOT, 'public', 'models', 'v6', 'clay-character-kit.glb')
MANIFEST_PATH = os.path.join(ROOT, 'public', 'models', 'v6', 'clay-character-kit.manifest.json')
REQUIRED_ROOTS = {
    'Asset_ResearcherSpectacles',
    'Asset_EngineerCap',
    'Asset_MentorShawl',
    'Asset_StudentBackpack',
    'Asset_FounderHeadphones',
    'Asset_WriterPenNotebook',
    'Asset_TinyGpuServerToken',
    'Asset_WorkshopPointerStick',
}


def read_glb_json(path):
    with open(path, 'rb') as f:
        magic, version, total_length = struct.unpack('<III', f.read(12))
        if magic != 0x46546C67:
            raise AssertionError('not a GLB file')
        if version != 2:
            raise AssertionError(f'expected glTF binary version 2, got {version}')
        if total_length != os.path.getsize(path):
            raise AssertionError('GLB length header does not match file size')
        chunk_length, chunk_type = struct.unpack('<II', f.read(8))
        if chunk_type != 0x4E4F534A:
            raise AssertionError('first GLB chunk is not JSON')
        return json.loads(f.read(chunk_length))


def main():
    gltf = read_glb_json(GLB_PATH)
    manifest = json.load(open(MANIFEST_PATH, encoding='utf-8'))
    nodes = gltf.get('nodes', [])
    scene_roots = {nodes[i].get('name') for i in gltf.get('scenes', [{}])[0].get('nodes', [])}
    manifest_roots = {a.get('rootNode') for a in manifest.get('assets', [])}
    assert scene_roots == REQUIRED_ROOTS, f'unexpected scene roots: {sorted(scene_roots)}'
    assert manifest_roots == REQUIRED_ROOTS, f'unexpected manifest roots: {sorted(manifest_roots)}'
    assert len(gltf.get('images', [])) == 0, 'GLB contains images'
    assert len(gltf.get('textures', [])) == 0, 'GLB contains textures'
    assert len(gltf.get('animations', [])) == 0, 'GLB contains animations'
    assert len(gltf.get('skins', [])) == 0, 'GLB contains skins'
    assert len(gltf.get('cameras', [])) == 0, 'GLB contains cameras'
    assert not gltf.get('extensionsRequired'), 'GLB requires extensions'
    assert os.path.getsize(GLB_PATH) < 1_000_000, 'GLB exceeds 1 MB budget'
    mesh_nodes = [n for n in nodes if 'mesh' in n]
    assert mesh_nodes and all(n.get('name') for n in mesh_nodes), 'every mesh node must be named'
    for mesh_index, mesh in enumerate(gltf.get('meshes', [])):
        for primitive_index, primitive in enumerate(mesh.get('primitives', [])):
            assert 'POSITION' in primitive.get('attributes', {}), f'mesh {mesh_index}.{primitive_index} lacks POSITION'
            assert 'material' in primitive, f'mesh {mesh_index}.{primitive_index} lacks material'
    result = {
        'ok': True,
        'glbBytes': os.path.getsize(GLB_PATH),
        'sceneRoots': sorted(scene_roots),
        'nodes': len(nodes),
        'meshNodes': len(mesh_nodes),
        'materials': len(gltf.get('materials', [])),
        'manifestTriangles': manifest.get('totals', {}).get('triangles'),
    }
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        print(f'validation failed: {exc}', file=sys.stderr)
        sys.exit(1)
