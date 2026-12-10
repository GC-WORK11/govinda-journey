/** Generic object pool for bullets/particles/decals/transient UI payloads. */
export class ObjectPool<T> {
  private free: T[] = []
  private live = new Set<T>()
  constructor(readonly create: () => T, readonly reset: (obj: T) => void, capacity = 128) {
    for (let i = 0; i < capacity; i++) this.free.push(create())
  }
  acquire(): T {
    const obj = this.free.pop() ?? this.create()
    this.live.add(obj)
    return obj
  }
  release(obj: T) {
    if (!this.live.delete(obj)) return
    this.reset(obj)
    this.free.push(obj)
  }
  releaseAll() {
    for (const obj of this.live) { this.reset(obj); this.free.push(obj) }
    this.live.clear()
  }
  get liveCount() { return this.live.size }
  get freeCount() { return this.free.length }
}

/** Minimal renderer-neutral contract implemented by three's InstancedMesh or custom batchers. */
export type MatrixWriter = {
  setMatrixAt(index: number, matrix: unknown): void
  instanceMatrix?: { needsUpdate: boolean }
  count: number
}

export type InstanceTransform = {
  x: number; y: number; z: number
  rx: number; ry: number; rz: number
  sx: number; sy: number; sz: number
}

/** Slot allocator for instanced rendering. Rendering lane supplies matrix composition. */
export class InstanceSlots {
  private free: number[] = []
  private used = new Uint8Array(0)
  constructor(readonly capacity: number) {
    this.used = new Uint8Array(capacity)
    for (let i = capacity - 1; i >= 0; i--) this.free.push(i)
  }
  acquire(): number {
    const slot = this.free.pop()
    if (slot == null) return -1
    this.used[slot] = 1
    return slot
  }
  release(slot: number) {
    if (slot < 0 || slot >= this.capacity || !this.used[slot]) return
    this.used[slot] = 0
    this.free.push(slot)
  }
  clear() {
    this.used.fill(0)
    this.free.length = 0
    for (let i = this.capacity - 1; i >= 0; i--) this.free.push(i)
  }
  get usedCount() { return this.capacity - this.free.length }
}

/** Static instance transform table. Contents are mutated in place and consumed by the renderer. */
export class TransformTable {
  readonly data: Float32Array
  constructor(readonly capacity: number) { this.data = new Float32Array(capacity * 10) }
  set(slot: number, t: InstanceTransform) {
    const i = slot * 10
    this.data[i] = t.x; this.data[i + 1] = t.y; this.data[i + 2] = t.z
    this.data[i + 3] = t.rx; this.data[i + 4] = t.ry; this.data[i + 5] = t.rz
    this.data[i + 6] = t.sx; this.data[i + 7] = t.sy; this.data[i + 8] = t.sz
    this.data[i + 9] = 1
  }
}
