/** Fixed timestep scheduler. Simulation is deterministic; rendering consumes interpolation alpha. */
export const DEFAULT_FIXED_DT = 1 / 120
export const MAX_FRAME_TIME = 0.1
export const MAX_CATCHUP_STEPS = 8

export type StepClockState = {
  fixedDt: number
  accumulator: number
  simTime: number
  step: number
  alpha: number
}

export type StepResult = { steps: number; alpha: number; dropped: boolean }

export function createStepClock(fixedDt = DEFAULT_FIXED_DT): StepClockState {
  return { fixedDt, accumulator: 0, simTime: 0, step: 0, alpha: 0 }
}

/**
 * Advance a deterministic simulation. `stepFn` must not allocate and must only mutate state.
 * A render-frame hitch is clamped instead of spiralling; `dropped` reports that real time was discarded.
 */
/** Allocation-free form of advanceFixed; hot runtimes should reuse `out`. */
export function advanceFixedInto(
  clock: StepClockState,
  frameDt: number,
  stepFn: (dt: number, step: number, simTime: number) => void,
  out: StepResult,
): StepResult {
  const dt = Math.min(Math.max(0, frameDt), MAX_FRAME_TIME)
  const dropped = frameDt > MAX_FRAME_TIME
  clock.accumulator += dt
  let steps = 0
  while (clock.accumulator >= clock.fixedDt && steps < MAX_CATCHUP_STEPS) {
    stepFn(clock.fixedDt, clock.step, clock.simTime)
    clock.step++
    clock.simTime += clock.fixedDt
    clock.accumulator -= clock.fixedDt
    steps++
  }
  if (steps === MAX_CATCHUP_STEPS && clock.accumulator >= clock.fixedDt) clock.accumulator %= clock.fixedDt
  clock.alpha = Math.min(1, clock.accumulator / clock.fixedDt)
  out.steps = steps
  out.alpha = clock.alpha
  out.dropped = dropped
  return out
}

export function advanceFixed(clock: StepClockState, frameDt: number, stepFn: (dt: number, step: number, simTime: number) => void): StepResult {
  return advanceFixedInto(clock, frameDt, stepFn, { steps: 0, alpha: 0, dropped: false })
}

/** Monotonic second clock with pause support; tests can inject times instead. */
export function secondsNow() { return performance.now() / 1000 }
