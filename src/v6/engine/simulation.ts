import type { Vec3 } from './math'
import { clamp } from './math'
import type { CollisionWorld, CapsuleBody, MoveResult } from './collision'
import { DEFAULT_BODY } from './collision'

export type PlayerSimConfig = {
  walkSpeed: number
  sprintSpeed: number
  acceleration: number
  airAcceleration: number
  friction: number
  gravity: number
  jumpVelocity: number
  coyoteTime: number
  jumpBufferTime: number
  terminalVelocity: number
}

export const DEFAULT_SIM_CONFIG: PlayerSimConfig = {
  walkSpeed: 5.2,
  sprintSpeed: 7.4,
  acceleration: 42,
  airAcceleration: 10,
  friction: 13,
  gravity: 24,
  jumpVelocity: 8.2,
  coyoteTime: 0.12,
  jumpBufferTime: 0.14,
  terminalVelocity: 32,
}

export type PlayerSimState = {
  pos: Vec3
  prevPos: Vec3
  vel: Vec3
  yaw: number
  pitch: number
  grounded: boolean
  groundId: number
  lastGroundedAt: number
  jumpPressedAt: number
  jumpConsumedAt: number
  frozen: boolean
}

export type MoveInput = {
  /** right/forward normalized input, expected range -1..1 */
  x: number
  z: number
  jump: boolean
  sprint: boolean
  lookX: number
  lookY: number
}

export const emptyInput = (): MoveInput => ({ x: 0, z: 0, jump: false, sprint: false, lookX: 0, lookY: 0 })

export function createPlayerState(x = 0, y = 0, z = 0, yaw = 0): PlayerSimState {
  return {
    pos: { x, y, z }, prevPos: { x, y, z }, vel: { x: 0, y: 0, z: 0 },
    yaw, pitch: 0, grounded: false, groundId: 0, lastGroundedAt: -100,
    jumpPressedAt: -100, jumpConsumedAt: -100, frozen: false,
  }
}

const moveResult: MoveResult = { grounded: false, groundId: 0, hitX: false, hitY: false, hitZ: false, stepped: false }

/**
 * One deterministic player step. Fixed dt and integer math order are part of save/replay determinism.
 * No object allocation occurs in this function.
 */
export function simulatePlayer(
  state: PlayerSimState,
  input: MoveInput,
  world: CollisionWorld,
  dt: number,
  simTime: number,
  cfg: PlayerSimConfig = DEFAULT_SIM_CONFIG,
  body: CapsuleBody = DEFAULT_BODY,
  outMove: MoveResult = moveResult,
) {
  state.prevPos.x = state.pos.x; state.prevPos.y = state.pos.y; state.prevPos.z = state.pos.z
  state.yaw += input.lookX
  state.pitch = clamp(state.pitch + input.lookY, -1.53, 1.53)

  if (input.jump) state.jumpPressedAt = simTime

  if (state.grounded) state.lastGroundedAt = simTime
  const targetSpeed = input.sprint ? cfg.sprintSpeed : cfg.walkSpeed
  let ix = clamp(input.x, -1, 1)
  let iz = clamp(input.z, -1, 1)
  const im = Math.hypot(ix, iz)
  if (im > 1) { ix /= im; iz /= im }

  if (state.frozen) { ix = 0; iz = 0 }
  const sy = Math.sin(state.yaw), cy = Math.cos(state.yaw)
  const wishX = (ix * cy - iz * sy) * targetSpeed
  const wishZ = (-ix * sy - iz * cy) * targetSpeed
  const accel = state.grounded ? cfg.acceleration : cfg.airAcceleration
  const blend = Math.min(1, accel * dt)
  state.vel.x += (wishX - state.vel.x) * blend
  state.vel.z += (wishZ - state.vel.z) * blend

  if (state.grounded && im < 0.02) {
    const f = Math.max(0, 1 - cfg.friction * dt)
    state.vel.x *= f
    state.vel.z *= f
  }

  const canJump = (simTime - state.lastGroundedAt) <= cfg.coyoteTime &&
    (simTime - state.jumpPressedAt) <= cfg.jumpBufferTime && state.jumpConsumedAt < state.jumpPressedAt
  if (!state.frozen && canJump) {
    state.vel.y = cfg.jumpVelocity
    state.grounded = false
    state.groundId = 0
    state.jumpConsumedAt = state.jumpPressedAt
  }

  state.vel.y = Math.max(-cfg.terminalVelocity, state.vel.y - cfg.gravity * dt)
  world.moveCapsule(state.pos, state.vel, dt, body, outMove)
  state.grounded = outMove.grounded
  state.groundId = outMove.groundId
  return outMove
}

/** Interpolate foot position for render without allocation. */
export function interpolatedPosition(state: PlayerSimState, alpha: number, out: Vec3) {
  out.x = state.prevPos.x + (state.pos.x - state.prevPos.x) * alpha
  out.y = state.prevPos.y + (state.pos.y - state.prevPos.y) * alpha
  out.z = state.prevPos.z + (state.pos.z - state.prevPos.z) * alpha
  return out
}
