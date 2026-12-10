#!/usr/bin/env node
// Deterministic collision/player stepping benchmark. No browser or renderer required.
import { writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync, spawnSync } from 'node:child_process'

// heapUsed deltas are only meaningful if the harness can collect before/after. Re-exec
// once with --expose-gc so the default `node scripts/...` command measures real retained growth.
if (!globalThis.gc && process.env.V6_PHYSICS_GC_REEXEC !== '1') {
  const child = spawnSync(process.execPath, ['--expose-gc', fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, V6_PHYSICS_GC_REEXEC: '1' },
  })
  process.exit(child.status ?? 1)
}

const compiled = execFileSync(process.execPath, ['scripts/v6/perf/compile-engine.mjs'], { encoding: 'utf8' }).trim()
const E = await import(pathToFileURL(compiled).href + '?t=' + Date.now())

const steps = Number(process.argv[2] || 12000)
const outPath = process.argv[3] || '/tmp/v6-physics-bench.json'

function makeWorld() {
  const world = new E.CollisionWorld(2048)
  world.addBox({ x: 0, y: -0.25, z: 0 }, { x: 1500, y: 0.5, z: 1500 }, { walkable: true, blocking: true })
  for (let i = 0; i < 160; i++) {
    const x = -36 + (i % 10) * 8
    const z = -52 + Math.floor(i / 10) * 6
    const h = 0.22 + (i % 4) * 0.11
    world.addBox({ x, y: h / 2, z }, { x: 1.8, y: h, z: 1.8 }, { walkable: true, blocking: true })
  }
  return world
}

function run(seedOffset) {
  const world = makeWorld()
  const state = E.createPlayerState(0, 0.02, 20, Math.PI + seedOffset)
  const input = E.emptyInput()
  const dt = 1 / 120
  let simTime = 0
  const t0 = performance.now()
  for (let step = 0; step < steps; step++) {
    const t = step / 120
    input.x = Math.sin(t * 0.71 + seedOffset) * 0.42
    input.z = 1
    input.sprint = (step % 480) < 240
    input.jump = step % 240 === 3
    input.lookX = Math.sin(t * 0.43) * 0.0009
    input.lookY = 0
    E.simulatePlayer(state, input, world, dt, simTime)
    simTime += dt
  }
  const ms = performance.now() - t0
  return { state, input, ms }
}

// Warmup, then measured run. Two independent runs must produce bit-identical state.
for (let i = 0; i < 2; i++) run(0)
const a = run(0)
const b = run(0)
const posA = a.state.pos, posB = b.state.pos
const bitIdentical = Object.is(posA.x, posB.x) && Object.is(posA.y, posB.y) && Object.is(posA.z, posB.z) && Object.is(a.state.vel.x, b.state.vel.x) && Object.is(a.state.vel.y, b.state.vel.y) && Object.is(a.state.vel.z, b.state.vel.z)
function hotLoopHeapDelta() {
  const world = makeWorld()
  const state = E.createPlayerState(0, 0.02, 20, Math.PI)
  const input = E.emptyInput()
  input.z = 1
  // First step builds the static broadphase; measurement below is the actual hot loop.
  E.simulatePlayer(state, input, world, 1 / 120, 0)
  globalThis.gc?.()
  const before = process.memoryUsage().heapUsed
  for (let step = 0; step < 4800; step++) {
    input.x = Math.sin(step * 0.01) * 0.2
    input.jump = false
    E.simulatePlayer(state, input, world, 1 / 120, step / 120)
  }
  globalThis.gc?.()
  return process.memoryUsage().heapUsed - before
}
const hotHeapDelta = hotLoopHeapDelta()
const result = {
  steps,
  collisions: 161,
  ms: Number(a.ms.toFixed(3)),
  microsecondsPerStep: Number(((a.ms * 1000) / steps).toFixed(3)),
  fixedStepsPerSecond: Math.round(steps / (a.ms / 1000)),
  bitIdentical,
  final: { x: posA.x, y: posA.y, z: posA.z, grounded: a.state.grounded, groundId: a.state.groundId },
  heapDeltaBytesHotLoop: hotHeapDelta,
  pass: bitIdentical && posA.y >= -0.01 && posA.y < 8 && Number.isFinite(posA.x + posA.y + posA.z) && hotHeapDelta < 65536,
}
writeFileSync(outPath, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
if (!result.pass) process.exit(1)
