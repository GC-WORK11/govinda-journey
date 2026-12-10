# Visual verification and polish audit — `v6-life-game@406c96e`

Lane branch: `game-world-visual-audit`  
Harness: `scripts/v6/art/visual-audit-406.mjs`  
Machine evidence: `docs/v6/visual-audit/audit-406-metadata.json`, `docs/v6/visual-audit/collision-spotcheck.json`  
Screenshots: `docs/v6/visual-audit/screenshots/v406-*.png`

## Verdict

The parent fixes are real and visually successful. No P0 or new center-spine blocker remains.

- **IIT terminal:** fixed. The terminal is now off the main walking line, visually grounded by a solid base/legs, and reads as a deliberate campus artifact rather than a floating slab (`v406-iit-terminal-grounding.png`).
- **ALive sensors:** fixed. Sensors now sit near the street edge with the center road clear; the wide road composition is much stronger (`v406-fix-alive-road-sensors-wide.png`).
- **Origin notebook:** fixed. The memory visual now reads on the desk surface instead of floating below it (`v406-origin-notebook-desk.png`).
- **Collision spotcheck:** origin x `0/±0.5`, IIT x `0/±0.5`, ALive road x `0/±0.7`, and future gate x `0/±0.3` all crossed successfully.
- **Runtime:** zero captured page/runtime errors in the audit harness.

## Lane fixes applied

Two remaining art-scope problems were found and patched:

1. **Ent rear-portal obstruction.** The colored model-shard stacks on the central table almost filled the rear doorway view, leaving only a narrow vertical slit (`v406-ent-rear-door.png`). I spread the four shard lanes outward, lowered the stack height slightly, and reduced each shard's footprint. The doorway and next-zone bridge are now clearly visible while the shards still frame the scene (`v406-fix-ent-rear-door.png`).
2. **ALive sensor/tree occlusion caused by the parent's new sensor positions.** The existing clay trees were authored for the older outer-sensor layout; after sensors moved inward, the first tree visually competed with/occluded sensor zero and the second tree crowded sensor two. I moved both trees outward/back and slightly reduced them. Sensors now remain visible at the road edge (`v406-fix-alive-sensor-zero-edge.png`, `v406-fix-alive-sensor-two-edge.png`).

## Honest reclassification of previous P2/P3 issues

### Lamp alignment — mostly not a defect

Evidence: `v406-origin-lamp-alignment.png`.

The lamp interaction markers are x/z aligned with the physical posts. Their height is around the reachable part of the post rather than the yellow bulb, which is normal first-person interaction UX. At first glance the white marker can read as a second bulb, but in motion it reads as an interaction point. I would **not** treat this as a required defect. Optional parent polish only: add a small brass collar/switch plate behind the marker or move the marker slightly upward.

### Floating-island zone continuity — intentional art direction

Evidence: `v406-continuity-origin-iit.png`, `v406-continuity-alive-signflow.png`.

The soft-edged green ellipses still look like miniature clay islands, but the wooden bridges physically and visually connect them. That is coherent with the hand-made tilt-shift diorama identity rather than a pasted-world defect. I would **not** flatten or hide the island edges. At most, distant rims could be slightly fog-softened, but this is optional polish rather than a defect.

### Mobile origin framing — real but minor

Evidence: `v406-mobile-origin-framing-390.png`.

The mobile origin frame is improved by the strong central stone path, visible home edge, tree, bridge, and touch controls. It is no longer a broken or confusing frame. However, the upper half is still mostly empty sky and much of the home/study cluster remains left-edge cropped. This is a **P3 composition polish issue**, not a P2 usability defect.

Minimal parent-side fix, if desired: lower the mobile camera pitch very slightly or bias the initial mobile origin camera a little left toward the home cluster. Do not move the embedded art group without moving interaction positions.

## Remaining defects ranked

### P1 — none found

The previous center-spine blockers are fixed and verified by both screenshots and real-input collision probes.

### P2 — central in-world labels still compete with doorway depth and interaction markers

Evidence: `v406-signflow-threshold.png`, `v406-ent-threshold.png`, `v406-coagent-threshold.png`, `v406-weekend-threshold.png`.

Examples:

- `we sign with you` sits in the central doorway sightline.
- `shared across machines` overlaps the central doorway area and the yellow mechanic marker.
- `evidence before noise` sits directly over the Co-Agent doorway.
- `weekend desk` duplicates the DOM chapter title while occupying the central depth cue.

These signs are attractive, but their current centered placement often blocks the exact portal/path the player needs to read.

Minimal parent-side fix in `ZoneEnvironment.tsx`: move these labels upward and/or laterally onto side walls, reduce width/scale by about 20–30%, or fade them when the player is aligned with the rear-door sightline. Do not remove them entirely; they contribute to the handmade-world identity.

### P2 — ALive smoke-thinning feedback still under-reads

Evidence: prior route-state comparisons plus the unchanged static `HazeVeil` layers in `ZoneEnvironment.tsx`.

The blue route ribbon is clear, but the chapter copy promises that the smog thins. The two large haze veils remain constant opacity; only the smaller dust-point layer changes. Sensor activation also remains visually subtle at normal road distance.

Minimal parent-side fix: scale both `HazeVeil` opacities by `placed`, for example first veil `0.16 * (1 - placed * 0.28)` and second `0.11 * (1 - placed * 0.28)` with a small floor, and make the active sensor head/ring clearly shift to the blue accent or emit a small warm pulse.

### P2 — some archetype characters still loom at path edges

Evidence: `v406-fix-alive-sensor-zero-edge.png`, `v406-workshop-rear-door.png`.

The commuter and future echo are charming clay figures, but they still crop very large near first-person sightlines. This is most noticeable when the camera approaches the ALive sensor/commuter cluster and when looking toward the finale.

Minimal parent-side fix: either scale `CharacterNode` visuals to roughly `0.85` or move only the worst offender positions another 0.7–1.2 units laterally away from the main path. Do not uniformly shrink all characters; seated workshop students already read well.

### P3 — workshop foreground chairs are large but acceptable

Evidence: `v406-workshop-students-composition.png`.

The nearest terracotta chair backs occupy substantial left/right foreground area. They initially look oversized, but they preserve the center aisle, frame the students, and reinforce the miniature classroom depth. I classify this as intentional foreground framing, not a defect. Optional art polish only: reduce the nearest chair-back height by 5–8%.

### P3 — mobile origin sky negative space

Evidence: `v406-mobile-origin-framing-390.png`.

As above: acceptable, but a small camera-pitch or framing bias improvement would make the first mobile screen richer.

### P3 — sensor feedback markers can be mistaken for small signposts

Evidence: `v406-fix-alive-sensor-zero-edge.png`.

The sensor posts are now visible and grounded, but at a glance they still resemble blank white signposts more than air sensors. Optional parent-side polish: add a tiny blue/green slit or dot matrix to the interactive `SensorVisual` head, while preserving the stronger state-driven active feedback.

## Renderer workload at this baseline

Median high-quality samples from `audit-406-metadata.json`:

| view | draw calls | triangles |
|---|---:|---:|
| origin lamp alignment | 59 | 53,636 |
| IIT terminal grounding | 128 | 96,712 |
| weekend threshold | 139 | 115,698 |
| ALive road wide | 151 | 108,208 |
| SignFlow threshold | 124 | 103,250 |
| Ent threshold | 122 | 96,420 |
| CoAgent threshold | 146 | 138,096 |
| workshop students | 100 | 105,230 |
| future gate | 42 | 68,242 |

Chrome still uses the software rasterizer here, so FPS is not a valid GPU measurement. Draw calls/triangles are the meaningful signal. CoAgent is now the heaviest interior view by triangles; ALive remains the heaviest outdoor/embedded view by draw calls.

## Validation

- `corepack pnpm exec tsc -p . --noEmit` passed after the lane art edits.
- `corepack pnpm build` passed in 19.91s after the lane art edits.
- `node scripts/v6/art/collision-spotcheck.mjs` passed all 12 probes listed above.
- `audit-406-metadata.json` captured zero runtime errors.
