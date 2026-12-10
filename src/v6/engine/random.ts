/** Deterministic RNG for fixed-step gameplay. State is mutable and saveable; sampling allocates nothing. */
export type RngState = { seed: number; state: number; step: number }

export function createRng(seed: number): RngState {
  return { seed: seed >>> 0, state: seed >>> 0 || 0x6d2b79f5, step: 0 }
}

/** Mulberry32 advance. Returns [0,1). Deterministic across JS engines because math is integer-only. */
export function rngNext(rng: RngState): number {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0
  rng.step++
  let t = rng.state
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function rngRange(rng: RngState, min: number, max: number) {
  return min + (max - min) * rngNext(rng)
}

export function rngInt(rng: RngState, minInclusive: number, maxExclusive: number) {
  return Math.floor(rngRange(rng, minInclusive, maxExclusive))
}

export function resetRng(rng: RngState) {
  rng.state = rng.seed || 0x6d2b79f5
  rng.step = 0
}
