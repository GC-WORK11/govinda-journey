import type * as THREE from 'three'

export type IntegratedPerfSummary = {
  frames: number
  fpsAvg: number
  fpsP50: number
  fpsP95: number
  frameMsP50: number
  frameMsP95: number
  frameMsP99: number
  playerCpuMsP50: number
  playerCpuMsP95: number
  drawCallsP50: number
  drawCallsP95: number
  trianglesP50: number
  trianglesP95: number
  heapMB: number | null
  heapMBStart: number | null
  heapMBEnd: number | null
  heapMBDelta: number | null
}

const CAPACITY = 4096
const dtMs = new Float32Array(CAPACITY)
const cpuMs = new Float32Array(CAPACITY)
const calls = new Uint32Array(CAPACITY)
const triangles = new Uint32Array(CAPACITY)
const heap = new Float64Array(CAPACITY)
let head = 0
let count = 0
let frame = 0

function heapNow() {
  const memory = (performance as Performance & { memory?: { usedJSHeapSize?: number } }).memory
  return memory?.usedJSHeapSize ?? 0
}

/** Record one composed-world frame. Renderer counts are from the most recently completed render. */
export function recordIntegratedFrame(frameDtMs: number, playerCpuMs: number, renderer: THREE.WebGLRenderer) {
  const i = head
  dtMs[i] = frameDtMs
  cpuMs[i] = playerCpuMs
  calls[i] = renderer.info.render.calls
  triangles[i] = renderer.info.render.triangles
  heap[i] = heapNow()
  head = (head + 1) % CAPACITY
  count = Math.min(CAPACITY, count + 1)
  frame++
}

export function resetIntegratedPerf() {
  head = 0
  count = 0
  frame = 0
}

function orderedCopy(source: ArrayLike<number>, target: number[]) {
  target.length = 0
  for (let j = 0; j < count; j++) {
    const index = (head - count + j + CAPACITY * 2) % CAPACITY
    target.push(source[index])
  }
  return target
}

function percentile(sorted: number[], p: number) {
  if (!sorted.length) return 0
  const i = (sorted.length - 1) * p
  const lo = Math.floor(i)
  const hi = Math.ceil(i)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo)
}

/** QA-only summarization; allocations are deliberately kept out of recordIntegratedFrame. */
export function summarizeIntegratedPerf(): IntegratedPerfSummary {
  const dts = orderedCopy(dtMs, []).filter((v) => v > 0).sort((a, b) => a - b)
  const cpus = orderedCopy(cpuMs, []).sort((a, b) => a - b)
  const dc = orderedCopy(calls, []).sort((a, b) => a - b)
  const tris = orderedCopy(triangles, []).sort((a, b) => a - b)
  const avgDt = dts.reduce((a, x) => a + x, 0) / Math.max(1, dts.length)
  const fps = dts.map((x) => 1000 / Math.max(0.001, x)).sort((a, b) => a - b)
  const latestHeap = count ? heap[(head - 1 + CAPACITY) % CAPACITY] : 0
  const oldestHeap = count ? heap[(head - count + CAPACITY) % CAPACITY] : 0
  return {
    frames: count,
    fpsAvg: avgDt ? 1000 / avgDt : 0,
    fpsP50: percentile(fps, 0.5),
    fpsP95: percentile(fps, 0.95),
    frameMsP50: percentile(dts, 0.5),
    frameMsP95: percentile(dts, 0.95),
    frameMsP99: percentile(dts, 0.99),
    playerCpuMsP50: percentile(cpus, 0.5),
    playerCpuMsP95: percentile(cpus, 0.95),
    drawCallsP50: percentile(dc, 0.5),
    drawCallsP95: percentile(dc, 0.95),
    trianglesP50: percentile(tris, 0.5),
    trianglesP95: percentile(tris, 0.95),
    heapMB: latestHeap ? latestHeap / 1048576 : null,
    heapMBStart: oldestHeap ? oldestHeap / 1048576 : null,
    heapMBEnd: latestHeap ? latestHeap / 1048576 : null,
    heapMBDelta: oldestHeap && latestHeap ? (latestHeap - oldestHeap) / 1048576 : null,
  }
}

export function integratedPerfFrameCount() {
  return frame
}
