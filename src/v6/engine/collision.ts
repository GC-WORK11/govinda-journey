import type { Vec3 } from './math'
import { clamp } from './math'

/** Axis-aligned collision primitive. Coordinates are world space. */
export type StaticBox = {
  id: number
  minX: number; minY: number; minZ: number
  maxX: number; maxY: number; maxZ: number
  walkable: boolean
  blocking: boolean
  friction: number
  userData?: unknown
}

export type CapsuleBody = {
  radius: number
  height: number
  stepHeight: number
}

export type MoveResult = {
  grounded: boolean
  groundId: number
  hitX: boolean
  hitY: boolean
  hitZ: boolean
  stepped: boolean
}

export type RayHit = {
  dist: number
  id: number
  nx: number
  ny: number
  nz: number
}

const EPS = 1e-5

/** Fixed-capacity collision world. Registration is setup-time; queries allocate nothing. */
export class CollisionWorld {
  readonly boxes: StaticBox[] = []
  readonly capacity: number
  private nextId = 1
  private readonly byId = new Map<number, StaticBox>()
  private readonly groundProbe = { y: 0, id: 0 }
  private readonly cellSize = 8
  private readonly cells = new Map<number, number[]>()
  private readonly queryStamps: Uint32Array
  private readonly queryBuffer: Int32Array
  private readonly largeIndexes: Int32Array
  private readonly standBuffer: Int32Array
  private readonly groundBuffer: Int32Array
  private queryStamp = 0
  private largeCount = 0
  private broadphaseDirty = true
  constructor(capacity = 4096) {
    this.capacity = capacity
    this.queryStamps = new Uint32Array(capacity)
    this.queryBuffer = new Int32Array(capacity)
    this.largeIndexes = new Int32Array(capacity)
    this.standBuffer = new Int32Array(capacity)
    this.groundBuffer = new Int32Array(capacity)
  }

  clear() { this.boxes.length = 0; this.nextId = 1; this.cells.clear(); this.byId.clear(); this.broadphaseDirty = true }

  addBox(center: Vec3, size: Vec3, opts: Partial<Pick<StaticBox, 'walkable' | 'blocking' | 'friction' | 'userData'>> = {}): number {
    if (this.boxes.length >= this.capacity) throw new Error(`CollisionWorld capacity ${this.capacity} exhausted`)
    const id = this.nextId++
    const box: StaticBox = {
      id,
      minX: center.x - size.x / 2, minY: center.y - size.y / 2, minZ: center.z - size.z / 2,
      maxX: center.x + size.x / 2, maxY: center.y + size.y / 2, maxZ: center.z + size.z / 2,
      walkable: opts.walkable ?? true, blocking: opts.blocking ?? true, friction: opts.friction ?? 1,
      userData: opts.userData,
    }
    this.boxes.push(box)
    this.byId.set(id, box)
    this.broadphaseDirty = true
    return id
  }

  removeBox(id: number) {
    const i = this.boxes.findIndex((b) => b.id === id)
    if (i >= 0) {
      const last = this.boxes.pop()!
      if (i < this.boxes.length) this.boxes[i] = last
    }
    this.byId.delete(id)
    this.broadphaseDirty = true
  }

  /** Stable registration lookup for raycast/ground ids. Returns null after removal. */
  getBox(id: number) { return this.byId.get(id) ?? null }

  /** Uniform X/Z broadphase for static worlds. Rebuilds only after structural registration changes. */
  private rebuildBroadphase() {
    this.cells.clear()
    this.largeCount = 0
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i]
      const x0 = Math.floor(b.minX / this.cellSize), x1 = Math.floor(b.maxX / this.cellSize)
      const z0 = Math.floor(b.minZ / this.cellSize), z1 = Math.floor(b.maxZ / this.cellSize)
      // Large platforms/terrain live in an always-checked list instead of thousands of grid cells.
      if ((x1 - x0 + 1) * (z1 - z0 + 1) > 16) { this.largeIndexes[this.largeCount++] = i; continue }
      for (let cx = x0; cx <= x1; cx++) {
        for (let cz = z0; cz <= z1; cz++) {
          const key = (cx + 32768) * 65536 + (cz + 32768)
          let list = this.cells.get(key)
          if (!list) this.cells.set(key, list = [])
          list.push(i)
        }
      }
    }
    this.broadphaseDirty = false
  }

  /** Fill queryBuffer with unique box indexes overlapping an X/Z rectangle. Returns count. No allocation. */
  private queryXZ(minX: number, minZ: number, maxX: number, maxZ: number, out = this.queryBuffer): number {
    if (this.broadphaseDirty) this.rebuildBroadphase()
    this.queryStamp++
    if (this.queryStamp === 0) { this.queryStamps.fill(0); this.queryStamp = 1 }
    const stamp = this.queryStamp
    let count = 0
    const x0 = Math.floor(minX / this.cellSize), x1 = Math.floor(maxX / this.cellSize)
    const z0 = Math.floor(minZ / this.cellSize), z1 = Math.floor(maxZ / this.cellSize)
    for (let j = 0; j < this.largeCount; j++) {
      const index = this.largeIndexes[j]
      if (this.queryStamps[index] !== stamp) {
        this.queryStamps[index] = stamp
        const b = this.boxes[index]
        if (b && b.minX <= maxX && b.maxX >= minX && b.minZ <= maxZ && b.maxZ >= minZ && count < out.length) out[count++] = index
      }
    }
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const list = this.cells.get((cx + 32768) * 65536 + (cz + 32768))
        if (!list) continue
        for (let j = 0; j < list.length; j++) {
          const index = list[j]
          if (this.queryStamps[index] === stamp) continue
          this.queryStamps[index] = stamp
          const b = this.boxes[index]
          if (!b || b.minX > maxX || b.maxX < minX || b.minZ > maxZ || b.maxZ < minZ) continue
          if (count < out.length) out[count++] = index
        }
      }
    }
    return count
  }

  private queryBodyXZ(x: number, z: number, body: CapsuleBody, margin = 0.08, out = this.queryBuffer) {
    return this.queryXZ(x - body.radius - margin, z - body.radius - margin, x + body.radius + margin, z + body.radius + margin, out)
  }

  /** Allocation-free internal form of groundAt. */
  private groundAtInto(x: number, y: number, z: number, radius: number, out: { y: number; id: number }) {
    out.y = -Infinity
    out.id = 0
    const count = this.queryXZ(x - radius, z - radius, x + radius, z + radius, this.groundBuffer)
    for (let i = 0; i < count; i++) {
      const b = this.boxes[this.groundBuffer[i]]
      if (!b.walkable) continue
      if (x + radius < b.minX || x - radius > b.maxX || z + radius < b.minZ || z - radius > b.maxZ) continue
      if (b.maxY <= y + 0.35 && b.maxY > out.y) { out.y = b.maxY; out.id = b.id }
    }
    return out.id !== 0
  }

  /** Highest walkable surface below `x,z` at or under y. Setup/QA convenience; hot paths use groundAtInto. */
  groundAt(x: number, y: number, z: number, radius = 0.32): { y: number; id: number } {
    const out = { y: -Infinity, id: 0 }
    this.groundAtInto(x, y, z, radius, out)
    return out
  }

  overlapsFootprint(x: number, y: number, z: number, body: CapsuleBody, box: StaticBox) {
    return x + body.radius > box.minX && x - body.radius < box.maxX &&
      y + body.height > box.minY + EPS && y < box.maxY - EPS &&
      z + body.radius > box.minZ && z - body.radius < box.maxZ
  }

  private canStandAt(x: number, y: number, z: number, body: CapsuleBody, ignoreId: number) {
    const count = this.queryBodyXZ(x, z, body, 0.08, this.standBuffer)
    for (let i = 0; i < count; i++) {
      const b = this.boxes[this.standBuffer[i]]
      if (!b.blocking || b.id === ignoreId) continue
      if (this.overlapsFootprint(x, y, z, body, b)) return false
    }
    return true
  }

  private moveHorizontalAxis(pos: Vec3, vel: Vec3, dt: number, body: CapsuleBody, out: MoveResult, axis: 'x' | 'z') {
    const delta = vel[axis] * dt
    if (!delta) return
    const old = pos[axis]
    pos[axis] += delta
    const broadCount = this.queryBodyXZ(pos.x, pos.z, body, Math.abs(delta) + 0.08)
    for (let q = 0; q < broadCount; q++) {
      const b = this.boxes[this.queryBuffer[q]]
      if (!b.blocking || !this.overlapsFootprint(pos.x, pos.y, pos.z, body, b)) continue
      const rise = b.maxY - pos.y
      const sideClearance = axis === 'x'
        ? Math.max(pos.z + body.radius - b.minZ, b.maxZ - (pos.z - body.radius))
        : Math.max(pos.x + body.radius - b.minX, b.maxX - (pos.x - body.radius))
      if (rise > EPS && rise <= body.stepHeight && sideClearance > 0 && this.canStandAt(pos.x, b.maxY + EPS, pos.z, body, b.id)) {
        pos.y = b.maxY + EPS
        out.stepped = true
        continue
      }
      pos[axis] = delta > 0 ? (axis === 'x' ? b.minX - body.radius - EPS : b.minZ - body.radius - EPS) : (axis === 'x' ? b.maxX + body.radius + EPS : b.maxZ + body.radius + EPS)
      vel[axis] = 0
      if (axis === 'x') out.hitX = true; else out.hitZ = true
    }
    if (!Number.isFinite(pos[axis])) pos[axis] = old
  }

  /**
   * Deterministic axis-separated capsule/AABB movement. `pos` is foot position.
   * Stepping is intentionally conservative: only if the target is free at raised foot height.
   * Hot path performs no object allocation; all scratch state is reused.
   */
  moveCapsule(pos: Vec3, vel: Vec3, dt: number, body: CapsuleBody, out: MoveResult): MoveResult {
    out.grounded = false; out.groundId = 0; out.hitX = false; out.hitY = false; out.hitZ = false; out.stepped = false
    this.moveHorizontalAxis(pos, vel, dt, body, out, 'x')
    this.moveHorizontalAxis(pos, vel, dt, body, out, 'z')

    pos.y += vel.y * dt
    const verticalCount = this.queryBodyXZ(pos.x, pos.z, body, 0.08)
    for (let q = 0; q < verticalCount; q++) {
      const b = this.boxes[this.queryBuffer[q]]
      if (!b.blocking || !this.overlapsFootprint(pos.x, pos.y, pos.z, body, b)) continue
      if (vel.y <= 0 && pos.y >= b.maxY - Math.max(0.25, body.stepHeight)) {
        pos.y = b.maxY
        vel.y = 0
        out.grounded = true
        out.groundId = b.id
      } else if (vel.y > 0) {
        pos.y = b.minY - body.height - EPS
        vel.y = 0
        out.hitY = true
      } else {
        const pushUp = b.maxY - pos.y
        if (pushUp <= body.stepHeight && this.canStandAt(pos.x, b.maxY + EPS, pos.z, body, b.id)) {
          pos.y = b.maxY + EPS
          out.stepped = true
        } else {
          pos.y = vel.y >= 0 ? b.minY - body.height - EPS : b.maxY + EPS
          vel.y = 0
          out.hitY = true
        }
      }
    }

    // Ground probe after horizontal/vertical resolution. This prevents vibrating contact.
    if (!out.grounded && vel.y <= 0) {
      const g = this.groundProbe
      this.groundAtInto(pos.x, pos.y + 0.05, pos.z, body.radius, g)
      if (g.id && pos.y - g.y <= 0.055) {
        pos.y = g.y
        vel.y = 0
        out.grounded = true
        out.groundId = g.id
      }
    }
    return out
  }

  /**
   * Exact raycast against blocking AABBs using slab intersection. `rd` must be normalized. Result is caller-owned.
   * Broadphase uses the ray's X/Z bounds only as a conservative candidate filter; exactness is unchanged.
   */
  raycast(ro: Vec3, rd: Vec3, maxDist: number, hit: RayHit): boolean {
    const endX = ro.x + rd.x * maxDist, endZ = ro.z + rd.z * maxDist
    const count = this.queryXZ(Math.min(ro.x, endX) - 0.05, Math.min(ro.z, endZ) - 0.05, Math.max(ro.x, endX) + 0.05, Math.max(ro.z, endZ) + 0.05)
    let best = maxDist, bestId = 0, nx = 0, ny = 0, nz = 0
    for (let q = 0; q < count; q++) {
      const b = this.boxes[this.queryBuffer[q]]
      if (!b.blocking) continue
      let t0 = 0, t1 = best
      let axisX = 0, axisY = 0, axisZ = 0

      if (Math.abs(rd.x) < EPS) {
        if (ro.x < b.minX || ro.x > b.maxX) continue
      } else {
        const inv = 1 / rd.x
        let ta = (b.minX - ro.x) * inv, tb = (b.maxX - ro.x) * inv
        let sign = -1
        if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; sign = 1 }
        if (ta > t0) { t0 = ta; axisX = sign; axisY = 0; axisZ = 0 }
        t1 = Math.min(t1, tb)
        if (t0 > t1) continue
      }

      if (Math.abs(rd.y) < EPS) {
        if (ro.y < b.minY || ro.y > b.maxY) continue
      } else {
        const inv = 1 / rd.y
        let ta = (b.minY - ro.y) * inv, tb = (b.maxY - ro.y) * inv
        let sign = -1
        if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; sign = 1 }
        if (ta > t0) { t0 = ta; axisX = 0; axisY = sign; axisZ = 0 }
        t1 = Math.min(t1, tb)
        if (t0 > t1) continue
      }

      if (Math.abs(rd.z) < EPS) {
        if (ro.z < b.minZ || ro.z > b.maxZ) continue
      } else {
        const inv = 1 / rd.z
        let ta = (b.minZ - ro.z) * inv, tb = (b.maxZ - ro.z) * inv
        let sign = -1
        if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; sign = 1 }
        if (ta > t0) { t0 = ta; axisX = 0; axisY = 0; axisZ = sign }
        t1 = Math.min(t1, tb)
        if (t0 > t1) continue
      }

      if (t0 >= 0 && t0 < best) {
        best = t0; bestId = b.id; nx = axisX; ny = axisY; nz = axisZ
      }
    }
    if (!bestId) return false
    hit.dist = best; hit.id = bestId; hit.nx = nx; hit.ny = ny; hit.nz = nz
    return true
  }

  /** Raycast downward for camera IK, spawn checks, and QA. Returns false when no walkable surface is hit. */
  raycastDown(x: number, y: number, z: number, maxDist: number, hit: { y: number; id: number; dist: number }): boolean {
    let best = Infinity, id = 0, hy = 0
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i]
      if (!b.walkable || x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue
      const d = y - b.maxY
      if (d >= 0 && d <= maxDist && d < best) { best = d; id = b.id; hy = b.maxY }
    }
    if (!id) return false
    hit.y = hy; hit.id = id; hit.dist = best
    return true
  }

  /** Sphere-ish ray query used by interactions and triggers. Exact enough for gameplay prompts. */
  raySphereHit(ro: Vec3, rd: Vec3, center: Vec3, radius: number, maxDist: number): number {
    const ox = center.x - ro.x, oy = center.y - ro.y, oz = center.z - ro.z
    const tca = ox * rd.x + oy * rd.y + oz * rd.z
    if (tca < 0 || tca - radius > maxDist) return Infinity
    const d2 = ox * ox + oy * oy + oz * oz - tca * tca
    const r2 = radius * radius
    if (d2 > r2) return Infinity
    const t = tca - Math.sqrt(Math.max(0, r2 - d2))
    return t >= 0 && t <= maxDist ? t : Infinity
  }
}

export const DEFAULT_BODY: CapsuleBody = { radius: 0.32, height: 1.72, stepHeight: 0.42 }
