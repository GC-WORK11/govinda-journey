export type FrameSample = {
  index: number
  time: number
  dt: number
  cpuMs: number
  renderMs: number
  drawCalls: number
  triangles: number
  heapBytes: number
}

/** Fixed-size circular frame recorder. Zero allocations after construction. */
export class FrameRecorder {
  readonly dt: Float32Array
  readonly cpu: Float32Array
  readonly render: Float32Array
  readonly calls: Uint32Array
  readonly tris: Uint32Array
  readonly heap: Float64Array
  readonly times: Float64Array
  head = 0
  count = 0
  frame = 0
  private lastTime = 0

  constructor(readonly capacity = 2048) {
    this.dt = new Float32Array(capacity)
    this.cpu = new Float32Array(capacity)
    this.render = new Float32Array(capacity)
    this.calls = new Uint32Array(capacity)
    this.tris = new Uint32Array(capacity)
    this.heap = new Float64Array(capacity)
    this.times = new Float64Array(capacity)
  }

  begin(time = performance.now()) { this.lastTime = time }

  /** Write one frame sample. Values not supplied by the renderer can stay zero. */
  end(time = performance.now(), cpuMs = 0, renderMs = 0, drawCalls = 0, triangles = 0, heapBytes = heapNow()) {
    const i = this.head
    this.times[i] = time
    this.dt[i] = this.lastTime ? time - this.lastTime : 0
    this.cpu[i] = cpuMs
    this.render[i] = renderMs
    this.calls[i] = drawCalls
    this.tris[i] = triangles
    this.heap[i] = heapBytes
    this.head = (this.head + 1) % this.capacity
    this.count = Math.min(this.capacity, this.count + 1)
    this.frame++
    this.lastTime = time
  }

  fillOrdered(values: ArrayLike<number>, source: ArrayLike<number>) {
    const n = Math.min(this.count, values.length)
    for (let j = 0; j < n; j++) {
      const idx = (this.head - this.count + j + this.capacity * 2) % this.capacity
      ;(values as any)[j] = source[idx]
    }
    return n
  }
}

export type PerfSummary = {
  frames: number
  fpsAvg: number
  fpsP50: number
  fpsP95: number
  frameMsP50: number
  frameMsP95: number
  frameMsP99: number
  cpuMsP95: number
  renderMsP95: number
  drawCallsP50: number
  drawCallsP95: number
  trianglesP50: number
  heapMB: number | null
}

/** Scratch buffers are caller-owned so even summaries avoid hidden allocation on the hot path. */
export function summarizeFrames(rec: FrameRecorder, scratchA = new Float32Array(rec.capacity), scratchB = new Float32Array(rec.capacity)): PerfSummary {
  const n = rec.fillOrdered(scratchA, rec.dt)
  const cpuN = rec.fillOrdered(scratchB, rec.cpu)
  const dts: number[] = []
  const cpus: number[] = []
  for (let i = 1; i < n; i++) if (scratchA[i] > 0) dts.push(scratchA[i])
  for (let i = 0; i < cpuN; i++) cpus.push(scratchB[i])
  dts.sort((a, b) => a - b)
  cpus.sort((a, b) => a - b)
  const fps = dts.map((x) => 1000 / Math.max(0.001, x)).sort((a, b) => a - b)
  const avgDt = dts.reduce((a, x) => a + x, 0) / Math.max(1, dts.length)
  const calls = Array.from(rec.calls.slice(0, rec.count)).sort((a, b) => a - b)
  const tris = Array.from(rec.tris.slice(0, rec.count)).sort((a, b) => a - b)
  const renders: number[] = []
  for (let i = 0; i < rec.count; i++) renders.push(rec.render[i])
  renders.sort((a, b) => a - b)
  const latestHeap = rec.count ? rec.heap[(rec.head - 1 + rec.capacity) % rec.capacity] : 0
  return {
    frames: n,
    fpsAvg: avgDt ? 1000 / avgDt : 0,
    fpsP50: percentile(fps, 0.5),
    fpsP95: percentile(fps, 0.95),
    frameMsP50: percentile(dts, 0.5),
    frameMsP95: percentile(dts, 0.95),
    frameMsP99: percentile(dts, 0.99),
    cpuMsP95: percentile(cpus, 0.95),
    renderMsP95: percentile(renders, 0.95),
    drawCallsP50: percentile(calls, 0.5),
    drawCallsP95: percentile(calls, 0.95),
    trianglesP50: percentile(tris, 0.5),
    heapMB: latestHeap ? latestHeap / 1048576 : null,
  }
}

export function percentile(sorted: ArrayLike<number>, p: number) {
  if (!sorted.length) return 0
  const i = (sorted.length - 1) * p
  const lo = Math.floor(i), hi = Math.ceil(i)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo)
}

export function heapNow() {
  const memory = (performance as Performance & { memory?: { usedJSHeapSize?: number } }).memory
  return memory?.usedJSHeapSize ?? 0
}

export type RendererInfoLike = {
  render?: { calls?: number; triangles?: number }
  memory?: { geometries?: number; textures?: number }
  getPixelRatio?: () => number
}

export function rendererCounts(info: RendererInfoLike | null | undefined, out = { calls: 0, triangles: 0 }) {
  out.calls = info?.render?.calls ?? 0
  out.triangles = info?.render?.triangles ?? 0
  return out
}

/** QA/test hook shape exposed by harnesses as window.__v6Perf. */
export type V6PerfHook = {
  summary: () => PerfSummary
  renderer: () => { calls: number; triangles: number; geometries: number; textures: number; pixelRatio: number }
  reset: () => void
}
