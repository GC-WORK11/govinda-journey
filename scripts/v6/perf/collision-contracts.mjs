#!/usr/bin/env node
// Collision correctness/performance contract for the integrated linear world.
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const outPath = process.argv[2] || '/tmp/v6-collision-contracts.json'
const outfile = '/tmp/govinda-journey-v6-integration-collision.mjs'
const require = createRequire(import.meta.url)
const vitePackage = require.resolve('vite/package.json')
const esbuildEntry = require.resolve('esbuild', { paths: [dirname(vitePackage)] })
const { build } = await import(pathToFileURL(esbuildEntry).href)

await build({
  stdin: {
    contents: `
      export { isWalkable, resolveMoveInto, nearestChapterIndex, gateZ } from './src/v6/engine/collision.ts'
      export { CHAPTERS, CHAPTER_SPACING, ZONE_RX, ZONE_RZ, BRIDGE_HALF_WIDTH, chapterZ } from './src/v6/story/chapters.ts'
      export { OBSTACLES } from './src/v6/world/collisionData.ts'
    `,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2020',
  outfile,
  logLevel: 'silent',
})
const E = await import(pathToFileURL(outfile).href + '?t=' + Date.now())

const ZONE_SHRINK = 0.94
function refInsideZone(x, z, index) {
  const cz = E.chapterZ(index)
  const dx = x / (E.ZONE_RX * ZONE_SHRINK)
  const dz = (z - cz) / (E.ZONE_RZ * ZONE_SHRINK)
  return dx * dx + dz * dz <= 1
}
function refInsideBridge(x, z, index) {
  const forwardEdge = E.chapterZ(index) - E.ZONE_RZ * 0.88
  const rearEdgeNext = E.chapterZ(index + 1) + E.ZONE_RZ * 0.88
  const lo = Math.min(forwardEdge, rearEdgeNext)
  const hi = Math.max(forwardEdge, rearEdgeNext)
  return Math.abs(x) <= E.BRIDGE_HALF_WIDTH && z >= lo && z <= hi
}
function refIsWalkable(x, z, chapters) {
  for (let i = 0; i < E.CHAPTERS.length; i++) {
    if (!refInsideZone(x, z, i)) continue
    if (i < E.CHAPTERS.length - 1 && z < E.gateZ(i) && !chapters[E.CHAPTERS[i].id]) return false
    return true
  }
  for (let i = 0; i < E.CHAPTERS.length - 1; i++) if (refInsideBridge(x, z, i)) return !!chapters[E.CHAPTERS[i].id]
  return false
}
function refObstacleBlocks(x, z, radius) {
  for (const obstacle of E.OBSTACLES) {
    const chapterIndex = E.CHAPTERS.findIndex((c) => c.id === obstacle.chapter)
    const oz = E.chapterZ(chapterIndex) + obstacle.z
    if (obstacle.kind === 'circle') {
      const dx = x - obstacle.x
      const dz = z - oz
      const rr = obstacle.r + radius
      if (dx * dx + dz * dz < rr * rr) return true
    } else if (Math.abs(x - obstacle.x) < obstacle.hx + radius && Math.abs(z - oz) < obstacle.hz + radius) return true
  }
  for (const chapter of E.CHAPTERS) {
    const cz = E.chapterZ(chapter.index)
    if (Math.abs(z - cz) > 22) continue
    for (const character of chapter.characters) {
      const dx = x - character.position[0]
      const dz = z - (cz + character.position[2])
      const rr = 0.48 * (character.scale ?? 1) + radius
      if (dx * dx + dz * dz < rr * rr) return true
    }
  }
  return false
}
function refClearAt(x, z, radius, chapters) {
  return refIsWalkable(x, z, chapters) && !refObstacleBlocks(x, z, radius)
}
function refResolve(x, z, nx, nz, radius, chapters) {
  if (refClearAt(nx, nz, radius, chapters)) return [nx, nz]
  if (refClearAt(nx, z, radius, chapters)) return [nx, z]
  if (refClearAt(x, nz, radius, chapters)) return [x, nz]
  return [x, z]
}

let rng = 123456789
const rand = () => (rng = (rng * 1664525 + 1013904223) >>> 0) / 4294967296
const allComplete = Object.fromEntries(E.CHAPTERS.map((c) => [c.id, true]))
const noneComplete = {}
const out = { x: 0, z: 0 }
const mismatches = []
let samples = 0
for (const chapters of [allComplete, noneComplete]) {
  for (let i = 0; i < 7000; i++) {
    const x = (rand() - 0.5) * 34
    const z = 16 - rand() * 330
    const nx = x + (rand() - 0.5) * 0.5
    const nz = z + (rand() - 0.5) * 0.5
    E.resolveMoveInto(x, z, nx, nz, 0.34, chapters, out)
    const ref = refResolve(x, z, nx, nz, 0.34, chapters)
    samples++
    if ((out.x !== ref[0] || out.z !== ref[1]) && mismatches.length < 8) {
      mismatches.push({ x, z, nx, nz, got: { x: out.x, z: out.z }, expected: { x: ref[0], z: ref[1] }, complete: chapters === allComplete })
    }
  }
}

const benchOut = { x: 0, z: 0 }
const t0 = performance.now()
for (let i = 0; i < 200000; i++) {
  const x = (i % 29) - 14
  const z = 10 - (i % 300)
  E.resolveMoveInto(x, z, x + 0.03, z - 0.04, 0.34, allComplete, benchOut)
}
const ms = performance.now() - t0
const result = {
  samples,
  mismatches,
  exact: mismatches.length === 0,
  resolveCallsPerSecond: Math.round(200000 / (ms / 1000)),
  microsecondsPerResolve: Number(((ms * 1000) / 200000).toFixed(3)),
  pass: mismatches.length === 0 && Number.isFinite(benchOut.x + benchOut.z),
}
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
if (!result.pass) process.exit(1)
