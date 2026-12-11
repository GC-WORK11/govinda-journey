# Windows/heavy-metal clay asset lane report

## Deliverables

| File | Purpose |
|---|---|
| `public/models/v6/clay-story-kit.glb` | Single optimized GLB asset kit, 454,476 bytes uncompressed |
| `public/models/v6/clay-story-kit.manifest.json` | Node names, dimensions, triangle counts, materials, suggested scales |
| `public/models/v6/previews/handsign.png` | Blender render preview |
| `public/models/v6/previews/computerack.png` | Blender render preview |
| `public/models/v6/previews/airsensor.png` | Blender render preview |
| `public/models/v6/previews/evidencedesk.png` | Blender render preview |
| `public/models/v6/previews/classroomhorizon.png` | Blender render preview |
| `scripts/v6/assets/build_clay_story_kit.py` | Reproducible procedural Blender generator |

SHA-256 for `clay-story-kit.glb`: `dd11aa9af7a8d92f7ea992627c8f0ee8327cc852cf25499ae106eb845a3d15d0`.

## Asset roots

| Root node | Triangles | Local dimensions before suggested scale (m) | Suggested scale |
|---|---:|---:|---:|
| `Asset_HandSign` | 2,888 | 1.419 × 0.720 × 2.366 | 0.72 |
| `Asset_ComputeRack` | 2,976 | 1.350 × 0.943 × 1.625 | 0.82 |
| `Asset_AirSensor` | 1,492 | 0.653 × 0.483 × 2.385 | 0.74 |
| `Asset_EvidenceDesk` | 2,914 | 1.550 × 1.029 × 1.549 | 0.78 |
| `Asset_ClassroomHorizon` | 2,346 | 2.250 × 0.934 × 2.210 | 0.86 |

Totals: 12,616 triangles, 149 nodes, 144 mesh nodes, 20 named materials.

## Constraints verified

- Procedural Blender geometry and materials only; no external or licensed assets.
- No text objects and no baked-in text.
- No image textures: GLB has `images: 0`, `textures: 0`.
- No animations, skins, cameras, or lights exported.
- Root nodes are separate and named exactly as listed above; child mesh nodes are also named for selective integration.
- Warm matte clay palette matching the game palette: cream, paper, sand, terracotta, brick, leaf, moss, earth, stone, wood, water/sky accents, and ink.
- Rounded handmade forms use bevels, irregular blobs, clay dimples, weathering patches, visible cable arcs, paper cards, ink lines, pins/thread, and an open classroom door/window horizon.
- GLB is uncompressed and decoder-free. Draco was available in Blender, but compression was intentionally omitted because the file is already far below the 2 MB budget and uncompressed output avoids requiring decoder setup in the game.
- Exported with Blender's glTF Y-up conversion.

## Integration notes

The five root nodes are spaced apart inside the kit only so the kit opens cleanly in model viewers. Reposition each root in-game after cloning or referencing it. The manifest's `kitOffset` records the inspection offset, while dimensions are local to each asset root.

Suggested usage:

- `Asset_HandSign`: sign-language plaza / welcome sculpture.
- `Asset_ComputeRack`: distributed-compute island rack with four small machines and visible cable arcs.
- `Asset_AirSensor`: compact weathered street air sensor.
- `Asset_EvidenceDesk`: writer/evidence desk with cards, abstract ink lines, pins, thread, pencil, cup, and magnifier.
- `Asset_ClassroomHorizon`: classroom doorway/window set piece with an open door and layered horizon.

## Validation performed

- Blender 4.2.3 LTS generated the GLB and five PNG previews successfully.
- Parsed the GLB header and JSON chunk directly: valid GLB magic, 5 asset roots, 20 materials, no extensions required.
- Confirmed the GLB is 454,476 bytes, well under the 2 MB uncompressed target.
- Confirmed all files are inside the authorized paths: `public/models/v6/`, `scripts/v6/assets/`, and `docs/v6/windows-asset-report.md`.

## Rough edges

The assets are deliberately stylized miniature clay rather than realistic props. The hand is an expressive sculpture, not an anatomically accurate human hand. The classroom door is stylized and strongly opened so the horizon reads in-game; hinge placement is indicative rather than architectural.
