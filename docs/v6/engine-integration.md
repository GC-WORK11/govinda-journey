# V6 integrated first-person engine audit

> Post-interiors update: parent `v6-life-game` `a45a5e8` added the rich clay interiors and positional save/continue after the measurements in this document. Treat the performance table below as the earlier pre-interiors integration baseline. The current deep real-browser pass/fail matrix, interior collision evidence, ALive visual-feedback evidence, mobile UI defects, and post-interiors performance numbers are in `docs/v6/playthrough-qa.md`.

Branch: `game-core-integration`, based on parent integration branch `v6-life-game` (`9c94601`). Scope was limited to `src/v6/engine/**`, `src/v6/perf/**`, `scripts/v6/perf/**`, and this document. Story data, world art, UI, app shell, package files, and lockfiles were not edited.

## What was wrong in the integrated runtime

The parent integration was playable, but the core runtime had five high-value engine problems:

1. Movement, acceleration, jumping, collision, and head-bob advanced with variable render-frame `dt`, so gameplay timing depended on display rate and frame hitches.
2. Hot paths allocated every frame: `resolveMove` returned `[x,z]` tuples, interaction candidates were object literals, prompt objects were recreated, and `consumeLook()` returned a fresh object.
3. Collision scanned every static obstacle and repeatedly resolved chapter indexes with `findIndex`; velocity also kept accelerating into blockers after position clamping.
4. Quick keyboard taps could be missed when keydown/keyup happened inside one low-FPS frame gap. Touch/hybrid devices could remain permanently marked as touch. Pointer lock stayed active over dialogue/UI, making mouse interaction awkward. Touch pointer-capture failures threw console exceptions even though capture is optional.
5. Composed-world performance evidence was limited to a rolling average FPS object. There were no frame-time percentiles, fixed-step state, heap delta, or real input/collision browser checks.

## Fixed-step movement contract

`FirstPersonPlayer` now advances planar movement and vertical jumping at a fixed 120 Hz simulation step:

- `FIXED_DT = 1 / 120`
- render frames are clamped to `MAX_FRAME_DT = 0.1` seconds
- at most 12 catch-up steps run per render frame; excess backlog is discarded rather than spiraling
- previous/current physics positions are interpolated with `alpha` for camera rendering
- `playerRuntime.position` remains authoritative physics truth; camera position is render-interpolated truth
- fixed-step count, fixed dt, accumulator, and alpha are exposed through `window.__v6EnginePerf.state()`

The public parent API is preserved:

```ts
playerRuntime.position
playerRuntime.yaw
playerRuntime.pitch
playerRuntime.teleport(x, z, yaw)
window.__v6.teleport(x, z, yaw)
window.__v6.position()
```

`playerRuntime.teleportVersion` is additive internal/integration state. It lets the controller interrupt interpolation and clear velocity after external teleports. Do not mutate `playerRuntime.position` directly except through the engine; use `teleport`.

## Input and control hardening

The `input` singleton API is unchanged. `consumeLook()` remains available for compatibility. Hot runtime code uses additive allocation-free `consumeLookInto(out)`.

Control fixes:

- genuine keyboard taps shorter than 160 ms are latched only until 160 ms from keydown, so low-FPS devices do not miss them; long-held keys still release immediately
- jump input has a 140 ms buffer, so pressing jump just before landing works
- velocity is cleared on axes blocked by collision, preventing sticky/springy wall behavior
- pointer lock exits when dialogue/mechanic/journal/pause UI blocks play
- first touch exits pointer lock; mouse pointer-down or keyboard input marks hybrid devices as non-touch again
- a narrow engine-side pointer-capture guard prevents optional `setPointerCapture` failures from crashing touch control handlers while preserving normal capture behavior when available

## Collision contract

Public helpers are preserved:

```ts
insideZone(x, z, index)
insideBridge(x, z, index)
bridgeLocked(index, chapters)
isWalkable(x, z, chapters)
resolveMove(x, z, nx, nz, radius, chapters) // compatibility tuple API
nearestChapterIndex(z)
gatePosition(index)
```

Additive hot-path APIs:

```ts
resolveMoveInto(x, z, nx, nz, radius, chapters, out)
gateZ(index)
```

Static chapter obstacles and character soft-colliders are compiled once at module load. Runtime collision checks test only the nearest chapter and immediate neighbors. This was validated as exact against a brute-force implementation of the original rules.

## Interaction scanning allocation policy

Interaction scanning still uses the parent's public game state and prompt shape. The implementation now reuses:

- one mutable scan candidate
- shared Three.js scratch vectors
- `WeakMap` prompt caches keyed by static interaction/character definitions
- a small gate-prompt cache keyed by chapter id

The scan therefore does not allocate per frame after first use. Prompt state updates still dedupe through `useGame.setPrompt`.

## Performance instrumentation

Additive browser hook:

```ts
window.__v6EnginePerf.summary()
window.__v6EnginePerf.reset()
window.__v6EnginePerf.renderer()
window.__v6EnginePerf.state()
```

`summary()` reports frames, FPS averages/percentiles, frame-time p50/p95/p99, player CPU p50/p95, draw-call p50/p95, triangle p50/p95, and start/end/delta heap where `performance.memory` is available. Recording uses fixed typed arrays and allocates nothing per frame; summarization is QA-only.

The existing world-level `PerfGovernor` remains in `World6.tsx`, outside this lane. It still owns automatic DPR adjustment. This lane did not replace it; it added precise composed-world evidence so the governor can be audited honestly.

## Automated QA

Run from repo root:

```bash
node scripts/v6/perf/collision-contracts.mjs /tmp/v6-collision-contracts.json
node scripts/v6/perf/integration-bench.mjs /tmp/v6-integration-perf.json 3
npm run build
```

`collision-contracts` bundles the real collision module with esbuild, compares 14,000 random resolution samples against a brute-force reference in both locked and unlocked chapter states, and benchmarks allocation-free resolution.

`integration-bench` starts real Vite plus headless Chrome over raw CDP, clicks the real start button, and validates the composed game at desktop and mobile sizes. It tests:

- keyboard movement
- zero-duration quick taps
- obstacle blocking and lateral sliding
- interaction prompt, E use, flag mutation, and dialogue close
- jump rise and landing
- desktop pointer lock and mouse-look
- mobile touch joystick movement
- fixed-step movement over several seconds
- frame-time percentiles, draw calls, triangles, renderer DPR, and forced-GC heap delta
- uncaught exceptions and console errors

Chrome is run with `--disable-frame-rate-limit --disable-gpu-vsync`, so FPS/frame-time numbers are engine/render upper-bound evidence, not proof of a final 120 Hz display-vsync experience.

## Measured validation on this branch

Latest composed-world browser run (`integration-bench`, 3 seconds per viewport, hardware GPU mode requested):

| check | desktop 1440×900 | mobile 390×844 |
|---|---:|---:|
| result | pass | pass |
| average FPS, unlocked | 743.9 | 798.0 |
| frame p50 | 1.20 ms | 1.10 ms |
| frame p95 | 2.00 ms | 1.80 ms |
| frame p99 | 5.13 ms | 3.71 ms |
| player CPU p95 | 0.10 ms | 0.10 ms |
| draw calls p50/p95 | 149 / 156 | 123 / 149 |
| triangles p50/p95 | 27,518 / 28,362 | 22,954 / 27,782 |
| forced-GC heap delta | −0.64 MB | −0.58 MB |
| measured forward travel | −12.676 m | −12.679 m |
| renderer pixel ratio | 1.0 | 1.5 |

Control evidence from the same run:

- desktop and mobile keyboard W movement were bit-identical at −1.7240927091102982 m over the timed input window, demonstrating fixed-step movement independent of viewport/composition
- quick tap moved −0.572 m desktop and −0.584 m mobile
- obstacle collision stopped at z −2.357 rather than entering the box; lateral sliding moved +1.661 m on both viewports
- prompt `origin-lamp-1` appeared, E opened dialogue, the origin lamp flag was set, and dialogue closed successfully
- jump rose 0.688 m and landed grounded at eye height
- desktop pointer lock engaged and mouse movement changed yaw by −0.18 rad
- mobile joystick movement was −1.563 m
- uncaught exceptions: 0; console errors: 0

Collision contract result:

- 14,000 random samples, zero mismatches versus the original brute-force rules
- 4.52 million collision resolutions/second
- 0.221 µs per resolution in the Node benchmark

Build validation: `npx tsc -p . --noEmit` and `npm run build` pass.

## Remaining boundaries

- Collision is still planar and designed for the composed flat-zone world. It is not a slope, moving-platform, or vertical-AABB character controller.
- Adaptive DPR quality is still owned by `PerfGovernor` in `World6.tsx`; replacing or retuning it requires permission to edit that shared file.
- Renderer draw-call/triangle samples are read in the player `useFrame`, so they describe the most recently completed render frame rather than the not-yet-rendered current frame.
- Heap evidence is forced-GC retained memory, not a claim that React/Three never create transient objects outside engine control.
- The headless browser evidence proves engine headroom and real input behavior; final display smoothness still needs device-vsynced testing on target hardware.
