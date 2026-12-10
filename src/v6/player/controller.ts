import { advanceFixedInto, createStepClock, type StepClockState, DEFAULT_FIXED_DT, type StepResult } from '../engine/time'
import { createPlayerState, simulatePlayer, interpolatedPosition, DEFAULT_SIM_CONFIG, type PlayerSimConfig, type PlayerSimState, type MoveInput } from '../engine/simulation'
import { CollisionWorld, DEFAULT_BODY, type CapsuleBody, type MoveResult } from '../engine/collision'
import { InteractionWorld, createInteractionHit, type InteractionHit, type TriggerWorld } from '../engine/interaction'
import type { Vec3 } from '../engine/math'
import { FirstPersonInput } from './input'
import type { ProgressStore } from '../engine/save'
import type { InputTape } from '../engine/replay'

export type CameraTarget = {
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number; order?: string }
}

export type ControllerOptions = {
  fixedDt: number
  eyeHeight: number
  sim: PlayerSimConfig
  body: CapsuleBody
  interactionDistance: number
}

export const DEFAULT_CONTROLLER_OPTIONS: ControllerOptions = {
  fixedDt: DEFAULT_FIXED_DT,
  eyeHeight: 1.62,
  sim: DEFAULT_SIM_CONFIG,
  body: DEFAULT_BODY,
  interactionDistance: 3.2,
}

export type ControllerFrame = {
  steps: number
  alpha: number
  interaction: InteractionHit
  move: MoveResult
}

/**
 * Framework-neutral first-person runtime. Rendering lanes own meshes/cameras; this owns
 * deterministic movement, interaction choice, and save-compatible player truth.
 */
export class FirstPersonController {
  readonly input: FirstPersonInput
  readonly state: PlayerSimState
  readonly clock: StepClockState
  readonly options: ControllerOptions
  readonly inputFrame: MoveInput = { x: 0, z: 0, jump: false, sprint: false, lookX: 0, lookY: 0 }
  readonly eye: Vec3 = { x: 0, y: 0, z: 0 }
  private readonly renderPos: Vec3 = { x: 0, y: 0, z: 0 }
  private readonly groundHit = { y: 0, id: 0, dist: 0 }
  readonly forward: Vec3 = { x: 0, y: 0, z: -1 }
  readonly interactionHit = createInteractionHit()
  readonly lastMove: MoveResult = { grounded: false, groundId: 0, hitX: false, hitY: false, hitZ: false, stepped: false }
  private readonly moveResult: MoveResult = { grounded: false, groundId: 0, hitX: false, hitY: false, hitZ: false, stepped: false }
  private lastInteractionId = ''
  private stepsThisFrame = 0
  private inputTape: InputTape | null = null
  private triggers: TriggerWorld | null = null
  private readonly stepResult: StepResult = { steps: 0, alpha: 0, dropped: false }
  private readonly frameResult: ControllerFrame
  private readonly fixedStep = (dt: number, _step: number, simTime: number) => {
    this.input.sample(this.inputFrame)
    this.inputTape?.record(this.inputFrame)
    const move = simulatePlayer(this.state, this.inputFrame, this.collision, dt, simTime, this.options.sim, this.options.body, this.moveResult)
    copyMove(move, this.lastMove)
    this.triggers?.update(this.state.pos)
    this.input.endStep()
    this.stepsThisFrame++
  }

  constructor(
    readonly collision: CollisionWorld,
    readonly interactions: InteractionWorld,
    input?: FirstPersonInput,
    options: Partial<ControllerOptions> = {},
  ) {
    this.input = input ?? new FirstPersonInput()
    this.options = { ...DEFAULT_CONTROLLER_OPTIONS, ...options }
    this.clock = createStepClock(this.options.fixedDt)
    this.state = createPlayerState()
    this.frameResult = { steps: 0, alpha: 0, interaction: this.interactionHit, move: this.lastMove }
  }

  spawn(x: number, y: number, z: number, yaw = 0, pitch = 0) {
    this.state.pos.x = x; this.state.pos.y = y; this.state.pos.z = z
    this.state.prevPos.x = x; this.state.prevPos.y = y; this.state.prevPos.z = z
    this.state.vel.x = 0; this.state.vel.y = 0; this.state.vel.z = 0
    this.state.yaw = yaw; this.state.pitch = pitch
    this.state.grounded = false
    this.state.groundId = 0
    this.state.lastGroundedAt = -100
    this.state.jumpPressedAt = -100
    this.state.jumpConsumedAt = -100
    this.state.frozen = false
  }

  /** Optional deterministic QA tape. Pass null to stop recording without allocating a new controller. */
  attachInputTape(tape: InputTape | null) { this.inputTape = tape }

  /** Optional fixed-step story triggers. Attach once during world setup; callbacks run inside simulation steps. */
  attachTriggers(triggers: TriggerWorld | null) { this.triggers = triggers }

  /** Snap foot position to the nearest walkable surface below the spawn/current point. */
  snapToGround(maxDist = 5) {
    const hit = this.groundHit
    if (!this.collision.raycastDown(this.state.pos.x, this.state.pos.y + 0.5, this.state.pos.z, maxDist, hit)) return false
    this.state.pos.y = hit.y
    this.state.prevPos.y = hit.y
    this.state.vel.y = 0
    this.state.grounded = true
    this.state.groundId = hit.id
    return true
  }

  /** Fixed-step update called from rAF/useFrame. `frameDt` is seconds. */
  update(frameDt: number): ControllerFrame {
    this.stepsThisFrame = 0
    advanceFixedInto(this.clock, frameDt, this.fixedStep, this.stepResult)
    const alpha = this.stepResult.alpha
    this.updateDerived(alpha)
    this.frameResult.steps = this.stepsThisFrame
    this.frameResult.alpha = alpha
    return this.frameResult
  }

  /** Camera/eye/forward update. Safe to call after manual simulation too. */
  updateDerived(alpha = this.clock.alpha) {
    interpolatedPosition(this.state, alpha, this.eye)
    this.eye.y += this.options.eyeHeight
    const cp = Math.cos(this.state.pitch), sp = Math.sin(this.state.pitch)
    const sy = Math.sin(this.state.yaw), cy = Math.cos(this.state.yaw)
    this.forward.x = -sy * cp
    this.forward.y = sp
    this.forward.z = -cy * cp
    this.interactions.query(this.eye, this.forward, this.options.interactionDistance, this.interactionHit, 0, this.collision)
    this.lastInteractionId = this.interactionHit.id
  }

  /** Write interpolated pose into a Three camera or any Euler-like object. No allocation. */
  applyCamera(camera: CameraTarget, alpha = this.clock.alpha) {
    interpolatedPosition(this.state, alpha, this.renderPos)
    camera.position.x = this.renderPos.x
    camera.position.y = this.renderPos.y + this.options.eyeHeight
    camera.position.z = this.renderPos.z
    camera.rotation.order = 'YXZ'
    camera.rotation.y = this.state.yaw
    camera.rotation.x = this.state.pitch
    camera.rotation.z = 0
  }

  useFocused() {
    if (!this.input.consumeUse()) return false
    return this.interactions.use(this.interactionHit)
  }

  syncProgress(progress: ProgressStore) {
    const p = progress.state
    p.step = this.clock.step
    p.simTime = this.clock.simTime
    p.player.x = this.state.pos.x; p.player.y = this.state.pos.y; p.player.z = this.state.pos.z
    p.player.yaw = this.state.yaw; p.player.pitch = this.state.pitch
  }

  restoreProgress(progress: ProgressStore) {
    const p = progress.state.player
    this.spawn(p.x, p.y, p.z, p.yaw, p.pitch)
    this.clock.step = progress.state.step
    this.clock.simTime = progress.state.simTime
    this.clock.accumulator = 0
    this.clock.alpha = 0
  }

  get focusedInteractionId() { return this.lastInteractionId }
}

function copyMove(a: MoveResult, b: MoveResult) {
  b.grounded = a.grounded; b.groundId = a.groundId; b.hitX = a.hitX; b.hitY = a.hitY; b.hitZ = a.hitZ; b.stepped = a.stepped
}
