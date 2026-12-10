import { BRIDGE_HALF_WIDTH, CHAPTERS, CHAPTER_SPACING, ZONE_RX, ZONE_RZ, chapterZ } from '../story/chapters'
import { OBSTACLES } from '../world/collisionData'

const ZONE_SHRINK = 0.94

export function insideZone(x: number, z: number, index: number) {
  const cz = chapterZ(index)
  const dx = x / (ZONE_RX * ZONE_SHRINK)
  const dz = (z - cz) / (ZONE_RZ * ZONE_SHRINK)
  return dx * dx + dz * dz <= 1
}

export function insideBridge(x: number, z: number, index: number) {
  // Bridge index connects chapter index -> index + 1, toward negative z.
  const forwardEdge = chapterZ(index) - ZONE_RZ * 0.88
  const rearEdgeNext = chapterZ(index + 1) + ZONE_RZ * 0.88
  const lo = Math.min(forwardEdge, rearEdgeNext)
  const hi = Math.max(forwardEdge, rearEdgeNext)
  return Math.abs(x) <= BRIDGE_HALF_WIDTH && z >= lo && z <= hi
}

export function bridgeLocked(index: number, chapters: Record<string, true>) {
  return !chapters[CHAPTERS[index].id]
}

export function isWalkable(x: number, z: number, chapters: Record<string, true>) {
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (insideZone(x, z, i)) return true
  }
  for (let i = 0; i < CHAPTERS.length - 1; i++) {
    if (insideBridge(x, z, i)) return !bridgeLocked(i, chapters)
  }
  return false
}

function obstacleBlocks(x: number, z: number, radius: number) {
  for (const obstacle of OBSTACLES) {
    const chapterIndex = CHAPTERS.findIndex((c) => c.id === obstacle.chapter)
    const oz = chapterZ(chapterIndex) + obstacle.z
    if (obstacle.kind === 'circle') {
      const dx = x - obstacle.x
      const dz = z - oz
      const rr = obstacle.r + radius
      if (dx * dx + dz * dz < rr * rr) return true
    } else {
      if (Math.abs(x - obstacle.x) < obstacle.hx + radius && Math.abs(z - oz) < obstacle.hz + radius) return true
    }
  }
  // Characters are soft obstacles: close enough to feel embodied, wide enough that
  // the first-person camera never enters their face or torso.
  for (const chapter of CHAPTERS) {
    const cz = chapterZ(chapter.index)
    if (Math.abs(z - cz) > 22) continue
    for (const character of chapter.characters) {
      const dx = x - character.position[0]
      const dz = z - (cz + character.position[2])
      const rr = 0.48 + radius
      if (dx * dx + dz * dz < rr * rr) return true
    }
  }
  return false
}

function clearAt(x: number, z: number, radius: number, chapters: Record<string, true>) {
  return isWalkable(x, z, chapters) && !obstacleBlocks(x, z, radius)
}

export function resolveMove(
  x: number,
  z: number,
  nx: number,
  nz: number,
  radius: number,
  chapters: Record<string, true>,
): [number, number] {
  if (clearAt(nx, nz, radius, chapters)) return [nx, nz]
  if (clearAt(nx, z, radius, chapters)) return [nx, z]
  if (clearAt(x, nz, radius, chapters)) return [x, nz]
  return [x, z]
}

export function nearestChapterIndex(z: number) {
  const raw = Math.round(-z / CHAPTER_SPACING)
  return Math.max(0, Math.min(CHAPTERS.length - 1, raw))
}

export function gatePosition(index: number): [number, number, number] {
  return [0, 0, chapterZ(index) - ZONE_RZ * 0.88]
}
