# v6 first-person visual/world-integration audit

Baselines audited:

- `v6-life-game@546a573` for the full desktop/mobile chapter pass. These captures remain valid for the chapters unchanged by the finale commit.
- `v6-life-game@6133db3` for the targeted workshop → FutureHorizon delta pass.

Method: real Chrome first-person capture through CDP against `localhost:5190`, using the public `window.__v6` audit hooks, real key events for movement probes, desktop 1440×900 and mobile 390×844 viewports, all chapters unlocked, high quality, reduced motion where inherited from the parent app. Evidence lives in `visual-audit/audit-metadata.json`, `visual-audit/delta-metadata.json`, `visual-audit/collision-followup.json`, and `visual-audit/screenshots/`.

Renderer caveat: Chrome used `ANGLE (Microsoft Basic Render Driver, D3D11)`, not the Tesla T4. FPS numbers below are therefore a software-rasterizer floor, not valid GPU-frame-time measurements. Draw calls and triangle counts are still useful renderer workload measurements.

## Executive verdict

The continuous world reads as a cohesive handmade clay journey and the start menu is strong on both desktop and mobile. Bridge continuity is generally good, the four non-workshop rear doors pass direct real-input probes, side-wall probes did not penetrate visible walls, and the FutureHorizon composition is attractive when approached through the workshop.

The remaining blockers are concentrated and fixable: the workshop rear exit is geometrically sealed by overlapping collision volumes, the finale gate accepts only a near-exact centerline, mobile HUD elements overlap, and several in-world labels/props are so large on the main sightline that they obscure the world they are labeling.

## Prioritized issues

### P0 — workshop rear doorway is not reliably reachable from the front of the room

**Chapter/position:** workshop, chapter index 7, chapter center z `-308`; player-expanded endpoints cluster at local `(x≈±1.79,z≈-4.26)` or on the table front plane `z≈-2.81`.

Evidence:

- `visual-audit/collision-followup.json` — 0/24 sprint sweeps crossed from the front half of the room through the rear doorway.
- `visual-audit/screenshots/latest-workshop-front-threshold.png` — visual route context.
- `visual-audit/screenshots/latest-workshop-door-lookback.png` — rear-side lookback context.
- `visual-audit/audit-metadata.json` probe `rear-door-real-input/workshop` ended with `deltaZ: 0` and `crossed: false` in the first-pass harness; that particular straight-line probe started inside the central obstacle, so the follow-up sweep above is the stronger evidence.

Geometry: the player-expanded central table occupies approximately `x±1.79`, `z[-4.39,-2.81]`; the player-expanded rear wall segments occupy approximately `|x|>0.92`, `z[-5.26,-4.26]`. These volumes overlap, so there is no robust connected centerline route around the table and back into the central doorway.

Minimal parent fix: do not change the doorway API. Replace the single conservative central workshop rectangle with per-desk/per-cluster collision proxies that leave a real lane, or otherwise reshape/shift that proxy until a real-input front-entrance → side-aisle → rear-door test crosses without precise wiggling. Re-run the sweep after the change.

### P0 — FutureHorizon gate collision is a needle-thread

**Chapter/position:** workshop/finale, local gate z `≈-12.53`; probes started at local z `-11.55`.

Evidence:

- `visual-audit/collision-followup.json` — exact `x=0` crossed to local z `-15.04`; `x=±0.15`, `±0.30`, and `±0.45` all stopped at local z `-12.01`.
- `visual-audit/screenshots/latest-future-gate-approach.png`
- `visual-audit/screenshots/latest-future-gate-threshold.png`

The visual opening is only slightly wider than the player radius, and the collision proxies are wider than the visible scaled posts. The result is a finale interaction that can feel like an invisible wall even though the path is technically open at exact center.

Minimal parent fix: reduce the post proxy half-width from `0.16` toward the scaled visual half-width (`≈0.10` or lower), move the post proxies slightly outward, or widen/open the visual gate panels. Target at least `0.8` world units of usable centerline width after the `0.34` player radius is applied.

### P1 — mobile HUD and touch controls overlap

**Viewport:** mobile 390×844, origin and workshop.

Measured DOM boxes from `visual-audit/audit-metadata.json`:

- `.v6-topline` bottom `104.8`; `.v6-objective` top `62` — overlap `42.8px`.
- `.v6-prompt` box `x97.5–292.5,y645.7–708`; joystick box `x24–136,y688–800` — overlap about `38.5×20px`.
- Touch buttons occupy `x296–368,y682–796`, close to the prompt but not overlapping it.

Evidence:

- `visual-audit/screenshots/mobile-origin-hud-touch-390.png`
- `visual-audit/screenshots/latest-mobile-workshop-door-390.png`

The mobile start menu itself is clean (`start-menu-mobile-390.png`); the overlap begins after entering play. The prompt also shows keyboard-centric `E` beside a separate touch `Use` button.

Minimal parent fix: in the mobile media query, place the objective below the measured top-line rather than at a fixed `+46px`; move the interaction prompt above the joystick or narrow/center it so its left edge starts after the stick; hide the `E` keycap on coarse pointers and use `Tap`/`Use` copy.

### P1 — in-world chapter labels dominate, duplicate the HUD, and mirror from behind

Examples:

- IIT terminal close, camera local `(0.1,-3.4)`: `visual-audit/screenshots/iit-terminal-close.png` — `IIT Patna` fills much of the upper screen and overlaps the objective area.
- Weekend mechanic close, camera local `(0.35,-1.65)`: `visual-audit/screenshots/weekend-mechanic-close.png` — `weekend desk` covers the laptop/upper room.
- Workshop front, camera local `(0,2.48)`: `visual-audit/screenshots/latest-workshop-front-threshold.png` — `The open classroom` duplicates the DOM objective and dominates the center.
- Workshop mobile door, camera local `(0,-4.28)`: `visual-audit/screenshots/latest-mobile-workshop-door-390.png` — the label fills the top quarter of the viewport and collides visually with the HUD.
- Finale lookback, camera local `(0,-15.9)`: `visual-audit/screenshots/latest-future-bridge-lookback.png` — the workshop label is mirrored because the plane is double-sided.

Minimal parent fix: shrink label widths/font planes, move them off the main walking axis or higher, fade them out within roughly 5–7m, and either disable backface rendering or hide labels when viewed from behind. Avoid repeating the exact DOM objective title in a central in-world label.

### P1 — camera-attached hand/notebook are too large in first person

Evidence: visible in nearly every gameplay capture; especially `iit-campus-center.png`, `alive-street-mid.png`, `ent-mechanic-close.png`, and mobile captures. The notebook is attached around `[-0.43,-0.43,-0.78]` and the hand/pen around `[0.44,-0.44,-0.78]`, scale `0.42`; both are cropped by the frame and consume the lower corners even when the player is trying to inspect small props.

Minimal parent fix: scale to roughly `0.28–0.32`, move slightly down/outward, or hide the notebook/hand while a close interaction prompt or touch controls are active.

### P1 — SignFlow hand sculpture blocks the main sightline and interaction view

**Chapter/position:** SignFlow, mechanic-close camera local `(0.55,-1.25)` looking toward `(0.2,-3.4)`.

Evidence:

- `visual-audit/screenshots/signflow-front-threshold.png` — the hand already dominates the center-right entrance view.
- `visual-audit/screenshots/signflow-mechanic-close.png` — the hand occupies roughly half the frame and obscures the signs/table.

Minimal parent fix: scale the hand sculpture down substantially and move it off the central walking axis, keeping the smaller landmark beads as the readable accessibility metaphor.

### P2 — interior floor scatter reads as outdoor debris indoors

**Example position:** weekend, camera local `(-2.55,-2.05)`.

Evidence: `visual-audit/screenshots/weekend-around-table-left.png` shows green grass cones/stones on the tile floor near the chair and table. Similar small green shards appear in other interior captures.

Minimal parent fix: mask zone scatter out of the interior room rectangles or use interior-specific scatter (paper bits, dust, small floor wear) inside room footprints.

### P2 — some interaction visuals duplicate or float away from their props

Examples:

- ALive sensor close, camera local `(-5.4,3.4)`: `visual-audit/screenshots/alive-sensor-close.png` — a grey sensor prop and a separate blue interactive sensor post stand side by side, reading as duplicate objects rather than one sensor becoming active.
- Ent mechanic close, camera local `(0.45,-1.35)`: `visual-audit/screenshots/ent-mechanic-close.png` — the floating mechanic icosahedron visually sits on the text label rather than clearly on the distributed-model bench.
- IIT terminal close: `visual-audit/screenshots/iit-terminal-close.png` — the tiny artifact/marker is hard to distinguish from the large blue terminal slab.

Minimal parent fix: attach interaction visuals directly to existing props, or remove duplicate static props when an interactive node represents the same object. Keep the floating motion amplitude small and below label planes.

### P2 — rear portals are inconsistent in readability

Positive: workshop now reads as a real portal because FutureHorizon is visible through it (`latest-workshop-front-threshold.png`). CoAgent also reads better because the rear frame uses a strong accent color (`coagent-mechanic-close.png`).

Remaining issue: from the front of Ent and parts of SignFlow/weekend, the rear wall still reads as flat cream panels until the player is already inside the opening. Example: Ent front threshold camera local `(0,1.93)`, `visual-audit/screenshots/ent-front-threshold.png`.

Minimal parent fix: keep the same doorway geometry but use darker/accent casing, a recessed shadow plane, and a continuous floor runner visible from the entrance. Do not widen the openings further; the current widths already make close-up frames leave the camera frustum.

### P2 — workshop students are outside while classroom seats read empty

`workshop-student-a` and `workshop-student-b` are at local z `+4.1`; the room front is around z `+2.0`, so they stand outside the classroom they belong to. The classroom interior itself reads mostly empty in `visual-audit/screenshots/latest-workshop-front-threshold.png`.

Minimal parent fix: move the two student archetypes inside near side aisles/desks, or move one outside as a greeter and one inside as a seated/standing questioner.

### P3 — finale becomes visually empty beyond the gate

At camera local `(0,-13.4)`, `visual-audit/screenshots/latest-future-beyond-gate.png` is mostly blank cream sky with only a narrow ground strip. The lookback is strong (`latest-future-bridge-lookback.png`), but forward continuation has no destination.

This may be intentional openness. If it is not intentional, add a small endcap moment/loop-back interaction or stop the walkable path before the empty stretch.

### P3 — gate lintels can read as a clipping band when approached

Example: weekend bridge-forward camera local `(0,-12.9)`, `visual-audit/screenshots/weekend-bridge-forward.png`. The overhead gate beam becomes a thick horizontal band across the top of the frame. This is physically consistent with passing under a gate, but the fixed first-person pitch makes it read flatter than intended.

Minimal parent fix: raise lintels slightly or slim their depth; not urgent.

## Collision and continuity checks that passed

- Direct rear-door real-input probes crossed for weekend, SignFlow, Ent, and CoAgent; see `audit-metadata.json` collision probes and `*-collision-door-after.png` captures.
- Right-side wall probes did not penetrate visible side walls in any of the five interior rooms.
- Bridge seam probes crossed successfully for tested chapter indexes 0, 2, and 4.
- No page errors or unhandled rejections were captured in the full pass.

## Measured renderer workload

Full-pass median samples at `546a573` (continuous parent world, not isolated art scenes):

| chapter/view set | draw calls p50 range | triangles p50 range |
|---|---:|---:|
| origin | 101–145 | 40,894–57,018 |
| IIT | 120–168 | 80,422–97,170 |
| ALive | 104–147 | 59,762–74,606 |
| weekend | 85–141 | 32,830–83,436 |
| SignFlow | 75–130 | 52,196–104,714 |
| Ent | 71–128 | 53,924–97,884 |
| CoAgent | 68–131 | 44,672–82,266 |
| workshop before finale | 19–64 | 11,602–41,760 |

Targeted `6133db3` workshop/finale samples:

| view | draw calls p50 | triangles p50 | software fps p50 |
|---|---:|---:|---:|
| workshop front threshold | 84 | 92,208 | 14.9 |
| workshop rear-door approach | 67 | 89,014 | 21.1 |
| through workshop door | 62 | 86,718 | 21.6 |
| FutureHorizon open field | 42 | 64,882 | 23.6 |
| FutureHorizon gate approach | 39 | 60,286 | 25.1 |
| beyond gate | 27 | 51,486 | 59.9 |

Performance notes:

- The largest full-pass sample was 168 draw calls / 97,170 triangles at the IIT entrance; the largest triangle sample was 104,714 at the SignFlow entrance.
- Adding FutureHorizon roughly raised the workshop rear-view workload from the baseline 49 draw calls / 38,310 triangles to 67 draw calls / 89,014 triangles in comparable rear-door views. This is expected for a new dense scene but is the main measured workload increase.
- The software rasterizer produced 8.7–29.5 fps in dense views and about 58–60 fps in sparse views. Do not treat these as production GPU numbers; re-measure in a GPU-backed Chrome session before accepting any 120fps conclusion.

## Positive observations

- Start menu desktop and mobile are clean, warm, and readable (`start-menu-desktop-1440.png`, `start-menu-mobile-390.png`).
- Bridge compositions generally sell the continuous journey well, especially `weekend-bridge-forward.png` and `latest-future-bridge-lookback.png`.
- Workshop → FutureHorizon is the strongest portal sequence in the current build when viewed from the front (`latest-workshop-front-threshold.png`).
- No duplicate art-scene characters were observed inside the parent-mounted interiors; the `includeCharacters={false}` integration is doing its job.
