# V6 focused visual regression — `77e2b54`

Baseline: `v6-life-game@77e2b54` (`Polish interaction props and in-world signage`), plus two lane-scoped art fixes documented below.

Harness: `scripts/v6/art/visual-audit-regression.mjs`; generated evidence in `docs/v6/visual-audit/regression-metadata.json` and `docs/v6/visual-audit/screenshots/`.

## Verdict

The parent fixes substantially resolve the original blockers. The workshop center aisle is now directly walkable, the future gate has enough lateral clearance, mobile HUD overlap is fixed, ALive sensors are grounded/singular, labels no longer dominate or mirror, the foreground hand/notebook is reduced, and the SignFlow hand is no longer a screen-filling obstruction.

Two lane art fixes were applied after the first regression capture:

1. `FutureHorizon`: raised the gate posts/lintel so the beam no longer crosses the first-person eye line, and moved the sun/rings farther beyond the walkable exit boundary.
2. `WeekendBuilderDesk`: moved the desk lamp slightly inward and reduced its scale so it reads less like a floating balloon in close side views.

## Passed regression checks

### Workshop center aisle and rear exit

Real forward-key collision probes now cross directly through the central aisle and rear doorway:

| start x | before z | after z | result |
|---:|---:|---:|---|
| 0 | -306.400 | -315.753 | passed |
| ±0.25 | -306.400 | about -315.7/-315.8 | passed |
| ±0.40 | -306.400 | about -315.8 | passed |

Evidence: `regression-collision-workshop-center-after.png`, `regression-workshop-center-aisle.png`, `regression-workshop-judge-aisle.png`, `regression-workshop-through-door.png`.

### FutureHorizon gate width

| start x | after z | result |
|---:|---:|---|
| 0 | -323.040 | passed |
| ±0.30 | -323.036 | passed |
| ±0.40 | -323.033 | passed |
| ±0.45 | -320.010 | blocked |

Usable input width is therefore about 0.8 world units, exactly at the target minimum. The center/±0.3 lanes have comfortable margin; ±0.4 is near the edge but passes.

Before lane art repair, the lintel crossed the camera at eye height (`prefix-77e2b54-future-gate-lintel-clipping.png`). After repair, the beam remains visible across the upper viewport only while passing under the gate, as expected for an arch; the center view, sun, and path remain readable (`regression-future-gate-threshold.png`, `regression-future-gate-approach.png`).

### Mobile HUD and prompt spacing

At 390×844 coarse pointer:

- top line bottom: 54 px; objective top: 62 px — 8 px vertical separation, no overlap
- prompt bottom: 670 px; stick top: 688 px — 18 px vertical separation, no overlap
- prompt is horizontally separated from the touch buttons
- the desktop `E` keycap is no longer shown in mobile prompts

Evidence: `regression-mobile-workshop-door-390.png`, `regression-mobile-origin-hud-touch-390.png`.

### SignFlow interaction readability

The hand sculpture is reduced/off-axis and no longer blocks the mechanic or laptop. The front threshold view is legible, and the side route around the table shows a clean interior floor. Evidence: `regression-signflow-front-threshold.png`, `regression-signflow-mechanic-close.png`, `regression-signflow-around-table-left.png`.

### Sensor props, labels, and foreground occlusion

- The ALive sensor visual now has one grounded post; the duplicate floating post is gone (`regression-alive-sensor-grounded.png`).
- In-world chapter labels fade with distance and no longer dominate close interior views; close weekend/SignFlow shots no longer show the large central label obstruction.
- The foreground hand/notebook is reduced enough that it reads as a first-person prop rather than a screen-covering object.
- Interior grass filtering appears visually fixed. Remaining green shapes inside weekend are the intentional potted plant/tree or outdoor greenery visible through openings, not obvious meadow scatter leaking through the floor.

## Remaining issues

### P2 — Workshop students are inside but visually awkward

`regression-workshop-student-a-close.png` confirms Student A is now inside the classroom and the interaction prompt appears. However, the student stands close to the side wall and is partly occluded by the foreground chair silhouette from natural first-person angles. Minimal parent-side improvement: move each student slightly inward/forward or seat them at visible side workstations, then angle them toward the center aisle.

### P3 — Future gate usable width is exactly at the low end

The gate passes at ±0.4 but blocks at ±0.45. This is acceptable, but there is little spare margin. Optional parent-side polish: pull each post collision proxy another 0.05–0.1 unit outward or visually funnel the path center with stones. Do not narrow it again.

### P3 — Close-range lintel still fills the upper viewport

This is no longer a blocker because it no longer crosses the eye line or covers the center view. It is expected arch behavior at close range, but if the parent wants a softer feel, raise the beam another 0.15–0.25 art-local units or make it thinner.

## Renderer workload

Median renderer workload at desktop high quality:

| shot | draw calls | triangles | software fps |
|---|---:|---:|---:|
| ALive sensor | 27 | 12,182 | 26.2 |
| workshop entrance/students | 84 | 94,458 | 17.8 |
| workshop center aisle | 82 | 92,250 | 16.2 |
| workshop rear approach | 66 | 89,360 | 23.1 |
| future gate approach | 39 | 60,286 | 28.4 |
| SignFlow front threshold | 124 | 104,658 | 13.2 |
| SignFlow side/table | 72 | 52,190 | 13.3 |

Chrome reports the Microsoft Basic Render Driver in this audit environment, so FPS is only a software-rasterizer floor. Draw calls and triangles are the meaningful workload signals. There is no regression spike versus the prior focused measurements; SignFlow remains the densest interaction view.

## Files changed in this lane

- `scripts/v6/art/visual-audit-regression.mjs` — focused regression harness
- `docs/v6/visual-audit/regression-metadata.json` — machine-readable evidence
- `docs/v6/visual-audit/screenshots/regression-*.png` — visual evidence
- `src/v6/art/environments/FutureHorizon.tsx` — art-only gate clearance/sun placement fix
- `src/v6/art/environments/WeekendBuilderDesk.tsx` — art-only lamp scale/placement fix

No engine, UI, story, package, lockfile, or shared source files were edited.
