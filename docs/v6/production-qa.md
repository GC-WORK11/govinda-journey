# V6 production real-user QA — final `c140da8` / `index-BZMSOKAQ`

Date: 2026-12-11
Tested deployment: <https://govinda-journey-lugkscbyg-govindasince2004-6895s-projects.vercel.app/>
Promoted production URL checked afterward: <https://govinda-journey.vercel.app> serves the same entry asset
Observed entry asset: `assets/index-BZMSOKAQ.js`
Runtime upstream: `c140da8` (`Stabilize production perf probe`)
QA branch baseline after final rebase: `9d102fc` (`Shorten cold start asset waterfall`); `d3eb26d` was harness-only, and `9d102fc` landed upstream after the tested `c140da8` deployment
Harness: `scripts/v6/qa/production.mjs`
Evidence JSON: `docs/v6/qa-evidence/production-c140da8-desktop.json`, `docs/v6/qa-evidence/production-c140da8-mobile.json`, `docs/v6/qa-evidence/production-c140da8-desktop-play-again.json`, `docs/v6/qa-evidence/production-c140da8-mobile-play-again.json`
Focused workshop evidence: `docs/v6/qa-evidence/workshop-focused-desktop.json`, `docs/v6/qa-evidence/workshop-focused-mobile.json`

## Mutation boundary

The production harness uses fresh Chrome profiles and raw CDP input. It does **not** call `window.__v6.teleport` or any game-state mutator, and it does not seed or edit localStorage. All production movement is produced by real keyboard/pointer-lock mouse input on desktop or real touch joystick/lookpad input on mobile. Route selection is only a QA-side planner over static collision data; the browser still performs the actual movement, collision, prompting, mechanics, saving, and reloading.

Read-only production probes are limited to `window.__v6.state()`, `window.__v6.position()`, `window.__v6.chapters()`, `window.__v6.perf()`, `window.__v6EnginePerf.state()`, DOM state, and localStorage values. Dialog confirmations are accepted through CDP's JavaScript-dialog handling, matching a user pressing OK.

The focused local workshop harness is allowed to teleport into nearby test setups, but its movement across the rear passage is still real keyboard/joystick input and runtime collision.

## Exact final production results

| viewport and finale action | checks | passed | failed | chapters/mechanics | elapsed |
|---|---:|---:|---:|---:|---:|
| desktop 1440×900, keep-walking | 62 | 62 | 0 | 28/28 checks, 8/8 chapters complete | 189.9s |
| mobile 390×844, keep-walking | 61 | 61 | 0 | 28/28 checks, 8/8 chapters complete | 149.7s |
| desktop 1440×900, play-again | 57 | 57 | 0 | 28/28 checks, 8/8 chapters complete | 160.0s |
| mobile 390×844, play-again | 56 | 56 | 0 | 28/28 checks, 8/8 chapters complete | 149.4s |
| all final production runs | 236 | 236 | 0 | 112/112 chapter/mechanic checks | — |

Every check passes on the final `index-BZMSOKAQ.js` production asset. There are zero console errors and zero page errors in all four fresh-profile no-teleport runs.

| area | desktop | mobile |
|---|---:|---:|
| production first load/boot | PASS | PASS |
| hardware WebGL renderer | PASS | PASS |
| engine perf/fixed-step probe | PASS | PASS |
| first-load menu/control copy | PASS 3/3 | PASS 3/3 |
| movement/jump/look controls | PASS 3/3 | PASS 3/3 |
| immediate pointer-lock reacquisition error handling | PASS | N/A |
| continue/start-over positional save | PASS 3/3 | PASS 3/3 |
| pause/resume/reset | PASS 3/3 | PASS 3/3 |
| mute persistence/unmute | PASS 3/3 | PASS 3/3 |
| initial journal open/facts/links/close | PASS 3/3 | PASS 3/3 |
| all chapter prompts/mechanics/completion | PASS 28/28 | PASS 28/28 |
| final overlay visible/links/buttons/keep-walking | PASS 4/4 | PASS 4/4 |
| final overlay destructive play-again reset | PASS | PASS |
| final journal facts/links/close | PASS 3/3 | PASS 3/3 |
| final chapter+position reload resume | PASS | PASS |
| finished overlay state after reload | PASS | PASS |
| console errors | 0 | 0 |
| page errors | 0 | 0 |

Primary production first-load app boot was 1,129ms desktop and 914ms mobile. Both viewports used the live game canvas with hardware WebGL2 renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`.

## Real end-to-end production path

Every fresh profile completed the critical journey through real input:

- origin lamps 0/1/2 and younger echo,
- all three IIT artifacts,
- weekend build-order mechanic,
- all three ALive sensors,
- Sign-Flow sign/action matching,
- Ent shard balancing,
- Co-Agent evidence drafting,
- workshop question completion,
- final completion overlay and final journal.

Because production QA never teleports, this also proves real gate/bridge traversal after each chapter on the production runtime. Widened workshop rear-passage offsets are covered separately by the focused local validation below.

## Finale buttons and reload-resume integrity

**Keep walking** passed on desktop and mobile. **Play again** also passed on desktop and mobile: after the real button click/tap, the overlay disappeared, phase returned to `playing`, `finished=false`, flags/chapters were both empty, and the player reset exactly to `(x=0, z=10.5)`.

Completion-state restoration passes on both primary runs:

- desktop: 8/8 chapters restored exactly at `(x=-0.05403756539712101, z=-310.73156583942546, yaw=75.3975)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload;
- mobile: 8/8 chapters restored exactly at `(x=-0.05000003965834093, z=-311.0189473048593, yaw=-0.06591905441284174)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload.

## Focused workshop validation on `d3eb26d`

Focused local real-input validation passed **23/23 desktop** and **23/23 mobile**, with zero console/log errors and zero page exceptions. Evidence confirms:

- Student A prompt opens/closes correctly at `(-1.1, 0, -5.2)`; first approach prompt was exactly `workshop-student-a`.
- Student B prompt opens/closes correctly at `(1.1, 0, -5.2)`; first approach prompt was exactly `workshop-student-b`.
- Student scale is `0.78`; scaled character-plus-player collision radius is exactly `0.7144`.
- The center aisle crosses front-to-rear.
- Rear-passage real-input crossings pass at x `0`, `±0.12`, `±0.2`, `±0.25`, and `±0.3` on both desktop and mobile.
- Negative control x `±0.4` is correctly blocked by the scaled students, stopping at local z `-5.0571` desktop and `-5.0542` mobile rather than reaching target z `-5.5`.

This exactly matches the intended widened center passage: mobile-sized/player-width movement fits through the center, while the scaled students remain solid rather than decorative.

## Defect classification

### Open defects

None. No blocker, major, or minor production defect remains open in `index-BZMSOKAQ.js`.

### Harness-only correction made in this lane

`production.mjs` had a conservative stale QA-planner radius for characters (`0.48` unscaled) after runtime moved to scaled character collision. The four passing production runs were executed with that stricter planner, so their runtime evidence remains valid; the planner was then corrected to `0.48 * (character.scale ?? 1)` to match runtime exactly. This was a QA-harness mismatch, not a game bug.

## Harness additions in this lane

- Added `--workshop-only` focused validation to `scripts/v6/qa/playthrough.mjs`.
- Added exact rear-passage offset coverage for x `0`, `±0.12`, `±0.2`, `±0.25`, `±0.3`, plus negative x `±0.4` collision controls.
- Added focused workshop evidence JSON for desktop and mobile.
- Corrected production QA pathing to scaled character collision.

## Lane validation

- `node --check scripts/v6/qa/playthrough.mjs`: PASS
- `node --check scripts/v6/qa/production.mjs`: PASS
- `npx tsc -p . --noEmit`: PASS
- `npm run build`: PASS in 6.30s after the final `9d102fc` rebase
- `node scripts/v6/perf/collision-contracts.mjs`: PASS — 14,000/14,000 exact samples, zero mismatches, 3,974,239 resolutions/s, 0.252µs/resolution

## Diagnostic note

`window.__v6.perf()` can still be `null` during the first instant after boot because the higher-level perf governor publishes only after its first sampling window. `window.__v6EnginePerf.state()` is available and passed on both production viewports, including fixed timestep `0.008333333333333333`. This is diagnostic visibility only, not a user-facing failure.

Historical `DzGuctlt` evidence remains in `production-DzGuctlt-*.json`; it also passed 236/236 after the pointer-lock fix. The current final evidence above supersedes it for the `c140da8` production runtime.
