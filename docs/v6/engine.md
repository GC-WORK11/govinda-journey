# V6 core first-person engine

Owner lane: `src/v6/engine/**`, `src/v6/player/**`, `src/v6/perf/**`, `scripts/v6/perf/**`.
The modules are framework-neutral TypeScript. They do not import React, Zustand, Drei, or the old `src/v5` runtime.

## Design targets

- deterministic fixed-timestep gameplay, default 120 Hz (`DEFAULT_FIXED_DT = 1/120`)
- render interpolation through `clock.alpha`; rendering frame rate can exceed or fall below simulation rate
- no object allocation in the player/collision hot path; callers reuse input/result objects
- keyboard + pointer-lock mouse on desktop, touch joystick/camera drag on mobile
- collision, interaction, save, perf, and quality systems are independent so world/story lanes can adopt them incrementally
- adaptive quality targets 8.33 ms frames for 120 fps and degrades pixel ratio, shadows, effects, particles, and view distance before dropping simulation quality

## Module map

### `src/v6/engine/time.ts`

```ts
const clock = createStepClock(1 / 120)
const result = advanceFixed(clock, frameDtSeconds, (dt, step, simTime) => {
  // deterministic fixed update; mutate reused state only
})
// result.steps = fixed steps this render frame
// result.alpha = interpolation fraction for rendering
```

`advanceFixed` clamps frame hitches at 100 ms and caps catch-up at 8 steps. A hitch reports `dropped: true` instead of spiralling. `advanceFixedInto` is the allocation-free hot-path form; the controller uses it with reused `StepResult` storage.

### `src/v6/engine/collision.ts`

Static collision uses fixed-capacity axis-aligned boxes:

```ts
const world = new CollisionWorld(4096)
const groundId = world.addBox(
  { x: 0, y: -0.25, z: 0 },
  { x: 40, y: 0.5, z: 40 },
  { walkable: true, blocking: true },
)
```

`moveCapsule(pos, vel, dt, body, out)` mutates foot position/velocity in place. It resolves horizontal axes separately, supports conservative stepping up to `body.stepHeight`, detects ceilings, and writes `MoveResult` into caller-owned memory.

Important contract: colliders are world-space static boxes. Dynamic/moving colliders must be removed/re-added by the world lane at setup or controlled transition time, not every frame. CollisionWorld maintains a deterministic uniform X/Z broadphase (8 m cells); boxes spanning more than 16 cells are kept in a small always-checked large-collider list. The broadphase rebuilds only when colliders are added/removed/cleared, so the fixed-step hot path does not scan every registered box.

Useful helpers:

- `raycast(ro,rd,maxDist,hit)` exact slab raycast against blocking AABBs; used for interaction occlusion and available for triggers/projectiles
- `raycastDown(x,y,z,maxDist,hit)` for spawn/ground QA
- `getBox(id)` stable registration lookup for raycast/ground ids; returns null after removal
- `groundAt(x,y,z,radius)` for setup-time snapping (allocates a small result; do not use per frame)
- `raySphereHit` for simple trigger/aim tests

### `src/v6/engine/simulation.ts`

Player truth:

```ts
const state = createPlayerState(0, 0, 0, Math.PI)
const input = emptyInput() // reuse this object; do not allocate per step
simulatePlayer(state, input, collisionWorld, fixedDt, simTime)
interpolatedPosition(state, alpha, reusedVec3)
```

Movement tuning is in `DEFAULT_SIM_CONFIG`: 5.2 m/s walk, 7.4 m/s sprint, 24 m/s² gravity, 8.2 m/s jump, 120 ms coyote time, 140 ms jump buffer. `MoveInput` uses x/right and z/forward in normalized `[-1,1]`; `lookX/lookY` are yaw/pitch radians consumed by that fixed step.

### `src/v6/player/input.ts`

DOM adapter:

```ts
const input = new FirstPersonInput()
const detach = input.attach(canvas, {
  sensitivity: 0.0022,
  touchSensitivity: 0.004,
  invertY: false,
  pointerLock: true,
})
```

Desktop behavior:

- WASD/arrow movement
- Shift sprint
- Space jump
- E/Enter use
- click canvas for pointer lock
- mouse movement generates yaw/pitch deltas

Touch behavior:

- first touch switches `usingTouch` true and exits pointer lock so hybrid devices never trap touch input inside mouse capture
- left half of canvas is a dynamic joystick
- right half is camera drag
- UI lanes can instead call `virtualMove(x,z)`, `virtualSprint(on)`, `pressJump()`, `holdJump(on)`, and `pressUse()` from their own buttons/joysticks
- `input.touchMoveVisual` exposes normalized active joystick state (`active/startX/startY/x/y/dx/dy/nx/ny`) so UI lanes can render a clay-styled stick without duplicating gesture logic

Genuine short keyboard taps shorter than one display frame are latched for at most 160 ms from keydown, so low-FPS devices do not miss them; keys already held longer release immediately without sticky movement. Input sampling is controller-owned. Do not read raw key state directly in world/story code.

### `src/v6/player/controller.ts`

The controller is the integration hub:

```ts
const collision = new CollisionWorld()
const interactions = new InteractionWorld()
const controller = new FirstPersonController(collision, interactions)
controller.input.attach(canvas)
controller.spawn(0, 0, 8, Math.PI, 0)

function frame(dtSeconds) {
  controller.update(dtSeconds)
  controller.applyCamera(camera) // Three camera-compatible structural type
  controller.useFocused()        // consumes E/touch use and activates focused item
}
```

Useful reads:

- `controller.state.pos/vel/yaw/pitch/grounded`
- `controller.clock.step/simTime/alpha`
- `controller.focusedInteractionId`
- `controller.interactionHit`

`spawn(x,y,z,yaw,pitch)` resets velocity, grounding, coyote/jump timestamps, frozen state, and interpolation truth, so respawning cannot inherit stale jump/ground state. `snapToGround(maxDist)` resolves safe spawn/restore grounding through the collision world. `syncProgress(progress)` writes player/simulation truth into save state. `restoreProgress(progress)` restores it and resets the unserializable fixed-step accumulator/alpha. These functions mutate state but do not autosave; story code decides when saving is appropriate.

### `src/v6/engine/interaction.ts`

```ts
const interactions = new InteractionWorld(512)
interactions.add({
  id: 'mentor-door',
  pos: { x: 0, y: 1.2, z: -4 },
  radius: 0.6,
  promptRadius: 2.8,
  enabled: true,
  once: false,
  userData: { scene: 'door' },
  onUse: (id, userData) => { /* story lane behavior */ },
})
```

`query(eye, forward, maxDist, reusedHit, now, collision)` picks the best forward-aligned target, with close-proximity fallback for mobile. When a collision world is supplied, exact raycasts reject targets occluded by blocking geometry. `use(hit)` respects `once`. `TriggerWorld` is the fixed-capacity story-volume registry; attach it with `controller.attachTriggers(triggerWorld)` so enter/exit callbacks run inside deterministic fixed steps rather than variable render frames. `updateTrigger(volume, playerPos)` remains available for isolated/custom trigger scheduling.

### `src/v6/engine/save.ts`

Versioned, checksum-protected progress snapshots:

```ts
const progress = new ProgressStore(new LocalStorageSaveStore())
progress.load()
progress.setFlag('met-guide')
progress.addCounter('memory-shards')
progress.complete('L01')
controller.syncProgress(progress)
progress.save()
```

`encodeSave/decodeSave` reject checksum-tampered/corrupt payloads. `MemorySaveStore` is used by tests; `LocalStorageSaveStore` is safe in private browsing because failures are non-fatal. Future migrations should be passed to `decodeSave(text, migrate)`.

### `src/v6/engine/replay.ts`

`InputTape` is a typed-array fixed-capacity input recorder for deterministic QA replay. `controller.attachInputTape(tape)` records every sampled fixed-step input without per-step allocation; `tape.playback(step, reusedInput)` reconstructs flags/analog values. Use `quantizeInput` before recording if exact cross-run analog equality matters more than tiny input differences.

### `src/v6/engine/random.ts`

`createRng(seed)`, `rngNext`, `rngRange`, `rngInt`, and `resetRng` provide integer-deterministic Mulberry32 randomness. Keep the small `{seed,state,step}` object in gameplay/save state and advance it only inside fixed steps when replay determinism matters.

### `src/v6/engine/pool.ts`

- `ObjectPool<T>` for particles, projectiles, decals, transient interaction payloads
- `InstanceSlots` for fixed-capacity instanced mesh slots
- `TransformTable` as a flat `Float32Array` transform scratch table

Rendering lanes should reuse geometries/materials and write instance matrices in place. Do not create mesh objects for transient gameplay entities every frame.

## Performance architecture

### Instrumentation

```ts
const rec = new FrameRecorder(2048)
rec.begin(frameStart)
// update + render
rec.end(frameEnd, cpuMs, renderMs, drawCalls, triangles)
const summary = summarizeFrames(rec)
```

Summary fields include `fpsAvg`, `fpsP50`, `fpsP95`, `frameMsP50/P95/P99`, `cpuMsP95`, `renderMsP95`, draw calls, triangles, and heap MB when `performance.memory` exists.

### Adaptive quality

```ts
const quality = new AdaptiveQuality((level) => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, level.pixelRatioCap))
  renderer.shadowMap.enabled = level.shadowMap
  // apply particles/effects/view distance in world lane
}, { mobile: detectMobileQuality() })

quality.sample(frameMs)
```

The ladder is `ultra → high → balanced → mobile → battery`. It drops after sustained frame pressure and upgrades only after long headroom, preventing oscillation. It is tuned for a 120 fps target but does not fake 120 on hardware/display combinations that cannot sustain it.

## Automated QA scripts

Run from the repo root:

```bash
node scripts/v6/perf/contracts-test.mjs /tmp/v6-contracts-test.json
node scripts/v6/perf/physics-bench.mjs 12000 /tmp/v6-physics-bench.json
node scripts/v6/perf/browser-bench.mjs /tmp/v6-engine-browser-perf.json 6
```

- `contracts-test` validates fixed-step behavior, interaction selection/use-once, save roundtrip/checksum rejection, wall/step collision, broadphase exactness after removal, object pooling, and instancing slots.
- `physics-bench` runs two independent deterministic player simulations and requires bit-identical final state. It re-executes itself with `--expose-gc` when needed and fails if forced-GC retained heap growth in the 4,800-step hot loop is positive by more than 65,536 bytes.
- `browser-bench` starts Vite and headless Chrome without puppeteer, opens `/src/v6/perf/index.html`, and writes JSON containing fps/frame-time percentiles, draw calls, triangles, heap, quality state, and mobile/desktop viewport results. It passes `--disable-frame-rate-limit --disable-gpu-vsync`, so fps is an engine/render upper-bound measurement, not a display-vsync claim. It also validates the adaptive-quality ladder in an isolated instance: sustained 20 ms frames degrade `high` to `balanced`, then sustained 1 ms frames recover to `high`.

Environment knobs for browser QA:

- `V6_VITE_PORT` default 5193
- `V6_CDP_PORT` default 9227
- `V6_CHROME_GPU=hardware|swiftshader` default hardware

## Measured validation on this branch

Environment: Linux x86_64, Node 24, headless Chrome 156, 1440×900 desktop viewport and 390×844 mobile viewport. Results are harness-only evidence; they are not a claim about the finished integrated story world.

- TypeScript: `npx tsc -p . --noEmit` passes with zero errors.
- Contracts: all 12 contract checks pass.
- Physics: 12,000 fixed steps against 161 colliders completed in 9.21 ms; 0.767 µs/step; 1,302,972 fixed steps/s; repeated independent runs bit-identical; final state grounded. The forced-GC hot-loop heap delta was −63,488 bytes across 4,800 steps, meaning no positive retained heap growth was measured in the collision/stepping loop.
- Browser harness, unlocked frame rate, hardware-GPU mode requested: desktop average 1,923 fps, frame p50 0.40 ms, frame p95 0.80 ms, frame p99 2.10 ms, CPU/render p95 0.6 ms, median draw calls 13, draw-call p95 13, median triangles 11,652, heap 9.09 MB. Mobile viewport average 2,072 fps, frame p50 0.40 ms, frame p95 0.80 ms, frame p99 1.51 ms, CPU p95 0.6 ms/render p95 0.5 ms, median draw calls 7, draw-call p95 7, median triangles 11,580, heap 12.77 MB. Zero console exceptions. Real CDP input validation passed: desktop keyboard W moved −2.189 m in 420 ms and a zero-duration quick tap still moved −0.802 m through the short-tap latch; pointer lock engaged and mouse movement changed yaw by −0.176 rad; mobile keyboard moved −1.973 m, quick tap moved −0.802 m, and touch joystick moved −2.189 m. Browser interaction validation also passed: both desktop and mobile focused `perf-node` while walking through the harness, and adaptive-quality degrade/recover validation passed on both viewports.
- Because browser QA disables vsync, the fps numbers prove engine headroom in a simple harness, not final 120 fps product performance. Integrated-world lanes must rerun `browser-bench` or add equivalent scene budgets after real art/story content lands.

## Integration rules for other lanes

1. Do not mutate `PlayerSimState` outside fixed simulation except spawn/restore.
2. Do not allocate vectors/input/result objects in per-frame loops; reuse module scratch objects or lane-owned objects.
3. Register static collision once per scene/island. Prefer fewer broad boxes over many decorative colliders.
4. Story triggers and interactables belong in `InteractionWorld`/trigger volumes, not raycasts duplicated in every island.
5. Save only at meaningful beats or controlled intervals; do not serialize progress every frame.
6. Apply adaptive quality to pixel ratio, shadows, particles, postprocessing, fog/view distance, and optional grass/foliage density.
7. Keep the deterministic simulation independent of wall-clock randomness. Any procedural gameplay randomness must be seeded and advanced inside fixed steps.
8. Rerendering React state every frame defeats the architecture. Use mutable engine state plus refs/subscriptions; update React only for discrete UI events.

## Known boundaries

- Broadphase is uniform-grid X/Z partitioning plus a large-collider list. It fits the floating-island/static-world shape; extremely dense vertical stacking or truly dynamic worlds will need a future 3D partition or dynamic broadphase.
- Static boxes cannot represent sloped terrain natively; use stepped boxes or add a slope primitive later.
- The browser harness is intentionally simple. It validates architecture/headroom, not final art-world GPU cost.
- Mobile joystick is functional but intentionally unstyled; UI lanes own visible controls.
