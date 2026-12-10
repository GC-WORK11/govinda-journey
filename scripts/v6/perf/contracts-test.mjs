#!/usr/bin/env node
// Fast API contract checks for the isolated v6 engine modules.
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

const compiled = execFileSync(process.execPath, ['scripts/v6/perf/compile-engine.mjs'], { encoding: 'utf8' }).trim()
const E = await import(pathToFileURL(compiled).href + '?t=' + Date.now())
const outPath = process.argv[2] || '/tmp/v6-contracts-test.json'
const checks = []
const check = (name, pass, details = {}) => checks.push({ name, pass: !!pass, details })

// Fixed timestep: irregular render frames produce deterministic step counts and bounded alpha.
const clock = E.createStepClock(1 / 120)
let steps = 0
E.advanceFixed(clock, 1 / 60, () => steps++)
E.advanceFixed(clock, 1 / 60, () => steps++)
check('fixed timestep catches up exactly', steps === 4 && clock.step === 4, { steps, step: clock.step, alpha: clock.alpha })

// Interaction: focused forward target wins and use exactly once for `once` items.
const iw = new E.InteractionWorld(8)
let uses = 0
iw.add({ id: 'node', pos: { x: 0, y: 1.6, z: -2 }, radius: 0.5, promptRadius: 3, enabled: true, once: true, onUse: () => uses++ })
const hit = E.createInteractionHit()
iw.query({ x: 0, y: 1.6, z: 0 }, { x: 0, y: 0, z: -1 }, 3, hit)
const firstUse = iw.use(hit)
const secondUse = iw.use(hit)
check('interaction ray/select/use-once', hit.id === 'node' && firstUse && !secondUse && uses === 1, { id: hit.id, uses })

// Save: checksum roundtrip and tamper rejection.
const store = new E.MemorySaveStore()
const progress = new E.ProgressStore(store, 'test')
progress.setFlag('met-mentor')
progress.addCounter('shards', 3)
progress.complete('L01')
progress.save(123)
const loaded = new E.ProgressStore(store, 'test').load()
const tampered = store.read('test').replace('123', '124')
check('save roundtrip stable', loaded.flags['met-mentor'] === true && loaded.counters.shards === 3 && loaded.completed.includes('L01'), loaded)
check('save checksum rejects tamper', E.decodeSave(tampered) === null)

// Collision: high walls block, low steps step up/down, and landing is stable.
const cw = new E.CollisionWorld(16)
cw.addBox({ x: 0, y: -0.25, z: 0 }, { x: 30, y: 0.5, z: 30 }, { walkable: true, blocking: true })
cw.addBox({ x: 0, y: 0.5, z: 0 }, { x: 4, y: 1, z: 0.4 }, { walkable: false, blocking: true })
const wallState = E.createPlayerState(0, 0, 5, 0)
const moveIn = E.emptyInput(); moveIn.z = 1
for (let i = 0; i < 240; i++) E.simulatePlayer(wallState, moveIn, cw, 1 / 120, i / 120)
check('collision wall blocks player', wallState.pos.z > 0.45 && wallState.pos.z < 0.8 && wallState.grounded, wallState.pos)

const sw = new E.CollisionWorld(16)
sw.addBox({ x: 0, y: -0.25, z: 0 }, { x: 30, y: 0.5, z: 30 }, { walkable: true, blocking: true })
sw.addBox({ x: 0, y: 0.15, z: 0 }, { x: 4, y: 0.3, z: 2 }, { walkable: true, blocking: true })
const stepState = E.createPlayerState(0, 0, 5, 0)
let maxY = 0, stepped = false
for (let i = 0; i < 240; i++) { const r = E.simulatePlayer(stepState, moveIn, sw, 1 / 120, i / 120); maxY = Math.max(maxY, stepState.pos.y); stepped ||= r.stepped }
check('collision step-up traversal', stepped && maxY >= 0.29 && stepState.pos.z < -1, { maxY, z: stepState.pos.z })

// Ray/occlusion: exact wall hit and interactions hidden behind blockers.
const rw = new E.CollisionWorld(16)
rw.addBox({ x: 0, y: -0.25, z: 0 }, { x: 30, y: 0.5, z: 30 }, { walkable: true, blocking: true })
rw.addBox({ x: 0, y: 1, z: 2 }, { x: 4, y: 2, z: 0.3 }, { walkable: false, blocking: true })
const rayHit = { dist: 0, id: 0, nx: 0, ny: 0, nz: 0 }
const rayHitWall = rw.raycast({ x: 0, y: 1, z: 5 }, { x: 0, y: 0, z: -1 }, 10, rayHit)
const ow = new E.InteractionWorld(8)
ow.add({ id: 'behind-wall', pos: { x: 0, y: 1, z: 1 }, radius: 0.5, promptRadius: 4, enabled: true, once: false, onUse: () => {} })
ow.add({ id: 'near-side', pos: { x: 0, y: 1, z: 3 }, radius: 0.5, promptRadius: 2, enabled: true, once: false, onUse: () => {} })
const occludedHit = E.createInteractionHit()
ow.query({ x: 0, y: 1, z: 5 }, { x: 0, y: 0, z: -1 }, 5, occludedHit, 0, rw)
check('raycast and interaction occlusion', rayHitWall && Math.abs(rayHit.dist - 2.85) < 0.02 && occludedHit.id === 'near-side', { rayDist: rayHit.dist, interaction: occludedHit.id })

// Broadphase exactness: sampled ground lookups must match brute-force scanning, including after removal/rebuild.
const bw = new E.CollisionWorld(128)
bw.addBox({ x: 0, y: -0.25, z: 0 }, { x: 80, y: 0.5, z: 80 }, { walkable: true, blocking: true })
let rng = 7
const rand = () => (rng = (rng * 1664525 + 1013904223) >>> 0) / 4294967296
const boxes = []
for (let i = 0; i < 48; i++) {
  const x = (rand() - 0.5) * 70, z = (rand() - 0.5) * 70, h = 0.2 + rand() * 1.8, sx = 1 + rand() * 3, sz = 1 + rand() * 3
  boxes.push({ id: bw.addBox({ x, y: h / 2, z }, { x: sx, y: h, z: sz }, { walkable: true, blocking: true }), x, z, h, sx, sz })
}
bw.removeBox(boxes[3].id)
let broadphaseExact = true
for (let i = 0; i < 160; i++) {
  const x = (rand() - 0.5) * 76, z = (rand() - 0.5) * 76, y = 5
  const got = bw.groundAt(x, y, z, 0.32)
  let bruteY = -Infinity
  if (Math.abs(x) <= 40 && Math.abs(z) <= 40) bruteY = 0
  for (let j = 0; j < boxes.length; j++) {
    if (j === 3) continue
    const b = boxes[j]
    if (Math.abs(x - b.x) <= b.sx / 2 + 0.32 && Math.abs(z - b.z) <= b.sz / 2 + 0.32) bruteY = Math.max(bruteY, b.h)
  }
  if ((got.id !== 0) !== (bruteY !== -Infinity) || (got.id !== 0 && Math.abs(got.y - bruteY) > 0.001)) broadphaseExact = false
}
check('broadphase ground lookup exact after removal', broadphaseExact)
check('collision id lookup follows removal', bw.getBox(boxes[0].id)?.id === boxes[0].id && bw.getBox(boxes[3].id) === null, { kept: boxes[0].id, removed: boxes[3].id })

// Input tape: fixed-step replay restores exact movement bits/flags without allocation.
const tape = new E.InputTape(8, 100)
const tin = E.emptyInput(); tin.x = 0.25; tin.z = 1; tin.jump = true; tin.sprint = true; tin.lookX = 0.01
tape.record(tin)
const tout = E.emptyInput()
check('input tape deterministic playback', tape.playback(100, tout) && Object.is(tout.x, tin.x) && Object.is(tout.lookX, tin.lookX) && tout.jump && tout.sprint && !tape.playback(101, tout), { count: tape.count })

// Trigger world: fixed-step enter/exit edges and once behavior are deterministic.
const trigWorld = new E.TriggerWorld(4)
let enters = 0, exits = 0, onceEnters = 0
trigWorld.add({ id: 'story', min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 2, z: 1 }, once: false, enabled: true, inside: false, onEnter: () => enters++, onExit: () => exits++ })
trigWorld.add({ id: 'once', min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 2, z: 1 }, once: true, enabled: true, inside: false, onEnter: () => onceEnters++ })
const pin = { x: 0, y: 0, z: 0 }, pout = { x: 4, y: 0, z: 0 }
trigWorld.update(pin); trigWorld.update(pin); trigWorld.update(pout); trigWorld.update(pin)
check('trigger world enter exit once', enters === 2 && exits === 1 && onceEnters === 1, { enters, exits, onceEnters })

// Deterministic RNG: same seed produces same stream; reset replays it exactly.
const r1 = E.createRng(42), r2 = E.createRng(42)
const seq1 = [E.rngNext(r1), E.rngNext(r1), E.rngNext(r1)]
const seq2 = [E.rngNext(r2), E.rngNext(r2), E.rngNext(r2)]
E.resetRng(r1)
check('deterministic rng replay', seq1.every((v, i) => Object.is(v, seq2[i])) && Object.is(E.rngNext(r1), seq1[0]))

// Pool: release reuses the same object without growth.
let created = 0
const pool = new E.ObjectPool(() => ({ id: ++created, value: 0 }), (o) => { o.value = 0 }, 2)
const a = pool.acquire(); a.value = 7
pool.release(a)
const b = pool.acquire()
check('object pool reuses reset objects', a === b && b.value === 0 && created <= 2, { created, live: pool.liveCount, free: pool.freeCount })

// Transform slots: capacity is fixed and release permits reuse.
const slots = new E.InstanceSlots(2)
const s1 = slots.acquire(), s2 = slots.acquire(), s3 = slots.acquire()
slots.release(s1)
const s4 = slots.acquire()
check('instance slots fixed capacity', s1 >= 0 && s2 >= 0 && s3 === -1 && s4 === s1, { s1, s2, s3, s4 })

const pass = checks.every((c) => c.pass)
const result = { pass, checks }
writeFileSync(outPath, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
if (!pass) process.exit(1)
