# V6 deep real-browser playthrough QA

Branch: `game-playthrough-qa`<br>
Regression baseline: `v6-life-game` `406c96e` (`Integrate embedded visual audit fixes`)<br>
Result artifacts: `/tmp/v6-playthrough-406c96e-desktop.json`, `/tmp/v6-playthrough-406c96e-mobile.json`, `/tmp/v6-connectivity-406c96e-desktop.json`, `/tmp/v6-connectivity-406c96e-mobile.json`, `/tmp/v6-alive-406c96e-desktop.json`, `/tmp/v6-alive-406c96e-mobile.json`

## Result

`406c96e` is green end-to-end in the composed game. The edge-placement batch fixed the previous center-spine blockers without introducing regressions:

| viewport | focused connectivity | focused ALive | full playthrough | chapters | console/page errors |
|---|---:|---:|---:|---:|---:|
| desktop 1440×900 | PASS 7/7 | PASS 21/21 | PASS 230/230 | 8/8 | 0/0 |
| mobile 390×844 touch emulation | PASS 7/7 | PASS 21/21 | PASS 219/219 | 8/8 | 0/0 |

Check totals differ because desktop owns extra collision geometry probes while mobile owns touch-specific regression probes. Both viewports run the same eight-chapter playthrough, mechanics, negative checks, persistence, pause/reset, journal/finale, bridge traversal, center-route connectivity, ALive visual validation, and composed-world performance measurement.

Exact unfixed runtime issues: none. Exact unfixed harness issues: none.

## Method and honesty boundary

`scripts/v6/qa/playthrough.mjs` drives real Chrome over raw CDP. It uses real keyboard events, mouse movement, pointer lock, touch events, DOM hit testing, JavaScript-dialog handling, and real mechanic-button clicks. It does not use puppeteer and never calls game-state mutators. `window.__v6.teleport` is used only to place the player near the next interaction or collision setup; progress is then made through the real interaction/control path.

The harness is data-driven where possible. `scripts/v6/qa/worldGeometry.mjs` compiles the runtime chapter/collision modules directly, so obstacle positions, gate planes, chapter spacing, zone radii, and bridge widths come from shipped source instead of hard-coded probe copies. `scripts/v6/qa/pathing.mjs` builds a 0.3m occupancy grid over those same solids, inflates them by a 0.42m test radius, runs BFS, simplifies line-of-sight waypoints, and executes those routes with real input. Waypoint completion uses along-track progress plus perpendicular error so high-speed movement cannot jump past a small radial target between CDP polls.

The lane-only harness delta on this branch is `centerSpineBlockers` reporting in connectivity checks: when a center route is blocked, the JSON now names the compiled collision obstacles crossing the spine. This is diagnostic metadata only and does not alter runtime behavior.

Chrome is launched with hardware GL flags including `--enable-gpu`, `--ignore-gpu-blocklist`, and `--use-angle=gl-egl`; prior direct WebGL renderer probing reported `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Chrome is also launched with frame limiting and GPU vsync disabled, so every FPS/frame-time number here is an unlocked-headless engineering upper bound, not proof of physical display-vsync smoothness.

Run commands:

```bash
node scripts/v6/qa/playthrough.mjs --mode=desktop --out=/tmp/v6-playthrough-406c96e-desktop.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --out=/tmp/v6-playthrough-406c96e-mobile.json
node scripts/v6/qa/playthrough.mjs --mode=desktop --connectivity-only --out=/tmp/v6-connectivity-406c96e-desktop.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --connectivity-only --out=/tmp/v6-connectivity-406c96e-mobile.json
node scripts/v6/qa/playthrough.mjs --mode=desktop --alive-only --out=/tmp/v6-alive-406c96e-desktop.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --alive-only --out=/tmp/v6-alive-406c96e-mobile.json
node scripts/v6/perf/collision-contracts.mjs /tmp/v6-collision-contracts-406c96e.json
npx tsc -p . --noEmit
npm run build
```

## Boot loader regression

The harness installs a pre-navigation `MutationObserver`, applies CDP network throttling, navigates to a fresh first load, and verifies that the fallback loader becomes visible before world hooks exist.

| viewport | boot result | observed text | first observed at | waited |
|---|---:|---|---:|---:|
| desktop full run | PASS | `THE JOURNEY OF GOVINDA` / `shaping the clay world` | 5.178s | 6.816s |
| mobile full run | PASS | same | 5.181s | 6.769s |

## Chapter matrix on `406c96e`

| chapter/system | desktop | mobile |
|---|---:|---:|
| origin lamps, notebook, memories, characters, echo rule | PASS | PASS |
| IIT artifacts, terminal, memory, characters | PASS | PASS |
| weekend memories, characters, build-order mechanic | PASS | PASS |
| ALive sensors, smog thinning, cleaner-route feedback | PASS | PASS |
| Sign-Flow memories, characters, sign matching | PASS | PASS |
| Ent memories, characters, shard balancing | PASS | PASS |
| Co-Agent memories, characters, evidence draft | PASS | PASS |
| workshop memories, students, characters, questions | PASS | PASS |
| gates and bridge traversal after each completion | PASS | PASS |
| finale visible with 3 links | PASS | PASS |
| journal mid/final open, facts, links | PASS | PASS |
| pause/resume | PASS | PASS |
| reset progress/start position | PASS | PASS |
| positional save/continue | PASS | PASS |
| boot loader before world | PASS | PASS |
| console/page errors | PASS: 0/0 | PASS: 0/0 |

Final journal evidence on both viewports: 8 sections, 8 complete, 0 locked, 24 fact rows, 19 links. Positional save/continue restored exactly `x=3.25`, `z=5.75` on both viewports. Reset restored exactly `(0,10.5)` and cleared all progress.

## Edge-placement verification

The parent edge-placement goals are verified by real input and compiled collision data:

| target | result | evidence |
|---|---:|---|
| IIT center spine passable/clear | PASS | direct center line clear; no center-spine blockers; 2-waypoint real-input traversal completed |
| ALive center road clear | PASS | direct center line clear; no center-spine blockers; 2-waypoint real-input traversal completed |
| IIT terminal reachability | PASS | `iit-artifact-1` prompt appears at exact terminal setup `x=2.8`, world z `-47.9` on first attempt |
| origin raised notebook reachability | PASS | `origin-notebook` prompt appears at exact setup `x=-7.15`, z `0.75` on first attempt |
| ALive sensors off center | PASS | all three sensor prompts/dialogue/flags pass |
| boot loader | PASS | observed before world on both viewports |
| ALive route feedback | PASS | decoded composited screenshots show positive route blue-score deltas on both viewports |

Focused connectivity results on `406c96e`:

| chapter/viewport | direct center clear | center-spine blockers | real-input route | desktop elapsed | mobile elapsed |
|---|---:|---:|---:|---:|---:|
| origin | true | `[]` | 2 waypoints | 3.793s | 6.119s |
| IIT | true | `[]` | 2 waypoints | 3.796s | 6.101s |
| ALive | true | `[]` | 2 waypoints | 3.795s | 6.121s |

The mobile endpoint differences are small positive along-track remainders (`0.024–0.089m`) within the harness completion tolerance; perpendicular error is zero. Desktop endpoints overshoot by approximately `0.121m` in the direction of travel, also within tolerance.

### Interaction-density observation, not a failure

Because the new ALive sensor positions are intentionally near the facades, two first approach candidates can prioritize a nearby character/memory rather than the sensor: sensor one's north candidate first sees `commuter`; sensor three's north candidate first sees `alive-map`. The south candidates show the intended sensor prompt and all interactions complete. This does not block play or completion, but it is useful level-design evidence if parent/art lanes want wider interaction separation.

## Collision and traversal evidence

### Origin embedded-home collision

The data-driven origin solid-prop probe selected the large embedded desk/bed box automatically from compiled collision data. Real keyboard forward movement stops at the computed collision edge rather than passing through the prop.

### Weekend interior collision

Desktop real-input probes pass for the center desk, right side wall, rear wall, and center rear doorway. These checks are unchanged and green on `406c96e`.

### Workshop center aisle and students

Real forward movement crosses the classroom from front to rear through the center aisle on desktop and mobile. Both students are reachable at their split positions:

| target | desktop | mobile | evidence |
|---|---:|---:|---|
| workshop student A at `x=-2.95,z=-2.2` | PASS | PASS | prompt appears on first exact approach |
| workshop student B at `x=2.95,z=-2.2` | PASS | PASS | prompt appears on first exact approach |
| center aisle traversal | PASS | PASS | front-to-rear real-input movement passes |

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

On both desktop and mobile, a real strafe into the right embedded facade stops at x `3.3396–3.3398`, within 0.001m of the computed inner collision edge `3.34`. The extended continuous street collision remains exact after the road/scatter visual fixes.

## Negative checks on `406c96e`

| negative check | desktop | mobile | evidence |
|---|---:|---:|---|
| locked first gate blocks bridge | PASS | PASS | stopped at z `−14.079` desktop while target was `−17`; gate plane `−14.08` |
| echo before lamps does not grant completion flag | PASS | PASS | first line: “The courtyard is still dim.” |
| wrong build order resets/rejects | PASS | PASS | mechanic remained open |
| wrong sign/action rejected | PASS | PASS | mechanic remained open |
| over-capacity shard assignment rejected | PASS | PASS | Linux GPU remained `7 / 8 memory` |
| noisy evidence does not complete draft | PASS | PASS | finish control absent |
| wrong workshop answer does not complete | PASS | PASS | wrong answer marked, chapter not completed |
| dialogue advance does not instantly reopen | PASS | PASS | every close-no-reopen check passed |

## ALive visual feedback evidence

The harness captures real composited screenshots before and after placing the three sensors, decodes the PNGs, compares fixed screen regions, and verifies the three sensor flags driving smog/route opacity.

Full-run measurements:

| viewport | route blue-score delta | smog luminance change | result |
|---|---:|---:|---:|
| desktop | +3.510 | +2.295 | PASS |
| mobile | +6.415 | +3.801 | PASS |

Reference screenshots: `/tmp/v6-alive-desktop-before.png`, `/tmp/v6-alive-desktop-after.png`, `/tmp/v6-alive-mobile-before.png`, `/tmp/v6-alive-mobile-after.png`. The curved blue route is absent before interaction and clearly visible after the three real sensor interactions; the extended street no longer occludes or pre-renders that state-driven feedback.

## Performance: real composed world on `406c96e`

Latest hardware-GL unlocked-headless measurements, taken while moving forward in the final composed chapter after the full playthrough:

| metric | desktop 1440×900 | mobile 390×844 |
|---|---:|---:|
| result vs 120fps p50/p95 `<8.33ms` budget | PASS | PASS |
| frames sampled | 3,418 | 3,113 |
| average FPS, unlocked | 1,072.3 | 977.1 |
| frame time p50 | 0.90 ms | 1.00 ms |
| frame time p95 | 1.10 ms | 1.44 ms |
| frame time p99 | 1.40 ms | 1.70 ms |
| player CPU p50/p95 | 0.00 / 0.10 ms | 0.00 / 0.10 ms |
| draw calls p50/p95 | 81 / 104 | 66 / 90 |
| triangles p50/p95 | 92,058 / 100,698 | 90,648 / 98,250 |
| forced-GC heap end | 45.06 MB | 44.81 MB |
| forced-GC heap delta | −0.69 MB | −0.24 MB |
| measured forward travel | −19.797 m | −12.682 m |
| renderer pixel ratio | 1.0 | 1.5 |

The 120fps p50/p95 engineering budget passes on both viewports by a wide margin in this environment. These numbers remain honest unlocked-headless upper bounds, not physical device-vsync proof.

## Control evidence on `406c96e`

Desktop:

- keyboard movement, quick tap, pointer lock, mouse look, jump/landing, interaction key, dialogue close, bridge traversal, and collision probes all pass
- measured final movement: `−19.797m`
- pause hit target is the real `BUTTON`

Mobile:

- touch joystick movement: `−1.571m`
- touch look yaw delta: `−0.2475rad`
- `mobile-touch-use-release-safe` passed: dialogue opened 114ms after release and remained at index 0 in early and late samples
- Pause hit target is the real `BUTTON`; pause, resume, journal, and reset all pass
- reset restores exactly `(0,10.5)` and clears all progress

## Validation status

- `npx tsc -p . --noEmit`: PASS on `406c96e`-rebased QA branch
- `npm run build`: PASS in `6.36s`
- collision contract: PASS, 14,000 samples, zero mismatches, exact=true, 3,955,510 resolutions/s (`0.253µs` per resolution)
- focused connectivity probe: PASS 7/7 desktop and 7/7 mobile
- focused ALive probe: PASS 21/21 desktop and 21/21 mobile
- desktop full real-browser playthrough: PASS 230/230 checks
- mobile full real-browser playthrough: PASS 219/219 checks

## Lane patch classification

No runtime-source patch was made in this round. No harness defect was found during the `406c96e` regression. The only QA-lane diff over `origin/v6-life-game` is the diagnostic `centerSpineBlockers` reporting in `scripts/v6/qa/playthrough.mjs` plus this documentation.
