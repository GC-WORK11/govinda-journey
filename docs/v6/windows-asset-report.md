# Windows/heavy-metal clay asset lane report

## Deliverables

| File | Purpose |
|---|---|
| `public/models/v6/clay-story-kit.glb` | Single optimized GLB asset kit, 573,272 bytes uncompressed |
| `public/models/v6/clay-story-kit.manifest.json` | Node names, dimensions, triangle counts, materials, suggested scales |
| `public/models/v6/previews/handsign.png` | Blender render preview |
| `public/models/v6/previews/computerack.png` | Blender render preview |
| `public/models/v6/previews/airsensor.png` | Blender render preview |
| `public/models/v6/previews/evidencedesk.png` | Blender render preview |
| `public/models/v6/previews/classroomhorizon.png` | Blender render preview |
| `scripts/v6/assets/build_clay_story_kit.py` | Reproducible procedural Blender generator |
| `scripts/v6/assets/validate_clay_story_kit.py` | Dependency-free GLB/manifest validator |

SHA-256 for `clay-story-kit.glb`: `eaeff998f8ba417cac06087ac35239f655ad446498ad2f33da3b4d6ec543dbb1`.

## Asset roots

| Root node | Triangles | Local dimensions before suggested scale (m) | Suggested scale |
|---|---:|---:|---:|
| `Asset_HandSign` | 3,464 | 1.419 × 2.366 × 0.720 | 0.72 |
| `Asset_ComputeRack` | 4,128 | 1.350 × 1.625 × 0.945 | 0.82 |
| `Asset_AirSensor` | 1,780 | 0.653 × 2.385 × 0.483 | 0.74 |
| `Asset_EvidenceDesk` | 7,234 | 1.550 × 1.549 × 1.029 | 0.78 |
| `Asset_ClassroomHorizon` | 2,346 | 2.250 × 2.210 × 0.934 | 0.86 |

Totals: 18,952 triangles, 149 nodes, 144 mesh nodes, 20 named materials. Dimensions use glTF-style Y-up ordering: x width, y height, z depth.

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
- Ran `python scripts/v6/assets/validate_clay_story_kit.py`: valid GLB magic/version/length, expected scene roots, named mesh nodes, primitives with positions/materials, no required extensions, no images/textures/animations/skins.
- Confirmed the GLB is 573,272 bytes, well under the 2 MB uncompressed target.
- Confirmed all files are inside the authorized paths: `public/models/v6/`, `scripts/v6/assets/`, and `docs/v6/windows-asset-report.md`.

## Rough edges

The assets are deliberately stylized miniature clay rather than realistic props. The hand is an expressive sculpture, not an anatomically accurate human hand. The classroom door is stylized and strongly opened so the horizon reads in-game; hinge placement is indicative rather than architectural.

---

# Character accessory/prop kit report

## Deliverables

| File | Purpose |
|---|---|
| `public/models/v6/clay-character-kit.glb` | Single optimized accessory GLB, 368,036 bytes uncompressed |
| `public/models/v6/clay-character-kit.manifest.json` | Accessory node names, dimensions, triangle counts, materials, suggested scales |
| `public/models/v6/previews-character/researcherspectacles.png` | Blender render preview |
| `public/models/v6/previews-character/engineercap.png` | Blender render preview |
| `public/models/v6/previews-character/mentorshawl.png` | Blender render preview |
| `public/models/v6/previews-character/studentbackpack.png` | Blender render preview |
| `public/models/v6/previews-character/founderheadphones.png` | Blender render preview |
| `public/models/v6/previews-character/writerpennotebook.png` | Blender render preview |
| `public/models/v6/previews-character/tinygpuservertoken.png` | Blender render preview |
| `public/models/v6/previews-character/workshoppointerstick.png` | Blender render preview |
| `scripts/v6/assets/build_clay_character_kit.py` | Reproducible procedural Blender generator |
| `scripts/v6/assets/validate_clay_character_kit.py` | Dependency-free GLB/manifest validator |

SHA-256 for `clay-character-kit.glb`: `17d3268b1e10428afb1c3c7710814b253a76b4367d6c7ee2933d0fdf66e751d8`.
The existing `clay-story-kit.glb` was not modified; its hash remains `eaeff998f8ba417cac06087ac35239f655ad446498ad2f33da3b4d6ec543dbb1`.

## Accessory roots

| Root node | Triangles | Local dimensions before suggested scale (m) | Suggested scale |
|---|---:|---:|---:|
| `Asset_ResearcherSpectacles` | 1,712 | 0.490 × 0.183 × 0.221 | 1.0 |
| `Asset_EngineerCap` | 1,376 | 0.450 × 0.270 × 0.472 | 1.0 |
| `Asset_MentorShawl` | 1,108 | 0.570 × 0.477 × 0.353 | 1.0 |
| `Asset_StudentBackpack` | 1,890 | 0.525 × 0.641 × 0.382 | 1.0 |
| `Asset_FounderHeadphones` | 2,128 | 0.517 × 0.539 × 0.188 | 1.0 |
| `Asset_WriterPenNotebook` | 1,884 | 0.405 × 0.112 × 0.354 | 1.0 |
| `Asset_TinyGpuServerToken` | 1,084 | 0.420 × 0.275 × 0.095 | 1.0 |
| `Asset_WorkshopPointerStick` | 884 | 0.455 × 0.660 × 0.070 | 1.0 |

Totals: 12,066 triangles, 97 nodes, 89 mesh nodes, 12 named materials. Dimensions use glTF-style Y-up ordering: x width, y height, z depth.

## Character-kit constraints verified

- Procedural Blender geometry and materials only; no external or licensed assets.
- No realistic humans or faces; these are accessories/props only.
- No text objects and no baked-in text. Notebook marks are abstract ink lines, not letters.
- No image textures: GLB has `images: 0`, `textures: 0`.
- No animations, skins, cameras, or lights exported.
- Root nodes are separate and named exactly as listed above; child mesh nodes are also named for selective integration.
- GLB is uncompressed and decoder-free, well below the 1 MB goal.
- Exported with Blender's glTF Y-up conversion.

## Character-kit validation numbers

`python scripts/v6/assets/validate_clay_character_kit.py` passed with:

- `glbBytes`: 368,036
- scene roots: all 8 required accessory roots present exactly
- `nodes`: 97
- `meshNodes`: 89
- `materials`: 12
- `manifestTriangles`: 12,066
- primitive check: every primitive has `POSITION` and a material
- extensions required: none
- browser parse smoke test: Three.js `GLTFLoader` in Chrome returned `RUNTIME_OK`, all 8 roots, 89 meshes; WebGL rendering itself is unavailable on this Windows VM because no GPU/OpenGL driver is installed, so visual validation used Blender renders

## Accessory integration notes

The eight root nodes are spaced apart inside the kit only for model-viewer inspection. Reposition, rotate, and scale each root when attaching to a figure. `suggestedScale` is intentionally 1.0 for all accessories because their built dimensions are already small prop-scale units; adjust per character rig visually.
