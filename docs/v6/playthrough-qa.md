# V6 deep real-browser playthrough QA

Branch: `game-playthrough-qa`<br>
Regression baseline: `v6-life-game` `c8c28be` (`Add reactive world feedback and visual polish`)<br>
Result artifacts: `/tmp/v6-playthrough-c8c28be-desktop.json`, `/tmp/v6-playthrough-c8c28be-mobile.json`, `/tmp/v6-origin-c8c28be-desktop.json`, `/tmp/v6-origin-c8c28be-mobile.json`, `/tmp/v6-connectivity-c8c28be-desktop.json`, `/tmp/v6-connectivity-c8c28be-mobile.json`, `/tmp/v6-alive-c8c28be-desktop.json`, `/tmp/v6-alive-c8c28be-mobile.json`

## Result

`c8c28be` is green end-to-end in the composed game. The origin lamp base-marker alignment, reactive world feedback, ALive visual changes, and immersion/perf additions did not break the eight-chapter real-user playthrough:

| viewport | focused origin | focused connectivity | focused ALive | full playthrough | chapters | console/page errors |
|---|---:|---:|---:|---:|---:|---:|
| desktop 1440×900 | PASS 23/23 | PASS 8/8 | PASS 23/23 | PASS 232/232 | 8/8 | 0/0 |
| mobile 390×844 touch emulation | PASS 23/23 | PASS 8/8 | PASS 23/23 | PASS 221/221 | 8/8 | 0/0 |

Check totals differ because desktop owns extra collision geometry probes while mobile owns touch-specific regression probes. Both viewports run the same eight-chapter playthrough, mechanics, negative checks, persistence, pause/reset, journal/finale, bridge traversal, center-route connectivity, ALive visual validation, hardware-renderer validation, and composed-world performance measurement.

Exact unfixed runtime issues: none. Exact unfixed harness issues: none.

## Method and honesty boundary

`scripts/v6/qa/playthrough.mjs` drives real Chrome over raw CDP. It uses real keyboard events, mouse movement, pointer lock, touch events, DOM hit testing, JavaScript-dialog handling, and real mechanic-button clicks. It does not use puppeteer and never calls game-state mutators. `window.__v6.teleport` is used only to place the player near the next interaction or collision setup; progress is then made through the real interaction/control path.

The harness is data-driven where possible. `scripts/v6/qa/worldGeometry.mjs` compiles the runtime chapter/collision modules directly, so obstacle positions, gate planes, chapter spacing, zone radii, and bridge widths come from shipped source instead of hard-coded probe copies. `scripts/v6/qa/pathing.mjs` builds a 0.3m occupancy grid over those same solids, inflates them by a 0.42m test radius, runs BFS, simplifies line-of-sight waypoints, and executes those routes with real input. Waypoint completion uses along-track progress plus perpendicular error so high-speed movement cannot jump past a small radial target between CDP polls.

Chrome is launched with hardware GL flags including `--enable-gpu`, `--ignore-gpu-blocklist`, and `--use-angle=gl-egl`. It is also launched with frame limiting and GPU vsync disabled, so every FPS/frame-time number here is an unlocked-headless engineering upper bound, not proof of physical display-vsync smoothness.

## Hardware renderer identity

The QA harness now probes the live game canvas, not a detached substitute canvas, and records the result both at viewport level and inside the performance object:

| field | desktop and mobile value |
|---|---|
| WebGL context | `webgl2` |
| canvas source | `game-canvas` |
| renderer wrapper | `WebKit WebGL` |
| unmasked renderer | `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` |
| unmasked vendor | `Google Inc. (NVIDIA Corporation)` |
| hardware accelerated | true |
| software renderer match | false |
| NVIDIA/Tesla match | true |

This explicitly rules out SwiftShader/llvmpipe-style software rendering for the reported performance evidence.

Run commands:

```bash
node scripts/v6/qa/playthrough.mjs --mode=desktop --out=/tmp/v6-playthrough-c8c28be-desktop.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --out=/tmp/v6-playthrough-c8c28be-mobile.json
node scripts/v6/qa/playthrough.mjs --mode=desktop --origin-only --out=/tmp/v6-origin-c8c28be-desktop.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --origin-only --out=/tmp/v6-origin-c8c28be-mobile.json
node scripts/v6/qa/playthrough.mjs --mode=desktop --connectivity-only --out=/tmp/v6-connectivity-c8c28be-desktop.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --connectivity-only --out=/tmp/v6-connectivity-c8c28be-mobile.json
node scripts/v6/qa/playthrough.mjs --mode=desktop --alive-only --out=/tmp/v6-alive-c8c28be-desktop.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --alive-only --out=/tmp/v6-alive-c8c28be-mobile.json
node scripts/v6/perf/collision-contracts.mjs /tmp/v6-collision-contracts-c8c28be.json
npx tsc -p . --noEmit
npm run build
```

## Boot loader regression

The harness installs a pre-navigation `MutationObserver`, applies CDP network throttling, navigates to a fresh first load, and verifies that the fallback loader becomes visible before world hooks exist.

| viewport | boot result | observed text | first observed at | waited |
|---|---:|---|---:|---:|
| desktop full run | PASS | `THE JOURNEY OF GOVINDA` / `shaping the clay world` | 5.188s | 6.979s |
| mobile full run | PASS | same | 5.169s | 6.902s |

## Chapter matrix on `c8c28be`

| chapter/system | desktop | mobile |
|---|---:|---:|
| origin lamps, notebook, memories, characters, echo rule | PASS | PASS |
| IIT artifacts, terminal, memory, characters | PASS | PASS |
| weekend memories, characters, build-order mechanic | PASS | PASS |
| ALive sensors, smog/haze thinning, cleaner-route feedback | PASS | PASS |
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
| live-game-canvas hardware renderer identity | PASS | PASS |
| console/page errors | PASS: 0/0 | PASS: 0/0 |

Final journal evidence on both viewports: 8 sections, 8 complete, 0 locked, 24 fact rows, 19 links. Positional save/continue restored exactly `x=3.25`, `z=5.75` on both viewports. Reset restored exactly `(0,10.5)` and cleared all progress.

## Origin lamp and notebook verification

The lamp interaction positions in shipped chapter data are now y `0.42`; the notebook remains y `0.98`. Real keyboard/touch interaction probes pass on both viewports:

| target | shipped position | desktop prompt/dialogue/flag | mobile prompt/dialogue/flag |
|---|---|---:|---:|
| `origin-lamp-0` | `[-6.45, 0.42, 4.2]` | PASS | PASS |
| `origin-lamp-1` | `[-4.6, 0.42, 2.45]` | PASS | PASS |
| `origin-lamp-2` | `[-2.75, 0.42, 0.65]` | PASS | PASS |
| `origin-notebook` | `[-7.15, 0.98, -0.85]` | PASS | PASS |

Every lamp prompt appeared on the first exact approach in the focused origin probe; the notebook also appeared on the first exact approach. The summary flags `origin-lamp-0`, `origin-lamp-1`, `origin-lamp-2`, and `seen-origin-notebook` were all true after real interaction. Focused origin totals: PASS 23/23 desktop and PASS 23/23 mobile.

## Connectivity verification

Focused connectivity on `c8c28be`:

| chapter | direct center clear | center-spine blockers | real-input route | desktop elapsed | mobile elapsed |
|---|---:|---:|---:|---:|---:|
| origin | true | `[]` | 2 waypoints | 3.797s | 6.126s |
| IIT | true | `[]` | 2 waypoints | 3.800s | 6.206s |
| ALive | true | `[]` | 2 waypoints | 3.810s | 6.113s |

Small along-track endpoint differences remain within the harness completion tolerance; perpendicular error is zero or near-zero (`0.0037m` maximum). The center spine remains intentionally clear after the visual/footpath grounding changes.

## ALive interaction-density classification

The previous observation is now classified with a close-range real-browser probe. At a distant 1.6m north setup, sensor one can still prioritize `commuter`, and sensor three can still prioritize `alive-map`, because the scan chooses the nearest valid prompt. That is prompt prioritization, not a UX blocker: at physically clear close positions around each sensor, the intended sensor prompt wins.

Close-range results on both desktop and mobile:

| sensor | collision-free close candidates | positions where sensor prompt wins | classification |
|---|---:|---:|---|
| `alive-sensor-0` | 3 | 3 | prioritization only, not blocking |
| `alive-sensor-1` | 4 | 4 | direct |
| `alive-sensor-2` | 4 | 4 | prioritization only, not blocking |

The west close candidate for sensor zero is correctly collision-blocked by the facade geometry and is therefore not a valid standing position. QA reporting was adjusted to make this distinction explicit; no runtime edit was needed.

## Collision and traversal evidence

### Origin embedded-home collision

The data-driven origin solid-prop probe selected the large embedded desk/bed box automatically from compiled collision data. Real keyboard forward movement stops at `x=-4.6`, `z=-2.0571`; computed box front edge is `-2.06`.

### Weekend interior collision

Desktop real-input probes pass for the center desk, right side wall, rear wall, and center rear doorway. These checks are green on `c8c28be`.

### Workshop center aisle and students

Real forward movement crosses the classroom from front to rear through the center aisle on desktop and mobile:

| viewport | result | evidence |
|---|---:|---|
| desktop | PASS | z `-305.85` to `-313.704` in 1.431s |
| mobile touch joystick | PASS | z `-305.85` to `-313.635` in 2.221s |

Both students remain reachable at `x=±2.95`, local z `-2.2`, with first-approach prompts on both viewports.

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

Focused ALive probes pass on both viewports. A real strafe into the right embedded facade stops at x `3.3396` desktop / `3.3398` mobile, within 0.001m of the computed inner collision edge `3.34`.

## Negative checks on `c8c28be`

| negative check | desktop | mobile | evidence |
|---|---:|---:|---|
| locked first gate blocks bridge | PASS | PASS | stopped at z `−14.079` desktop / `−14.080` mobile while target was `−17`; gate plane `−14.08` |
| echo before lamps does not grant completion flag | PASS | PASS | first line: “The courtyard is still dim.” |
| wrong build order resets/rejects | PASS | PASS | mechanic remained open |
| wrong sign/action rejected | PASS | PASS | mechanic remained open |
| over-capacity shard assignment rejected | PASS | PASS | Linux GPU remained `7 / 8 memory` |
| noisy evidence does not complete draft | PASS | PASS | finish control absent |
| wrong workshop answer does not complete | PASS | PASS | wrong answer marked, chapter not completed |
| dialogue advance does not instantly reopen | PASS | PASS | every close-no-reopen check passed |

## ALive visual feedback evidence

The harness captures real composited screenshots before and after placing the three sensors, decodes the PNGs, compares fixed screen regions, and verifies the three sensor flags driving route/smog state. The new dynamic haze thinning remains visible in addition to the route feedback.

Full-run measurements:

| viewport | route blue-score delta | smog luminance change | smog edge change | result |
|---|---:|---:|---:|---:|
| desktop | +2.286 | +2.278 | −0.786 | PASS |
| mobile | +5.890 | +3.772 | −1.247 | PASS |

Reference screenshots: `/tmp/v6-alive-desktop-before.png`, `/tmp/v6-alive-desktop-after.png`, `/tmp/v6-alive-mobile-before.png`, `/tmp/v6-alive-mobile-after.png`. The curved blue route is clearly visible after the three real sensor interactions, and the smog/haze field measurably thins.

## Performance: real composed world on `c8c28be`

Latest hardware-GL unlocked-headless measurements, taken while moving forward in the final composed chapter after the full playthrough. Renderer identity is recorded in the same performance object: `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` from the live game canvas.

| metric | desktop 1440×900 | mobile 390×844 |
|---|---:|---:|
| result vs 120fps p50/p95 `<8.33ms` budget | PASS | PASS |
| frames sampled | 2,879 | 3,138 |
| average FPS, unlocked | 903.6 | 955.0 |
| frame time p50 | 1.10 ms | 1.00 ms |
| frame time p95 | 1.40 ms | 1.20 ms |
| frame time p99 | 1.50 ms | 1.40 ms |
| player CPU p50/p95 | 0.00 / 0.10 ms | 0.00 / 0.10 ms |
| draw calls p50/p95 | 86 / 111 | 73 / 97 |
| triangles p50/p95 | 90,506 / 101,154 | 91,104 / 98,706 |
| forced-GC heap end | 45.08 MB | 45.53 MB |
| forced-GC heap delta | −1.41 MB | +0.24 MB |
| measured forward travel | −19.744 m | −12.737 m |
| renderer pixel ratio | 1.0 | 1.5 |

The 120fps p50/p95 engineering budget passes on both viewports by a wide margin in this environment. The small positive mobile forced-GC heap delta (`+0.24MB`) is recorded honestly but did not correlate with a frame-time, control, error, or regression failure. These numbers remain honest unlocked-headless upper bounds, not physical device-vsync proof.

## Control evidence on `c8c28be`

Desktop:

- keyboard W movement: `−1.7181m`
- quick tap movement: `−0.5509m`
- pointer lock engaged; mouse-look yaw delta `−0.18rad`
- jump rise `0.7275m`, landed at eye height
- embedded origin prop blocked forward movement at z `−2.0571`
- pause hit target is the real `BUTTON`

Mobile:

- touch joystick movement: `−1.6016m`
- touch look yaw delta: `−0.2475rad`
- `mobile-touch-use-release-safe` passed: dialogue opened 140ms after release and remained at index 0 in early and late samples
- Pause hit target is the real `BUTTON`; pause, resume, journal, and reset all pass
- reset restores exactly `(0,10.5)` and clears all progress

## Validation status

- `npx tsc -p . --noEmit`: PASS on the `c8c28be`-rebased QA branch
- `npm run build`: PASS in `6.33s`
- collision contract: PASS, 14,000 samples, zero mismatches, exact=true, 3,642,777 resolutions/s (`0.275µs` per resolution)
- focused origin lamp/notebook probe: PASS 23/23 desktop and 23/23 mobile
- focused connectivity probe: PASS 8/8 desktop and 8/8 mobile
- focused ALive probe: PASS 23/23 desktop and 23/23 mobile
- desktop full real-browser playthrough: PASS 232/232 checks
- mobile full real-browser playthrough: PASS 221/221 checks

## Lane patch classification

No runtime-source patch was made in this round. No runtime defect was found during the `c8c28be` regression. QA-lane changes are limited to `scripts/v6/qa/playthrough.mjs` and this documentation:

1. record the actual hardware WebGL renderer from the live game canvas in viewport and performance JSON;
2. record interaction target positions in prompt evidence;
3. add the focused `--origin-only` lamp/notebook probe;
4. add close-range ALive sensor-density reporting so distant prompt prioritization is not misclassified as a UX blocker.

## Follow-up: immersion-defect integration batch

After the `c8c28be` report above, the parent integrated the reactive-immersion audit fixes: two-sided ALive sensor dots, stronger dynamic smog thinning, quieter/repositioned Sign-Flow and Co-Agent completion wisps, a less intrusive ALive commuter position, handmade HazeVeil alpha texture, Future Horizon composition improvements, and the weekend chair adjustment.

A fresh full real-browser regression on that integration batch passed:

| viewport | full playthrough | chapters | console/page errors |
|---|---:|---:|---:|
| desktop 1440×900 | PASS 232/232 | 8/8 | 0/0 |
| mobile 390×844 touch emulation | PASS 221/221 | 8/8 | 0/0 |

Hardware renderer remained `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` from the live game canvas. Frame-time budget evidence remained far inside the unlocked-headless 120fps engineering budget: desktop p50/p95/p99 `1.10/1.80/2.20ms`; mobile `1.10/1.50/1.80ms`. Draw calls remained modest: desktop p50/p95 `86/111`; mobile `73/97`. These remain unlocked-headless upper bounds, not physical display-vsync proof.

## Follow-up: quality, shadows, gates, and mobile controls

This batch wired scene quality and `prefers-reduced-motion` through the embedded chapter environments, moved the directional shadow target with the current chapter, enabled soft shadows in `auto`/`high`, softened dust/smoke points, animated opening gate slats, made mechanic progress reactive, added journal return-to-place travel, added analog touch-stick speed, and switched mobile start instructions to touch-first copy.

Focused real-browser checks:

- origin completion opened the gate with the slats visibly lifting/fading instead of popping;
- opening the journal and choosing `Return to this place` teleported from origin to IIT at `(0,-34)` and closed the journal;
- journal return spawn points were collision-clear at `(0, chapterZ+10)` for all eight chapters;
- TypeScript passed;
- production build passed in `8.15s`.

Fresh full real-browser regression on the batch:

| viewport | full playthrough | chapters | console/page errors |
|---|---:|---:|---:|
| desktop 1440×900 | PASS 232/232 | 8/8 | 0/0 |
| mobile 390×844 touch emulation | PASS 221/221 | 8/8 | 0/0 |

Hardware renderer remained `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` from the live game canvas. Frame-time evidence remained inside the unlocked-headless 120fps engineering budget: desktop p50/p95/p99 `1.60/2.40/2.82ms`; mobile `1.50/2.50/4.09ms`. Draw calls remained modest: desktop p50/p95 `86/111`; mobile `68/95`. These remain unlocked-headless upper bounds, not physical display-vsync proof.

## Follow-up: completion restore and mobile shadow budget

The independent production QA lane added a no-teleport real-input production harness and found one live defect: an eight-chapter completed save restored chapter state and position, but not the completion overlay. `finished` now initializes from the already-persisted `chapters.workshop` invariant. A focused local real-browser reload proof passed with `finished=true`, 8/8 chapters, `phase=playing`, and `.v6-finale` visible after Continue; TypeScript passed. Automatic quality on coarse-pointer/mobile devices now disables dynamic shadow rendering unless the player explicitly chooses `high`, preserving the visual upgrade on desktop while protecting real mobile frame rate. Chapter completion now also uses the existing completion chime consistently for both required-flag chapters and mechanic chapters. Sprinting now eases the camera field of view open for stronger speed feedback. A focused real-touch check passed: coarse-pointer prompts say `Tap Use — …`, and tapping Pause with a real touchscreen event shows touch-specific controls instead of desktop key copy. Dialogue now uses `Tap to continue/close` on touch devices, and the mobile Use control is visibly disabled until a real interaction prompt exists; a real touchscreen tap near the origin lamp opened the dialogue with zero errors. The ambience retune now only schedules when the chapter changes instead of enqueueing identical audio-parameter updates every frame, and muted-state persistence tolerates private-mode storage failures. Overlay keyboard input is now isolated: pressing Space/E/J while dialogue, mechanics, journal, or pause are open no longer queues a hidden jump/interaction/journal-state change behind the overlay, and a focused desktop check kept player height exactly at 1.62 after Space closed a dialogue. Pointer-lock requests are also best-effort on both start and canvas reacquisition, with touch devices skipping desktop pointer lock entirely. Locked-gate prompts no longer imply an interaction: they omit the desktop `E` affordance, omit `Tap Use` on touch, and keep the mobile Use button disabled; a real mobile emulation check at the first locked gate passed with zero errors. `P` now pauses/resumes on desktop without requiring the player to leave pointer lock, pause truly freezes airborne physics, and a focused real-keyboard check kept height exactly at `2.285` for 700ms while paused. Mobile spawn yaw is biased `0.16` left only on coarse-pointer devices so the origin framing shows the younger echo, home, tree, and forward path together; a mobile emulation check confirmed spawn yaw `0.16`. The player controller now also honors `prefers-reduced-motion` by disabling camera bob and sprint field-of-view expansion while keeping movement speed and jump physics unchanged.
 Character collision now scales with `CharacterDef.scale`, and the two workshop students moved to the lane-validated `±1.1,-5.2` positions; a real mobile-sized keyboard crossing at the workshop rear passed from x `0`, `±0.12`, `±0.2`, `±0.25`, and `±0.3` with zero exceptions, while the 14,000-sample collision oracle remained exact. Final composition evidence is `docs/v6/ux-sweep-focused/screenshots/mobile-ux-workshop-students-final-gap-fix.png` and `desktop-ux-workshop-students-final-gap-fix.png`.
