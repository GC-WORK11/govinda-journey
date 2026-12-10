// Grid path planning over the same static chapter geometry used by the runtime.
// The browser test still performs the traversal with real input; planning only chooses waypoints.
const ZONE_SHRINK = 0.94
const CHARACTER_RADIUS = 0.48

function insideZoneLocal(x, z, geometry, radius) {
  const rx = geometry.ZONE_RX * ZONE_SHRINK - radius
  const rz = geometry.ZONE_RZ * ZONE_SHRINK - radius
  return (x / rx) ** 2 + (z / rz) ** 2 <= 1
}

function obstacleBlocksLocal(chapter, obstacles, x, z, radius) {
  for (const obstacle of obstacles) {
    if (obstacle.kind === 'circle') {
      const dx = x - obstacle.x
      const dz = z - obstacle.z
      const rr = obstacle.r + radius
      if (dx * dx + dz * dz < rr * rr) return true
    } else if (Math.abs(x - obstacle.x) < obstacle.hx + radius && Math.abs(z - obstacle.z) < obstacle.hz + radius) {
      return true
    }
  }
  for (const character of chapter.characters) {
    const dx = x - character.position[0]
    const dz = z - character.position[2]
    const rr = CHARACTER_RADIUS * (character.scale ?? 1) + radius
    if (dx * dx + dz * dz < rr * rr) return true
  }
  return false
}

export function makeChapterClearance(chapter, geometry, radius) {
  const obstacles = geometry.OBSTACLES.filter((obstacle) => obstacle.chapter === chapter.id)
  return (x, z) => insideZoneLocal(x, z, geometry, radius) && !obstacleBlocksLocal(chapter, obstacles, x, z, radius)
}

function nearestClear(clear, x, z) {
  if (clear(x, z)) return { x, z }
  for (let radius = 0.25; radius <= 1.75; radius += 0.25) {
    for (let i = 0; i < 24; i++) {
      const angle = i / 24 * Math.PI * 2
      const cx = x + Math.cos(angle) * radius
      const cz = z + Math.sin(angle) * radius
      if (clear(cx, cz)) return { x: cx, z: cz }
    }
  }
  return null
}

function lineClear(clear, a, b) {
  const distance = Math.hypot(b.x - a.x, b.z - a.z)
  const steps = Math.max(1, Math.ceil(distance / 0.18))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    if (!clear(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false
  }
  return true
}

function simplifyPath(clear, path) {
  if (path.length <= 2) return path
  const out = [path[0]]
  let i = 0
  while (i < path.length - 1) {
    let j = path.length - 1
    while (j > i + 1 && !lineClear(clear, path[i], path[j])) j--
    out.push(path[j])
    i = j
  }
  return out
}

/** Plan a front-to-back route through the central zone area in local chapter coordinates. */
export function planChapterCenterRoute(chapter, geometry, radius = 0.34) {
  const clear = makeChapterClearance(chapter, geometry, radius)
  const halfRouteZ = geometry.ZONE_RZ * 0.72
  const wantedStart = nearestClear(clear, 0, halfRouteZ)
  const wantedEnd = nearestClear(clear, 0, -halfRouteZ)
  const directCenterClear = !!wantedStart && !!wantedEnd && lineClear(clear, wantedStart, wantedEnd)
  if (!wantedStart || !wantedEnd) return { pass: false, reason: 'no clear central start/end', directCenterClear, waypoints: [] }

  const step = 0.3
  const xCount = Math.floor((geometry.ZONE_RX * ZONE_SHRINK - radius) * 2 / step)
  const zCount = Math.floor((geometry.ZONE_RZ * ZONE_SHRINK - radius) * 2 / step)
  const x0 = -((xCount - 1) * step) / 2
  const z0 = -((zCount - 1) * step) / 2
  const index = (ix, iz) => iz * xCount + ix
  const cellOf = (point) => ({
    ix: Math.max(0, Math.min(xCount - 1, Math.round((point.x - x0) / step))),
    iz: Math.max(0, Math.min(zCount - 1, Math.round((point.z - z0) / step))),
  })
  const pointOf = (ix, iz) => ({ x: x0 + ix * step, z: z0 + iz * step })
  const startCell = cellOf(wantedStart)
  const endCell = cellOf(wantedEnd)
  const startIndex = index(startCell.ix, startCell.iz)
  const endIndex = index(endCell.ix, endCell.iz)
  const total = xCount * zCount
  const blocked = new Uint8Array(total)
  for (let iz = 0; iz < zCount; iz++) for (let ix = 0; ix < xCount; ix++) {
    const p = pointOf(ix, iz)
    blocked[index(ix, iz)] = clear(p.x, p.z) ? 0 : 1
  }
  blocked[startIndex] = 0
  blocked[endIndex] = 0

  const previous = new Int32Array(total).fill(-1)
  const seen = new Uint8Array(total)
  const queue = new Int32Array(total)
  let head = 0
  let tail = 0
  queue[tail++] = startIndex
  seen[startIndex] = 1
  let found = false
  while (head < tail && !found) {
    const current = queue[head++]
    if (current === endIndex) { found = true; break }
    const ix = current % xCount
    const iz = Math.floor(current / xCount)
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = ix + dx
      const nz = iz + dz
      if (nx < 0 || nz < 0 || nx >= xCount || nz >= zCount) continue
      const next = index(nx, nz)
      if (seen[next] || blocked[next]) continue
      seen[next] = 1
      previous[next] = current
      queue[tail++] = next
    }
  }
  if (!seen[endIndex]) return { pass: false, reason: 'no collision-free front-to-back route', directCenterClear, waypoints: [] }

  const cells = []
  for (let at = endIndex; at !== -1; at = previous[at]) cells.push(at)
  cells.reverse()
  const dense = cells.map((cell) => pointOf(cell % xCount, Math.floor(cell / xCount)))
  dense[0] = wantedStart
  dense[dense.length - 1] = wantedEnd
  const waypoints = simplifyPath(clear, dense)
  return { pass: true, directCenterClear, waypoints, denseCells: dense.length, start: wantedStart, end: wantedEnd }
}
