# V6 deep real-browser playthrough QA

Branch: `game-playthrough-qa`  
Baseline: `v6-life-game` `a45a5e8` (`Integrate deep v6 clay environments`)  
QA commit under test: `a4ddc86` plus documentation-only changes after it  
Latest combined result artifact: `/tmp/v6-playthrough-qa.json`

## Method and honesty boundary

The harness in `scripts/v6/qa/playthrough.mjs` uses real Chrome over raw CDP. It uses real key events, mouse movement, pointer lock, touch events, DOM hit testing, and real mechanic-button clicks. It does not use puppeteer and never calls game-state mutators. `window.__v6.teleport` is used only to place the player near the next interaction or collision setup; progress is then made through the real interaction/control path.

Chrome is launched with hardware GL flags including `--enable-gpu`, `--ignore-gpu-blocklist`, and `--use-angle=gl-egl`. A direct `WEBGL_debug_renderer_info` probe reported `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Chrome is also launched with frame limiting and GPU vsync disabled, so all FPS/frame-time numbers below are unlocked-headless engineering upper bounds, not proof of final display-vsync smoothness on a physical 120 Hz device.

Run commands:

```bash
node scripts/v6/qa/playthrough.mjs --mode=desktop --out=/tmp/v6-playthrough-interiors-desktop-visual.json
node scripts/v6/qa/playthrough.mjs --mode=mobile --out=/tmp/v6-playthrough-interiors-mobile-visual.json
node scripts/v6/perf/collision-contracts.mjs /tmp/v6-collision-contracts.json
npx tsc -p . --noEmit
npm run build
```

## Overall result

| viewport | result | checks | failed checks | chapter result |
|---|---:|---:|---:|---|
| desktop 1440×900 | PASS | 220 | 0 | 8/8 pass |
| mobile 390×844 | FAIL, UI-layer only | 211 | 5 | 8/8 pass |

Mobile failures are the already isolated touch-UI hit-testing defect and its reset/journal consequences. They are not engine, collision, mechanic, persistence, or performance failures. Exact reproduction is below.

## Chapter matrix

| chapter/system | desktop | mobile |
|---|---:|---:|
| origin lamps, memories, characters, echo rule | PASS | PASS |
| IIT artifacts, memory, characters | PASS | PASS |
| weekend memories, characters, build-order mechanic | PASS | PASS |
| ALive sensors, smog thinning, cleaner-route feedback | PASS | PASS |
| Sign-Flow memories, characters, sign matching | PASS | PASS |
| Ent memories, characters, shard balancing | PASS | PASS |
| Co-Agent memories, characters, evidence draft | PASS | PASS |
| workshop memories, characters, questions | PASS | PASS |
| gates and bridge traversal after every completion | PASS | PASS |
| finale visible with 3 links | PASS | PASS |
| journal mid/final open, facts, links | PASS | FAIL (touch hit-testing) |
| pause/resume | PASS | FAIL (touch hit-testing) |
| reset progress/start position | PASS | FAIL (cascade of pause hit-testing) |
| positional save/continue | PASS | PASS |
| console/page errors | PASS: 0/0 | PASS: 0/0 |

Final journal desktop evidence: 8 sections, 8 complete, 0 locked, 24 fact rows, 19 links. Positional save/continue restored exactly `x=3.25`, `z=5.75` on both viewports.

## Negative checks

| negative check | desktop | mobile | evidence |
|---|---:|---:|---|
| locked first gate blocks bridge | PASS | PASS | stopped at z `−14.079` desktop / `−14.080` mobile while target was `−17` |
| echo before lamps does not grant completion flag | PASS | PASS | first line: “The courtyard is still dim.” |
| wrong build order resets/rejects | PASS | PASS | mechanic remained open |
| wrong sign/action rejected | PASS | PASS | mechanic remained open |
| over-capacity shard assignment rejected | PASS | PASS | capacities unchanged after invalid assignment |
| noisy evidence does not complete draft | PASS | PASS | finish control absent |
| wrong workshop answer does not complete | PASS | PASS | wrong answer marked, chapter not completed |
| dialogue advance does not instantly reopen | PASS | PASS | every close-no-reopen check passed |

## Interior collision evidence

Desktop real-keyboard collision checks around the new weekend interior all pass:

| check | result | measured stop/pass position |
|---|---:|---|
| center desk blocks forward movement | PASS | world z `−90.8569` (local z `−2.8569`) |
| right side wall blocks strafing | PASS | x `3.9886` before the wall plane |
| rear wall blocks at non-door x | PASS | world z `−94.4601` when approached from outside |
| center rear doorway allows passage | PASS | world z `−93.5427` after passing the wall plane; desk then stops deeper movement |

The doorway assertion intentionally uses the rear/outside approach because the solid weekend desk legitimately occupies the direct inside center path. Collision correctness was also validated outside the browser: 14,000 randomized optimized-vs-bruteforce resolution samples had zero mismatches in locked and unlocked chapter states; latest benchmark was 4,074,036 resolutions/s (`0.245 µs` per resolution).

## ALive visual feedback

The harness captures real composited screenshots before and after placing the three sensors, decodes the PNGs, and compares fixed screen regions. It also verifies the three sensor flags that drive smog/route opacity.

| viewport | route blue-score delta | smog luminance change | result |
|---|---:|---:|---:|
| desktop | +3.495 | +2.374 | PASS |
| mobile | +6.173 | +3.806 | PASS |

Reference screenshots were written to `/tmp/v6-alive-desktop-before.png`, `/tmp/v6-alive-desktop-after.png`, `/tmp/v6-alive-mobile-before.png`, and `/tmp/v6-alive-mobile-after.png` during the run. The cleaner route is visibly blue after the third sensor, and the upper-scene smog/dust field measurably brightens.

## Performance: real composed world

Latest post-interiors hardware-GL unlocked-headless measurements, taken while moving forward in the final composed chapter after the full playthrough:

| metric | desktop 1440×900 | mobile 390×844 |
|---|---:|---:|
| result vs 120fps p50/p95 `<8.33ms` budget | PASS | PASS |
| frames sampled | 2,776 | 1,982 |
| average FPS, unlocked | 867.9 | 275.4 |
| frame time p50 | 1.00 ms | 1.10 ms |
| frame time p95 | 1.60 ms | 3.60 ms |
| frame time p99 | 2.50 ms | 10.70 ms |
| player CPU p50/p95 | 0.00 / 0.10 ms | 0.00 / 0.10 ms |
| draw calls p50/p95 | 71 / 99 | 55 / 65 |
| triangles p50/p95 | 50,770 / 62,986 | 49,168 / 53,090 |
| forced-GC heap end | 41.51 MB | 41.28 MB |
| forced-GC heap delta | −1.05 MB | −1.06 MB |
| measured forward travel | −13.005 m | −12.722 m |
| renderer pixel ratio | 1.0 | 1.4 |

The p50/p95 engineering budget for 120fps is met on both viewports in this environment. Mobile p99 exceeds one 120Hz frame because of a small tail in unlocked headless capture; it is not hidden or relabeled. These numbers remain upper-bound evidence, not device-vsync proof.

## Control evidence

Desktop:

- keyboard W movement: `−1.7455 m`
- quick tap movement: `−0.5509 m`
- pointer lock engaged; mouse-look yaw delta `−0.18 rad`
- jump rise `0.7246 m`, landed at eye height
- solid origin prop blocked forward movement at z `−2.3571`

Mobile:

- touch joystick movement: `−1.6052 m`
- touch look yaw delta: `−0.2475 rad`
- release-safe Use interactions completed every chapter mechanic/dialogue without instant reopen

## Exact unfixed issues

### 1. Mobile Pause is intercepted by the touch lookpad

Reproduction:

1. Run the game at 390×844 with touch emulation.
2. Start playing.
3. Tap the visible `Pause` button at the top-right.
4. CDP hit target is `DIV.v6-lookpad`, not the button; phase remains `playing`.

Expected: `Pause` receives the touch and phase becomes `paused`.  
Actual: `.v6-lookpad` receives the touch.

Suspected owner files: `src/v6/ui/v6.css`, `src/v6/ui/TouchControls.tsx`. The cause appears to be the full-height right-side `.v6-lookpad` inside `.v6-touch` (`z-index: 22`) overlapping top-right HUD controls (`.v6-hud` is `z-index: 20`). This file is outside the playthrough lane ownership, so it was not edited.

### 2. Mobile Journal is intercepted by the same lookpad

Reproduction: tap `Journal` at 390×844 with touch emulation; hit target is the lookpad and the journal does not open. This causes both `journal:mid-open` and `journal:final-open` failures. Same suspected owner files and root cause as Pause.

### 3. Mobile reset failures are a cascade of the Pause defect

Because the Pause sheet cannot be opened through the real touch UI, the harness cannot press its reset control. Consequently `reset-clears-progress` and `reset-restores-start-position` fail on mobile. Desktop reset passes completely. This is documented as a consequence of issue 1 rather than a separate engine persistence defect.

## Engine-lane fixes present in this branch

- Locked gates now own the full visual gate plane even where the elliptical island mesh extends slightly beyond it; the real locked-gate negative stops at z `−14.079` instead of leaking toward the bridge.
- Touch interaction queuing is release-safe, preventing the synthesized touch click from passing through the Use button into a newly opened dialogue.
- Redundant lane-local positional persistence was removed after parent `a45a5e8` integrated positional save/continue into `state.ts`; parent positional persistence was then validated end-to-end.
- `scripts/v6/perf/collision-contracts.mjs` was updated so its brute-force reference includes the locked-gate plane rule. Latest result: exact, zero mismatches.

## Validation status

- `npx tsc -p . --noEmit`: PASS
- `npm run build`: PASS (`6.25s`)
- collision contract: PASS, 14,000 samples, zero mismatches, 4,074,036 resolutions/s
- desktop real-browser playthrough: PASS, 220/220 checks
- mobile real-browser playthrough: 206/211 checks pass; all 8 chapters pass; only the documented UI hit-testing issue and cascades fail
