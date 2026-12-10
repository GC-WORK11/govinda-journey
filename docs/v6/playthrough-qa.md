# V6 deep real-browser playthrough QA

Branch: `game-playthrough-qa`<br>
Full regression baseline: `v6-life-game` `3865839` (`Embed deep origin campus and street environments`)<br>
Focused final baseline: `v6-life-game` `e5d0e35` (`Extend the ALive street through the chapter`)<br>
Result artifacts: `/tmp/v6-playthrough-3865839-desktop-fixed.json`, `/tmp/v6-playthrough-3865839-mobile-fixed.json`, `/tmp/v6-alive-e5d0e35-desktop.json`, `/tmp/v6-alive-e5d0e35-mobile.json`


## Parent integration result on `76ea57d`

The exact ALive route-feedback issue above was fixed in the parent integration. The embedded street no longer renders its illustrative always-on route in game mode; the continuous world now renders a curved state-driven route ribbon above the extended street, with opacity driven by the three real sensor flags.

Focused validation after the fix:

| viewport | result | checks | route feedback | smog feedback | console/page errors |
|---|---:|---:|---:|---:|---:|
| desktop | PASS | 20/20 | PASS | PASS | 0/0 |
| mobile | PASS | 20/20 | PASS | PASS | 0/0 |

Full validation on the integrated commit:

| viewport | result | checks | chapters | frame p50/p95 | draw calls p50/p95 | heap delta |
|---|---:|---:|---:|---:|---:|---:|
| desktop 1440×900 | PASS | 229/229 | 8/8 | 1.0 / 1.5 ms | 88 / 104 | −1.01 MB |
| mobile 390×844 | PASS | 218/218 | 8/8 | 0.9 / 1.5 ms | 66 / 90 | −0.75 MB |

Collision contract on the integrated commit: PASS, 14,000 samples, zero mismatches, exact=true, 3,941,665 resolutions/s.

## Method and honesty boundary

`scripts/v6/qa/playthrough.mjs` drives real Chrome over raw CDP. It uses real keyboard events, mouse movement, pointer lock, touch events, DOM hit testing, and real mechanic-button clicks. It does not use puppeteer and never calls game-state mutators. `window.__v6.teleport` is used only to place the player near the next interaction or collision setup; progress is then made through the real interaction/control path.

The harness is data-driven where possible. `scripts/v6/qa/worldGeometry.mjs` compiles the runtime chapter/collision modules directly, so obstacle positions, gate planes, chapter spacing, zone radii, and bridge widths come from the shipped source instead of hard-coded probe copies. `scripts/v6/qa/pathing.mjs` builds a 0.3m occupancy grid over those same solids, inflates them by a 0.42m test radius, runs BFS, simplifies line-of-sight waypoints, and then executes those routes with real input. Waypoint completion uses along-track progress plus perpendicular error so high-speed movement cannot jump past a small radial target between CDP polls.

Chrome is launched with hardware GL flags including `--enable-gpu`, `--ignore-gpu-blocklist`, and `--use-angle=gl-egl`; prior direct WebGL renderer probing reported `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Chrome is also launched with frame limiting and GPU vsync disabled, so every FPS/frame-time number here is an unlocked-headless engineering upper bound, not proof of physical display-vsync smoothness.

Run commands:

```bash
node scripts/v6/qa/playthrough.mjs --mode=desktop --out=/tmp/v6-playthrough-3865839-desktop-fixed.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --out=/tmp/v6-playthrough-3865839-mobile-fixed.json
node scripts/v6/qa/playthrough.mjs --mode=desktop --alive-only --out=/tmp/v6-alive-e5d0e35-desktop.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --alive-only --out=/tmp/v6-alive-e5d0e35-mobile.json
node scripts/v6/perf/collision-contracts.mjs /tmp/v6-collision-contracts-e5.json
npx tsc -p . --noEmit
npm run build
```

## Baseline split

The full regression was deliberately finished on `3865839` after the parent reported that `e5d0e35` was only a cosmetic/non-logic delta. The QA branch was then rebased cleanly onto `e5d0e35` and only the cheap focused ALive visual/collision probe was rerun there. That focused probe passes collision and reachability but exposes one real visual-feedback regression, so `e5d0e35` is not fully green.

## Full `3865839` regression result

| viewport | result | checks | failed checks | chapters | console/page errors |
|---|---:|---:|---:|---:|---:|
| desktop 1440×900 | PASS | 229/229 | 0 | 8/8 | 0/0 |
| mobile 390×844 touch emulation | PASS | 218/218 | 0 | 8/8 | 0/0 |

Check totals differ because desktop owns the weekend/future-gate collision cases while mobile owns the explicit touch-Use release regression. Both viewports run the full eight-chapter playthrough, mechanics, negative checks, persistence, pause/reset, journal/finale, bridges, chapter center-route connectivity, ALive visual validation, and composed-world performance measurement.

## Chapter matrix on `3865839`

| chapter/system | desktop | mobile |
|---|---:|---:|
| origin lamps, notebook, memories, characters, echo rule | PASS | PASS |
| IIT artifacts, memory, characters | PASS | PASS |
| weekend memories, characters, build-order mechanic | PASS | PASS |
| ALive sensors, smog thinning, cleaner-route feedback | PASS | PASS |
| Sign-Flow memories, characters, sign matching | PASS | PASS |
| Ent memories, characters, shard balancing | PASS | PASS |
| Co-Agent memories, characters, evidence draft | PASS | PASS |
| workshop memories, characters, questions | PASS | PASS |
| gates and bridge traversal after each completion | PASS | PASS |
| finale visible with 3 links | PASS | PASS |
| journal mid/final open, facts, links | PASS | PASS |
| pause/resume | PASS | PASS |
| reset progress/start position | PASS | PASS |
| positional save/continue | PASS | PASS |
| console/page errors | PASS: 0/0 | PASS: 0/0 |

Final journal evidence on both viewports: 8 sections, 8 complete, 0 locked, 24 fact rows, 19 links. Positional save/continue restored exactly `x=3.25`, `z=5.75` on both viewports.

## Deep-world reachability and collision evidence

### Origin, IIT, and ALive center connectivity

| chapter | direct center line | collision-free route | evidence |
|---|---:|---:|---|
| origin | clear | PASS | 2 waypoints, real-input traversal completed |
| IIT | blocked by embedded interior geometry | PASS | 3 waypoints, local detour near `x=1.5,z=-6.3`, real-input traversal completed |
| ALive | blocked by embedded street geometry | PASS | 3 waypoints, local detour near `x=-0.6,z=-7.2`, real-input traversal completed |

The IIT/ALive direct-center result is not counted as a defect because a collision-free route exists and all interactions remain reachable. It is still important level-design evidence: the exact center line is not clear in those two chapters.

### Origin embedded-home collision

The data-driven origin solid-prop probe selected the large embedded desk/bed box automatically from compiled collision data. Real keyboard forward movement stopped at `x=-4.6`, `z=-2.0570787441169336`; the computed collision front edge was `-2.06`. This matches the expected `z≈-2.0596` endpoint within floating-point/movement tolerance.

### Weekend interior collision

| check | result | measured stop/pass position |
|---|---:|---|
| center desk blocks forward movement | PASS | world z `−90.378` |
| right side wall blocks strafing | PASS | x `3.9886` |
| rear wall blocks at non-door x | PASS | world z `−94.460` |
| center rear doorway allows passage | PASS | world z `−92.623` after passing the wall plane |

### Workshop center aisle

Real forward movement crosses the classroom from front to rear through the center aisle:

| viewport | result | evidence |
|---|---:|---|
| desktop | PASS | z `-305.85` to `-313.704` in 1.432s |
| mobile touch joystick | PASS | z `-305.85` to `-313.377` in 2.153s |

### FutureHorizon gate offsets

Desktop real-keyboard gate-offset probes pass exactly:

| lateral offset | expected | result | measured local z |
|---:|---:|---:|---:|
| `0` | pass through center | PASS | `-15.036` |
| `-0.38` | pass slightly left of center | PASS | `-15.031` |
| `+0.38` | pass slightly right of center | PASS | `-15.031` |
| `-0.70` | blocked by left post | PASS | `-12.006` |
| `+0.70` | blocked by right post | PASS | `-12.006` |

### ALive facade collision

On both desktop and mobile, a real strafe into the right embedded facade stops at x `3.3396–3.3398`, within 0.001m of the computed inner collision edge `3.34`. This validates the extended street facade collision after the deep-world integration.

## Focused `e5d0e35` ALive probe

| check | desktop | mobile |
|---|---:|---:|
| ALive center route connects | PASS | PASS |
| right facade collision | PASS | PASS |
| all 3 sensor prompts/dialogues/flags | PASS | PASS |
| sensor count drives smog/route state | PASS: count 3 | PASS: count 3 |
| smog feedback thins | PASS | PASS |
| dynamic cleaner-route feedback becomes visible | FAIL | FAIL |
| console/page errors | 0/0 | 0/0 |
| focused total | 19/20 | 19/20 |

## Negative checks on `3865839`

| negative check | desktop | mobile | evidence |
|---|---:|---:|---|
| locked first gate blocks bridge | PASS | PASS | stopped at z `−14.079` desktop / `−14.080` mobile while target was `−17` |
| echo before lamps does not grant completion flag | PASS | PASS | first line: “The courtyard is still dim.” |
| wrong build order resets/rejects | PASS | PASS | mechanic remained open |
| wrong sign/action rejected | PASS | PASS | mechanic remained open |
| over-capacity shard assignment rejected | PASS | PASS | Linux GPU remained `7 / 8 memory` |
| noisy evidence does not complete draft | PASS | PASS | finish control absent |
| wrong workshop answer does not complete | PASS | PASS | wrong answer marked, chapter not completed |
| dialogue advance does not instantly reopen | PASS | PASS | every close-no-reopen check passed |

## ALive visual feedback evidence

On `3865839`, the harness captured real composited screenshots before and after placing the three sensors, decoded the PNGs, compared fixed screen regions, and verified the three sensor flags driving smog/route opacity:

| viewport | route blue-score delta | smog luminance change | result |
|---|---:|---:|---:|
| desktop | +2.820 | +2.308 | PASS |
| mobile | +5.221 | +3.848 | PASS |

On `e5d0e35`, the same probe still passes smog feedback but route feedback no longer changes measurably:

| viewport | route blue-score delta | smog luminance change | result |
|---|---:|---:|---:|
| desktop | −0.014 | +2.309 | ROUTE FAIL / smog PASS |
| mobile | −0.026 | +3.829 | ROUTE FAIL / smog PASS |

Reference screenshots: `/tmp/v6-alive-desktop-before.png`, `/tmp/v6-alive-desktop-after.png`, `/tmp/v6-alive-mobile-before.png`, `/tmp/v6-alive-mobile-after.png`. In the `e5d0e35` before image, a blue route ribbon is already visible before any sensor is placed; after all three sensors the composited route region is effectively unchanged even though the state count is 3.

## Performance: real composed world on `3865839`

Latest hardware-GL unlocked-headless measurements, taken while moving forward in the final composed chapter after the full playthrough:

| metric | desktop 1440×900 | mobile 390×844 |
|---|---:|---:|
| result vs 120fps p50/p95 `<8.33ms` budget | PASS | PASS |
| frames sampled | 3,252 | 3,284 |
| average FPS, unlocked | 1,020.7 | 1,017.2 |
| frame time p50 | 1.00 ms | 1.00 ms |
| frame time p95 | 1.20 ms | 1.20 ms |
| frame time p99 | 1.30 ms | 1.30 ms |
| player CPU p50/p95 | 0.00 / 0.10 ms | 0.00 / 0.10 ms |
| draw calls p50/p95 | 81 / 104 | 66 / 74 |
| triangles p50/p95 | 92,058 / 100,698 | 90,648 / 93,058 |
| forced-GC heap end | 44.51 MB | 44.41 MB |
| forced-GC heap delta | −1.16 MB | −1.76 MB |
| measured forward travel | −19.744 m | −12.728 m |
| renderer pixel ratio | 1.0 | 1.5 |

The 120fps p50/p95 engineering budget passes on both viewports by a wide margin in this environment. These numbers remain honest unlocked-headless upper bounds, not physical device-vsync proof.

## Control evidence on `3865839`

Desktop:

- keyboard W movement: `−1.7181m`
- quick tap movement: `−0.5509m`
- pointer lock engaged; mouse-look yaw delta `−0.18rad`
- jump rise `0.7275m`, landed at eye height
- embedded origin prop blocked forward movement at z `−2.0571`

Mobile:

- touch joystick movement: `−1.6016m`
- touch look yaw delta: `−0.2475rad`
- `mobile-touch-use-release-safe` passed: dialogue opened 137ms after release and remained at index 0 in the early and late samples
- Pause hit target is the real `BUTTON`; pause, resume, journal, and reset all pass
- reset restores exactly `(0,10.5)` and clears all progress

## Exact issue found by the lane and later fixed

1. `e5d0e35` ALive cleaner-route feedback was not visible as a state change. Reproduction: run `node scripts/v6/qa/playthrough.mjs --mode=desktop --alive-only`; all three real sensor interactions complete and `sensorCount=3`, but the decoded route-region blue-score delta is `−0.0137` desktop / `−0.0261` mobile instead of a positive visible change. Two art/world causes are visible in source: `src/v6/art/environments/DelhiAliveStreets.tsx:66` renders a blue `RouteRibbon` even before sensors are placed, and the extended street bed at `src/v6/art/environments/DelhiAliveStreets.tsx:43` is scaled by `1.8` at `src/v6/world/ZoneEnvironment.tsx:181`, putting its top above the separate state-driven route plane at y `0.035` in `src/v6/world/ZoneEnvironment.tsx:188-190`. The dynamic feedback plane is therefore occluded or visually swamped by always-on route art. This is art/world ownership, so it was not edited in this lane.

No engine/input/collision/fixed-step/pointer/touch/performance defect remained unfixed in the full `3865839` regression. The sole ALive art-feedback defect was fixed and revalidated on `76ea57d` as documented above.

## Parent integration result on `406c96e`

Commit `406c96e` integrates the embedded visual audit/art fixes, the boot-loader and route-opacity harness updates, and parent level-design fixes for the two direct-center obstructions reported by the visual lane:

- IIT terminal/table moved to x `2.8`, collision moved with it, and the table now has a grounded plinth plus legs.
- ALive sensors moved to x `-3.0`, `2.0`, and `3.0`; collision moved with them, leaving the main stone road center clear while keeping the sensors at the street edge.
- Origin notebook memory raised onto the desk surface.
- ALive embedded road continuity, duplicate-sensor suppression, duplicate-mote suppression, and furniture-aware scatter avoidance integrated from the visual lane.

Validation after integration:

| validation | result |
|---|---:|
| focused ALive desktop | PASS, 21/21 |
| focused ALive mobile | PASS, 21/21 |
| full desktop real-browser playthrough | PASS, 230/230, 8/8 chapters, 0 errors |
| full mobile real-browser playthrough | PASS, 219/219, 8/8 chapters, 0 errors |
| collision contract | PASS, 14,000 samples, 0 mismatches, exact=true |
| desktop frame time p50/p95/p99 | 1.00 / 1.30 / 1.70 ms |
| mobile frame time p50/p95/p99 | 1.00 / 1.30 / 1.60 ms |
| desktop draw calls p50/p95 | 83 / 104 |
| mobile draw calls p50/p95 | 66 / 90 |
| heap delta after forced GC | negative on both viewports |

A separate unlocked-headless WebGL spot check on the machine's Tesla T4 (`ANGLE/NVIDIA Tesla T4`) measured approximately 683fps at origin, 617fps at IIT, 536fps at ALive, 619fps at Ent, and 650fps at workshop while stationary after warm-up. These are hardware-GL unlocked-headless upper bounds, not physical display-vsync proof, but they are far above the 120fps engineering budget.

## Validation status

- `npx tsc -p . --noEmit`: PASS on rebased `e5d0e35` branch
- `npm run build`: PASS on rebased `e5d0e35` branch (`6.59s`)
- collision contract: PASS, 14,000 samples, zero mismatches, 3,607,504 resolutions/s (`0.277µs` per resolution)
- desktop full real-browser playthrough on `3865839`: PASS, 229/229 checks; newer `406c96e`: PASS, 230/230 checks
- mobile full real-browser playthrough on `3865839`: PASS, 218/218 checks; newer `406c96e`: PASS, 219/219 checks
- focused ALive probe on `e5d0e35`: 19/20 desktop and 19/20 mobile; sole failure is the art-owned dynamic route-feedback visibility issue above
