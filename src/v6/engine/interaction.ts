import type { Vec3 } from './math'
import type { CollisionWorld, RayHit } from './collision'

const occlusionRay: Vec3 = { x: 0, y: 0, z: 0 }
const occlusionHit: RayHit = { dist: 0, id: 0, nx: 0, ny: 0, nz: 0 }

export type InteractionHandler = (id: string, userData?: unknown) => void

export type Interactable = {
  id: string
  pos: Vec3
  radius: number
  promptRadius: number
  enabled: boolean
  once: boolean
  userData?: unknown
  onUse: InteractionHandler
}

export type InteractionHit = {
  id: string
  dist: number
  score: number
  userData?: unknown
  interactable: Interactable | null
}

/** Fixed-capacity interaction/trigger registry. Runtime queries mutate `hit`; no allocation. */
export class InteractionWorld {
  readonly items: Interactable[] = []
  private readonly active = new Set<string>()
  constructor(readonly capacity = 512) {}

  add(item: Interactable) {
    if (this.items.length >= this.capacity) throw new Error(`InteractionWorld capacity ${this.capacity} exhausted`)
    this.items.push(item)
    if (item.enabled) this.active.add(item.id)
    return item
  }

  remove(id: string) {
    const i = this.items.findIndex((x) => x.id === id)
    if (i >= 0) {
      const last = this.items.pop()!
      if (i < this.items.length) this.items[i] = last
    }
    this.active.delete(id)
  }

  setEnabled(id: string, enabled: boolean) {
    const item = this.items.find((x) => x.id === id)
    if (item) item.enabled = enabled
    if (enabled) this.active.add(id); else this.active.delete(id)
  }

  clearFrame(hit: InteractionHit) {
    hit.id = ''; hit.dist = Infinity; hit.score = -Infinity; hit.userData = undefined; hit.interactable = null
    return hit
  }

  /**
   * Choose the best usable target. Forward ray-alignment wins inside prompt radius;
   * close proximity still works for mobile/users who cannot precisely aim.
   */
  query(eye: Vec3, forward: Vec3, maxDist: number, hit: InteractionHit, now = 0, collision?: CollisionWorld): InteractionHit {
    this.clearFrame(hit)
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i]
      if (!it.enabled) continue
      const dx = it.pos.x - eye.x, dy = it.pos.y - eye.y, dz = it.pos.z - eye.z
      const d2 = dx * dx + dy * dy + dz * dz
      const pr = Math.max(it.promptRadius, maxDist)
      if (d2 > pr * pr) continue
      const dist = Math.sqrt(d2) || 0.0001
      const align = (dx * forward.x + dy * forward.y + dz * forward.z) / dist
      const inRay = align > 0.86 && dist <= maxDist + it.radius
      const inProximity = dist <= it.promptRadius
      if (!inRay && !inProximity) continue
      if (collision && dist > 0.001) {
        const inv = 1 / dist
        occlusionRay.x = dx * inv; occlusionRay.y = dy * inv; occlusionRay.z = dz * inv
        if (collision.raycast(eye, occlusionRay, dist, occlusionHit) && occlusionHit.dist < dist - Math.min(0.25, it.radius * 0.5)) continue
      }
      const score = align * 2 - dist / Math.max(1, maxDist)
      if (score > hit.score) {
        hit.id = it.id; hit.dist = dist; hit.score = score; hit.userData = it.userData; hit.interactable = it
      }
    }
    void now
    return hit
  }

  use(hit: InteractionHit) {
    const it = hit.interactable
    if (!it || !it.enabled) return false
    if (it.once) it.enabled = false
    it.onUse(it.id, it.userData)
    return true
  }
}

export function createInteractionHit(): InteractionHit {
  return { id: '', dist: Infinity, score: -Infinity, userData: undefined, interactable: null }
}

/** Trigger volume abstraction for story beats. `contains` is called from fixed steps. */
export type TriggerVolume = {
  id: string
  min: Vec3
  max: Vec3
  once: boolean
  enabled: boolean
  inside: boolean
  onEnter: (id: string) => void
  onExit?: (id: string) => void
  userData?: unknown
}

export function updateTrigger(volume: TriggerVolume, point: Vec3) {
  if (!volume.enabled) return
  const inside = point.x >= volume.min.x && point.x <= volume.max.x &&
    point.y >= volume.min.y && point.y <= volume.max.y &&
    point.z >= volume.min.z && point.z <= volume.max.z
  if (inside && !volume.inside) {
    volume.inside = true
    volume.onEnter(volume.id)
    if (volume.once) volume.enabled = false
  } else if (!inside && volume.inside) {
    volume.inside = false
    volume.onExit?.(volume.id)
  }
}

/** Fixed-capacity trigger registry for story lanes. Update once per fixed step with the player foot position. */
export class TriggerWorld {
  readonly items: TriggerVolume[] = []
  constructor(readonly capacity = 256) {}

  add(volume: TriggerVolume) {
    if (this.items.length >= this.capacity) throw new Error(`TriggerWorld capacity ${this.capacity} exhausted`)
    this.items.push(volume)
    return volume
  }

  remove(id: string) {
    const i = this.items.findIndex((x) => x.id === id)
    if (i >= 0) {
      const last = this.items.pop()!
      if (i < this.items.length) this.items[i] = last
    }
  }

  setEnabled(id: string, enabled: boolean) {
    const item = this.items.find((x) => x.id === id)
    if (item) item.enabled = enabled
  }

  clear() { this.items.length = 0 }

  /** No allocation; callback order follows registration order except after removals. */
  update(point: Vec3) {
    for (let i = 0; i < this.items.length; i++) updateTrigger(this.items[i], point)
  }
}
