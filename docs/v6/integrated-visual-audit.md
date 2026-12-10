# Integrated first-person visual audit — `v6-life-game@76ea57d`

Lane branch: `game-world-visual-audit`  
Harnesses: `scripts/v6/art/visual-audit-integrated.mjs`, `scripts/v6/art/collision-spotcheck.mjs`, `scripts/v6/art/capture-future-check.mjs`  
Machine evidence: `docs/v6/visual-audit/integrated-audit-metadata.json`, `docs/v6/visual-audit/collision-spotcheck.json`  
Screenshots: `docs/v6/visual-audit/screenshots/integrated-*.png`, `future-check-*.png`, `alive-check-sensor-zero-footpath.png`

## Verdict

No P0 defect found. The compact boot loader, fresh start menu, ALive state-driven route ribbon, workshop student placement, FutureHorizon gate, and mobile touch spacing are all materially improved. The audit produced zero page/runtime errors.

I applied only art/audit-scope fixes in this lane:

1. **Weekend desk composition:** moved and slightly reduced the desk chair so it no longer fills the center of the first interior view (`integrated-weekend-threshold-1440.png`).
2. **FutureHorizon gate:** raised the posts/lintel so the close threshold no longer becomes a solid brown band across the upper viewport (`future-check-gate-threshold.png`).
3. **FutureHorizon depth:** centered/extended the ascending stepping-stone path and pushed clouds behind the gate so the horizon reads intentional rather than empty or clipped (`future-check-gate-approach.png`).
4. **ALive outer sensor context:** added flat handmade footpath stones and small trees in embedded mode so the outer sensors are less isolated (`alive-check-sensor-zero-footpath.png`).

## What now passes

- **Boot/first load:** loader is visible immediately at about 180ms and reads `shaping the clay world`; fresh desktop and mobile start menus fit without clipping (`integrated-boot-early-1440.png`, `integrated-start-menu-1440.png`, `integrated-mobile-start-menu-390.png`).
- **Mobile HUD/touch spacing:** measured zero overlap among objective/topline, prompt, joystick, and touch buttons at 390×844. In the workshop prompt state, prompt bottom is y 670; joystick starts y 688; buttons start y 682 with horizontal separation.
- **ALive route feedback:** before sensors the road has no route line; after one sensor a faint curved blue ribbon appears; after all three it becomes strong and the completion toast appears (`integrated-alive-route-before-1440.png`, `integrated-alive-route-one-sensor-1440.png`, `integrated-alive-route-all-sensors-1440.png`).
- **Workshop composition:** students are inside the classroom, seated at the workstation rows, and no longer read as outdoor duplicates (`integrated-workshop-students-inside-1440.png`).
- **Future gate collision:** real-input forward probes pass at x `0`, `+0.3`, and `-0.3`, all ending near z `-323.04` from z `-319.55`.
- **Origin center path:** real-input probes pass at x `0/±0.5`, ending around z `-11.04` to `-11.10`.
- **Runtime stability:** zero browser/page errors across the integrated audit.

## Remaining defects, ranked

### P1 — IIT terminal still blocks the direct center path

Evidence: `collision-spotcheck.json`, prior visual reference `embedded-collision-iit-center.png`.

Real-input probes from z `-34.5` stop before the terminal/table at:

- x `0` → z `-48.479`
- x `+0.5` → z `-48.503`
- x `-0.5` → z `-48.729`

None crosses the target z `< -53`. This is not a hard soft-lock because the player can steer around it, but the main continuous spine is visually and physically obstructed. The table still also reads somewhat like a floating slab.

Minimal parent-side fix: move the terminal interaction/table at least 1.1 units sideways, reduce/remove the collision circle, or give it a side-alcove placement plus visible legs/plinth.

### P1 — ALive sensor one still blocks the center/right road line

Evidence: `collision-spotcheck.json`, `integrated-alive-route-before-1440.png`.

Real-input probes from z `-121.8`:

- x `0` stops at z `-138.185`
- x `+0.7` stops at z `-138.036`
- x `-0.7` passes to z `-142.418`

The sensor at approximately `(x=0.5,z=-6.8)` remains a centerline obstacle in the stone road.

Minimal parent-side fix: move sensor one to the road edge or make this small sensor non-colliding while keeping the prompt/interaction radius.

### P1 — ALive “smog thins” feedback is weaker than the route feedback

Evidence: compare `integrated-alive-route-before-1440.png`, `integrated-alive-route-one-sensor-1440.png`, and `integrated-alive-route-all-sensors-1440.png`.

The blue route ribbon state change is clear. The smoke/haze change is much less clear because the two large `HazeVeil` layers keep constant opacity; only the small dust-point opacity changes. The active sensor visual also remains subtle: in `integrated-alive-sensor-zero-after-1440.png` the sensor head still reads close to the inactive off-white state at normal viewing distance.

Minimal parent-side fix: scale the two ALive `HazeVeil` opacities down with placed sensor count and strengthen `SensorVisual` active feedback with a clearer accent color, emissive ring, or small point light.

### P1 — Important characters still loom or crop awkwardly in first-person views

Evidence:

- `integrated-origin-entrance-1440.png`: younger echo dominates the center-left foreground of the first gameplay view.
- `integrated-iit-entrance-1440.png`: campus student is cropped at the right edge as a large foreground figure.
- `integrated-alive-route-before-1440.png`: commuter is cropped at the left edge.
- `integrated-workshop-rear-door-1440.png`: future echo is very large at the right side of the finale doorway view.

The clay figures are well made, but their current scale/positions make them feel like foreground obstacles rather than people embedded in the scenes.

Minimal parent-side fix: either scale `CharacterNode` figures down slightly, around `0.82–0.88`, or move these specific characters another 1–2 units laterally away from the entrance sightlines while rotating them toward the path.

### P2 — Origin notebook memory still floats below the study desk surface

Evidence: `integrated-origin-study-1440.png`.

The notebook interaction visual is horizontally aligned with the desk but vertically sits underneath the desktop, with its ring visible below the table rather than paper resting on the surface.

Minimal parent-side fix: raise the `origin-notebook` interaction visual to the scaled desktop surface, roughly y `0.9` in continuous-world local coordinates, or replace it with a small paper decal exactly on the table.

### P2 — HUD objective sometimes covers in-world gate/signage sightlines

Evidence: `integrated-iit-campus-gate-1440.png`.

When approaching the IIT gate, the fixed objective card overlaps the upper center of the view where the campus gate sign sits. The information is readable enough, but the handmade sign and DOM objective compete.

Minimal parent-side fix: fade or compress the objective card while the player is inside a gate/sign approach band, or move it slightly higher/smaller on desktop.

### P2 — Mobile origin framing still crops most of the handmade home cluster

Evidence: `integrated-mobile-origin-hud-390.png`.

At 390×844 the central stones/path are clear and controls fit, but the home/study cluster is mostly at the far left edge and the upper half of the frame is empty sky. IIT/ALive/mobile workshop frames are stronger.

Minimal parent-side fix: shift the embedded origin cluster slightly toward center, rotate it toward the player path, or lower the default mobile camera pitch/horizon composition a little.

### P3 — Workshop student close-up is improved but still cramped

Evidence: `integrated-workshop-student-close-1440.png`.

Student A is now inside and visible at a desk, but the face/body are partly occluded by the laptop and foreground desk edge at close range. This is acceptable, not a blocker.

Minimal parent-side fix: move Student A a small amount backward or rotate the upper body toward the aisle.

### P3 — Outer ALive sensor context is better but still sparse

Evidence: `alive-check-sensor-zero-footpath.png`.

The new footpath stones/tree help ground sensor zero, but the area remains wide empty grass and the path does not yet read as a strong pedestrian crossing. Sensor three likely has the same issue on the opposite side.

Minimal parent-side fix, if desired: move outer sensors closer to the road edge or add crossing/curb geometry in the continuous zone rather than relying only on art-scene footpath stones.

### P3 — Mobile start screen still leads with desktop control copy

Evidence: `integrated-mobile-start-menu-390.png`.

The mobile menu fits and looks good, but it still shows `WASD / arrows — move`, `Mouse — look`, and `E — interact` before the touch-control note.

Minimal parent-side fix: on coarse pointers, replace those three lines with `Drag — look`, `Left stick — move`, `Use — interact`.

### P3 — Distant zone ellipses still read as floating islands in some wide views

Evidence: visible in `integrated-alive-route-before-1440.png` and some origin/IIT wide shots.

The embedded scenes themselves now read handmade and integrated, but neighboring zone ground ellipses can still appear as thin floating islands in the distance.

Minimal parent-side fix: soften ellipse edges, lower them farther below the horizon, or use fog/ground-color transitions to hide hard rims.

## Mobile measurements at 390×844

- Start menu card: x `18`, width `366.6`, y `169.1`, height `505.7`; fits viewport.
- Workshop prompt: x `114–276`, y `627.9–670`.
- Joystick: x `24–136`, y `688–800`.
- Touch buttons: x `296–368`, y `682–796`.
- Measured overlaps: `0` for objective/topline, prompt/stick, prompt/buttons, objective/chapter-card, stick/buttons.

## Renderer workload

Median desktop high-quality samples:

| view | draw calls | triangles |
|---|---:|---:|
| origin entrance | 163 | 112,698 |
| IIT entrance | 165 | 118,434 |
| weekend threshold | 138 | 103,946 |
| ALive route before | 144 | 96,304 |
| ALive route all sensors | 144 | 97,008 |
| workshop students inside | 100 | 105,230 |
| workshop rear door | 66 | 94,940 |
| Future gate approach | 42 | 68,242 |

Chrome still uses the software rasterizer in this environment, so FPS is not a valid GPU measurement. Draw calls/triangles are the meaningful workload signal. The first two embedded outdoor chapters remain the heaviest views.

## Validation

- `corepack pnpm exec tsc -p . --noEmit` passed after the final art edits.
- `corepack pnpm build` passed in 16.16s after the integrated art edits.
- Integrated audit runtime errors: `0`.
- Sensor route states were driven by direct state flags for deterministic visual comparison; this validates rendering/feedback but is not a substitute for a physical `E` interaction playthrough.
