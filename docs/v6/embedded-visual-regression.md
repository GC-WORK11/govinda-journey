# V6 embedded-scene visual regression — `e5d0e35`

Baseline: `v6-life-game@e5d0e35` (`Extend the ALive street through the chapter`), merged into `game-world-visual-audit` without editing parent engine/UI/story/package files.

Harness: `scripts/v6/art/visual-audit-embedded.mjs`; machine evidence in `docs/v6/visual-audit/embedded-regression-metadata.json`; screenshots in `docs/v6/visual-audit/screenshots/embedded-*.png`.

## Verdict

The embedded HomeOrigin, IIT Patna, and Delhi/ALive scenes are a major visual improvement: they read as handmade clay places rather than isolated circular dioramas, the platform disks are gone, the continuous ground and central paths mostly connect, mobile HUD framing remains clean, and the new hand bob stays low in the frame without covering the center view.

I applied three lane-scoped art integration fixes while auditing:

1. **ALive road continuity:** extended embedded street geometry from 13.8 to 17.8 art-local units, about 32 world units after the parent scale, so the stone road now reaches the chapter gate/bridge instead of ending early with a grass gap (`embedded-alive-road-exit.png`, `embedded-mobile-alive-road-390.png`).
2. **ALive duplicate atmosphere/sensors:** in embedded mode, suppressed the standalone opaque mote spheres and decorative pre-placed sensor posts. The continuous world already supplies smoke particles and the real interactive sensor visuals, so the street is cleaner and no longer implies the sensors are already installed (`embedded-alive-road-entry.png`).
3. **Scatter/furniture clipping:** added reusable circular `avoid` support to `useScatterInstances` and applied it around the origin desk/house/planter plus IIT facade/benches/path. Close views are cleaner (`embedded-origin-study-notebook-align.png`, `embedded-iit-facade-court.png`).

## Collision and path results

Real forward-key probes, desktop high quality:

| probe | result |
|---|---|
| origin center x `0/±0.5` | **pass** — all cross from z `9.5` to about `-11.1` |
| IIT campus gate x `-4.7/-5.1/-4.3` | **pass** — all cross through the gate to about z `-41.4` |
| IIT main center x `0/±0.5` | **blocked** — all stop around z `-48.5`, just before the terminal table |
| ALive road center x `0/+0.7` | **blocked** — stop around z `-138.1`, just before sensor one |
| ALive road x `-0.7` | **pass** — crosses to z `-142.46` |

These are not hard soft-locks because the player can steer around both objects, but they are direct centerline obstructions in the main walking path.

## Remaining prioritized issues

### P1 — IIT terminal table blocks the center spine and still reads like a floating slab

Evidence: `embedded-collision-iit-center.png`, `embedded-iit-terminal-align.png`.

The terminal artifact/table at local approximately `(x=0.2,z=-5.5)` sits almost exactly on the continuous center path. Straight probes at x `0`, `+0.5`, and `-0.5` all stop before it. Visually, the tabletop/screen is also legless from several angles, so it reads as a floating blue slab rather than a grounded campus object.

Minimal parent-side fix: move the terminal/table to one side of the spine, reduce/remove its collision circle, or rotate it into a small side alcove. Add simple legs or a grounded plinth if it remains a table.

### P1 — ALive sensor one blocks the road center

Evidence: `embedded-collision-alive-road.png`, `embedded-alive-sensor-one-align.png`.

Sensor one at local approximately `(x=0.5,z=-6.8)` sits in the stone road. Straight x `0` and `+0.7` probes stop before it; x `-0.7` passes. This makes the main road feel accidentally blocked rather than deliberately routed.

Minimal parent-side fix: move the sensor interaction to the road edge, or mark this small sensor non-colliding while keeping the interactive visual/prompt.

### P2 — Origin lamp and notebook positions are horizontally correct but visually misaligned in height/attachment

Evidence: `embedded-origin-lamps-align.png`, `embedded-origin-study-notebook-align.png`.

The three origin interaction positions now land on the real lane lamps and study desk in x/z, which is a large improvement. However:

- the white interaction lamp marker sits midway up the black post while the actual yellow lamp globe is higher and offset sideways, creating a two-bulb read;
- the notebook memory visual floats beneath the scaled study desk surface rather than resting on it.

Minimal parent-side fix: either hide/shrink the generic lamp orb when a real prop exists and use a small base/pole ring instead, or move the interaction visual to the actual globe height/offset. Raise the notebook memory visual to the desktop surface, roughly y `0.9` in continuous-world local space.

### P2 — Outer ALive sensors lack street context

Evidence: `embedded-alive-sensor-zero-align.png`.

Sensor zero at `(x=-7.2,z=2.8)` is grounded and visible, but it stands alone in empty grass outside the facade canyon. It does not yet read as “the crossing.” Sensor three is likely similar on the opposite side. The center sensor has strong road context; the outer two need either nearby crossings/street furniture or positions closer to the road edge.

### P2 — Mobile origin framing hides most of the embedded home scene

Evidence: `embedded-mobile-origin-390.png`.

At 390px the continuous path is clear and touch controls do not overlap, but the embedded home/study cluster is mostly cropped at the left edge. Desktop framing is much stronger. Minimal parent-side fix: shift the embedded origin cluster slightly toward the center, rotate it toward the path, or add a near-center sign/planter sightline that leads the player left.

### P3 — Chapter-edge ground discs still create floating-island continuity artifacts

Evidence: visible at the right/background of `embedded-alive-facade-scale.png` and several wide shots.

The embedded scenes themselves no longer have circular platform disks, but neighboring zone ground ellipses can still read as thin floating islands behind them. This is a continuous-world parent issue rather than an art-scene paste artifact. It is most noticeable in ALive because the street canyon opens sideways.

## Visual quality assessment

- **Origin:** integrated and warm; no pasted circular base. The house, study desk, lamps, trees, stones, and continuous grass read as one handmade courtyard. The younger echo is large in the first desktop view but does not block the center path.
- **IIT:** the brick facade, entrance gate, trees, benches, lamps, and plaque read clearly at first-person scale. The campus gate collision and visual opening agree. Remaining clutter is much reduced after the scatter avoidance fix.
- **ALive:** strongest embedded transformation after the lane fixes. The road now reads continuous, facades frame the street, mobile framing is clean, and duplicate sensor/mote noise is removed. Remaining weakness is object placement logic, not the core art integration.
- **Hand bob:** `embedded-hand-bob-moving-origin.png` and `embedded-hand-bob-moving-alive-road.png` show the hand/notebook staying low and peripheral while moving. No center-view occlusion regression.

## Renderer workload

Median desktop high-quality samples after the lane fixes:

| shot | draw calls | triangles | software fps |
|---|---:|---:|---:|
| origin wide entrance | 163 | 114,106 | 17.9 |
| origin study close | 113 | 93,886 | 16.3 |
| IIT wide entrance | 165 | 119,842 | 19.0 |
| IIT facade/court | 147 | 112,990 | 17.6 |
| ALive road entry | 151 | 98,090 | 19.3 |
| ALive road mid | 129 | 91,920 | 19.1 |
| ALive road exit | 100 | 63,704 | 26.9 |

Chrome is still using the software rasterizer in this environment, so FPS is not a real GPU measurement. Draw calls/triangles are the useful signals. Embedding the three deep scenes raises the wide-view workload compared with the earlier lightweight continuous world, but there were zero page errors and no obvious runtime instability.

## Files changed in this lane

- `scripts/v6/art/visual-audit-embedded.mjs` — embedded-scene audit harness
- `docs/v6/visual-audit/embedded-regression-metadata.json` — machine evidence
- `docs/v6/visual-audit/screenshots/embedded-*.png` — visual evidence
- `src/v6/art/environments/DelhiAliveStreets.tsx` — embedded road length, duplicate sensor/mote suppression
- `src/v6/art/environments/HomeOrigin.tsx` — furniture-aware scatter avoidance
- `src/v6/art/environments/IitPatnaCampus.tsx` — facade/path/bench-aware scatter avoidance
- `src/v6/art/instancing.tsx` — reusable scatter `avoid` support

No engine, UI, story, package, lockfile, or shared source files were edited.
