import type { MoveInput } from './simulation'

/**
 * Fixed-capacity deterministic input tape for QA replay and regression evidence.
 * Typed arrays avoid per-step allocation. Inputs are stored exactly as sampled; callers
 * may quantize before recording when cross-platform float bitwise identity is required.
 */
export class InputTape {
  readonly x: Float64Array
  readonly z: Float64Array
  readonly lookX: Float64Array
  readonly lookY: Float64Array
  readonly flags: Uint8Array
  startStep: number
  count = 0

  constructor(readonly capacity = 65536, startStep = 0) {
    this.x = new Float64Array(capacity)
    this.z = new Float64Array(capacity)
    this.lookX = new Float64Array(capacity)
    this.lookY = new Float64Array(capacity)
    this.flags = new Uint8Array(capacity)
    this.startStep = startStep
  }

  record(input: MoveInput) {
    if (this.count >= this.capacity) return false
    const i = this.count++
    this.x[i] = input.x
    this.z[i] = input.z
    this.lookX[i] = input.lookX
    this.lookY[i] = input.lookY
    this.flags[i] = (input.jump ? 1 : 0) | (input.sprint ? 2 : 0)
    return true
  }

  /** Read tape entry into caller-owned input. Returns false outside the recorded range. */
  playback(step: number, out: MoveInput) {
    const i = step - this.startStep
    if (i < 0 || i >= this.count) return false
    out.x = this.x[i]
    out.z = this.z[i]
    out.lookX = this.lookX[i]
    out.lookY = this.lookY[i]
    out.jump = (this.flags[i] & 1) !== 0
    out.sprint = (this.flags[i] & 2) !== 0
    return true
  }

  clear(startStep = 0) {
    this.count = 0
    this.startStep = startStep
  }
}

/** Quantize analog input before recording when exact replay equality matters more than tiny input differences. */
export function quantizeInput(input: MoveInput, scale = 10000) {
  input.x = Math.round(input.x * scale) / scale
  input.z = Math.round(input.z * scale) / scale
  input.lookX = Math.round(input.lookX * scale) / scale
  input.lookY = Math.round(input.lookY * scale) / scale
  return input
}
