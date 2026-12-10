import { BRIDGE_HALF_WIDTH, CHAPTERS, CHAPTER_SPACING, ZONE_RX, ZONE_RZ, chapterZ } from '../story/chapters'
import { OBSTACLES } from '../world/collisionData'

const ZONE_SHRINK = 0.94
const CHARACTER_RADIUS = 0.48

type CompiledCircle = { kind: 'circle'; x: number; z: number; r: number }
type CompiledBox = { kind: 'box'; x: number; z: number; hx: number; hz: number }
type CompiledSolid = CompiledCircle | CompiledBox

export type MoveOut = { x: number; z: number }

// Static story data never changes at runtime. Compile relative obstacle/character positions once
// instead of re-running chapter lookups and coordinate math inside every fixed-step collision query.
const SOLIDS_BY_CHAPTER: CompiledSolid[][] = CHAPTERS.map((chapter) => {
  const cz = chapterZ(chapter.index)
  const solids: CompiledSolid[] = []
  for (const obstacle of OBSTACLES) {
    if (obstacle.chapter !== chapter.id) continue
    if (obstacle.kind === 'circle') solids.push({ kind: 'circle', x: obstacle.x, z: cz + obstacle.z, r: obstacle.r })
    else solids.push({ kind: 'box', x: obstacle.x, z: cz + obstacle.z, hx: obstacle.hx, hz: obstacle.hz })
  }
  for (const character of chapter.characters) {
    solids.push({ kind: 'circle', x: character.position[0], z: cz + character.position[2], r: CHARACTER_RADIUS * (character.scale ?? 1) })
  }
  return solids
})

const ZONE_CENTERS = CHAPTERS.map((chapter) => chapterZ(chapter.index))
const BRIDGES = CHAPTERS.slice(0, -1).map((_, index) => {
  const forwardEdge = chapterZ(index) - ZONE_RZ * 0.88
  const rearEdgeNext = chapterZ(index + 1) + ZONE_RZ * 0.88
  return { lo: Math.min(forwardEdge, rearEdgeNext), hi: Math.max(forwardEdge, rearEdgeNext) }
})

export function insideZone(x: number, z: number, index: number) {
  const cz = chapterZ(index)
  const dx = x / (ZONE_RX * ZONE_SHRINK)
  const dz = (z - cz) / (ZONE_RZ * ZONE_SHRINK)
  return dx * dx + dz * dz <= 1
}

export function insideBridge(x: number, z: number, index: number) {
  // Bridge index connects chapter index -> index + 1, toward negative z.
  const bridge = BRIDGES[index]
  return !!bridge && Math.abs(x) <= BRIDGE_HALF_WIDTH && z >= bridge.lo && z <= bridge.hi
}

export function bridgeLocked(index: number, chapters: Record<string, true>) {
  return !chapters[CHAPTERS[index].id]
}

export function isWalkable(x: number, z: number, chapters: Record<string, true>) {
  const rx = ZONE_RX * ZONE_SHRINK
  const rz = ZONE_RZ * ZONE_SHRINK
  for (let i = 0; i < ZONE_CENTERS.length; i++) {
    const dx = x / rx
    const dz = (z - ZONE_CENTERS[i]) / rz
    if (dx * dx + dz * dz <= 1) {
      // The elliptical zone mesh extends slightly past the visual gate plane. A locked
      // gate owns that whole plane rather than letting the player step through it.
      if (i < BRIDGES.length && z < gateZ(i) && bridgeLocked(i, chapters)) return false
      return true
    }
  }
  for (let i = 0; i < BRIDGES.length; i++) {
    const bridge = BRIDGES[i]
    if (Math.abs(x) <= BRIDGE_HALF_WIDTH && z >= bridge.lo && z <= bridge.hi) return !bridgeLocked(i, chapters)
  }
  return false
}

function obstacleBlocks(x: number, z: number, radius: number) {
  // Zones are 44m apart and solid props sit close to their centers. Testing only the nearest
  // chapter and its immediate neighbors preserves exact behavior while avoiding a full-world scan.
  const nearest = nearestChapterIndex(z)
  for (let chapterIndex = Math.max(0, nearest - 1); chapterIndex <= Math.min(SOLIDS_BY_CHAPTER.length - 1, nearest + 1); chapterIndex++) {
    const solids = SOLIDS_BY_CHAPTER[chapterIndex]
    for (let i = 0; i < solids.length; i++) {
      const obstacle = solids[i]
      if (obstacle.kind === 'circle') {
        const dx = x - obstacle.x
        const dz = z - obstacle.z
        const rr = obstacle.r + radius
        if (dx * dx + dz * dz < rr * rr) return true
      } else {
        if (Math.abs(x - obstacle.x) < obstacle.hx + radius && Math.abs(z - obstacle.z) < obstacle.hz + radius) return true
      }
    }
  }
  return false
}

function clearAt(x: number, z: number, radius: number, chapters: Record<string, true>) {
  return isWalkable(x, z, chapters) && !obstacleBlocks(x, z, radius)
}

/** Allocation-free collision resolution for fixed-step runtime code. `out` is caller-owned. */
export function resolveMoveInto(
  x: number,
  z: number,
  nx: number,
  nz: number,
  radius: number,
  chapters: Record<string, true>,
  out: MoveOut,
): MoveOut {
  if (clearAt(nx, nz, radius, chapters)) { out.x = nx; out.z = nz; return out }
  if (clearAt(nx, z, radius, chapters)) { out.x = nx; out.z = z; return out }
  if (clearAt(x, nz, radius, chapters)) { out.x = x; out.z = nz; return out }
  out.x = x; out.z = z
  return out
}

/** Compatibility API for parent/world lanes. Hot runtime paths should use resolveMoveInto. */
export function resolveMove(
  x: number,
  z: number,
  nx: number,
  nz: number,
  radius: number,
  chapters: Record<string, true>,
): [number, number] {
  const out = { x: 0, z: 0 }
  resolveMoveInto(x, z, nx, nz, radius, chapters, out)
  return [out.x, out.z]
}

export function nearestChapterIndex(z: number) {
  const raw = Math.round(-z / CHAPTER_SPACING)
  return Math.max(0, Math.min(CHAPTERS.length - 1, raw))
}

export function gateZ(index: number) {
  return chapterZ(index) - ZONE_RZ * 0.88
}

export function gatePosition(index: number): [number, number, number] {
  return [0, 0, gateZ(index)]
}
