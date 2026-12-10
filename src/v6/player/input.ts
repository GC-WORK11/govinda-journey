import type { MoveInput } from '../engine/simulation'

export type InputOptions = {
  sensitivity: number
  touchSensitivity: number
  invertY: boolean
  pointerLock: boolean
  preventGameKeyScroll: boolean
}

export const DEFAULT_INPUT_OPTIONS: InputOptions = {
  sensitivity: 0.0022,
  touchSensitivity: 0.004,
  invertY: false,
  pointerLock: true,
  preventGameKeyScroll: true,
}

const MIN_KEY_HOLD_MS = 160

const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'Enter'])
type TouchTrack = { id: number; kind: 'move' | 'look'; startX: number; startY: number; x: number; y: number }

/**
 * DOM input adapter. React/UI never owns raw input; it can call virtualMove/pressUse/pressJump.
 * Touch is built in: left half is a dynamic joystick, right half is camera drag.
 */
export class FirstPersonInput {
  readonly keys = new Set<string>()
  readonly state: MoveInput = { x: 0, z: 0, jump: false, sprint: false, lookX: 0, lookY: 0 }
  lookX = 0
  lookY = 0
  useQueued = false
  jumpHeld = false
  usingTouch = false
  readonly touchMoveVisual = { active: false, startX: 0, startY: 0, x: 0, y: 0, dx: 0, dy: 0, nx: 0, ny: 0 }
  pointerLocked = false
  enabled = true
  private canvas: HTMLCanvasElement | null = null
  private opts: InputOptions = { ...DEFAULT_INPUT_OPTIONS }
  private disposers: Array<() => void> = []
  private touches = new Map<number, TouchTrack>()
  private keyLatches = new Map<string, number>()
  private keyDownTimes = new Map<string, number>()
  private moveTouch: TouchTrack | null = null
  private virtualX = 0
  private virtualZ = 0
  private externalSprint = false
  private jumpPulse = false

  private keyDown(code: string) {
    return this.keys.has(code) || (this.keyLatches.get(code) ?? 0) > performance.now()
  }

  private updateTouchVisual(t: TouchTrack | null) {
    const v = this.touchMoveVisual
    if (!t) { v.active = false; v.dx = 0; v.dy = 0; v.nx = 0; v.ny = 0; return }
    v.active = true
    v.startX = t.startX; v.startY = t.startY; v.x = t.x; v.y = t.y
    v.dx = t.x - t.startX; v.dy = t.y - t.startY
    v.nx = clamp1(v.dx / 54); v.ny = clamp1(-v.dy / 54)
  }

  attach(canvas: HTMLCanvasElement, opts: Partial<InputOptions> = {}) {
    this.detach()
    this.canvas = canvas
    this.opts = { ...DEFAULT_INPUT_OPTIONS, ...opts }
    const onKeyDown = (e: KeyboardEvent) => {
      if (!this.enabled || isEditable(e.target)) return
      if (this.opts.preventGameKeyScroll && GAME_KEYS.has(e.code)) e.preventDefault()
      if (!e.repeat) this.keyDownTimes.set(e.code, performance.now())
      this.keys.add(e.code)
      this.usingTouch = false
      if (!e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) this.useQueued = true
      if (!e.repeat && e.code === 'Space') this.jumpPulse = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code)
      // Low-FPS devices can otherwise miss a real quick tap entirely when keydown+keyup
      // both land inside one rAF gap. Extend only genuinely short taps; releasing a key
      // that was already held long enough stays immediate and does not feel sticky.
      const downAt = this.keyDownTimes.get(e.code)
      const now = performance.now()
      if (downAt !== undefined && now - downAt < MIN_KEY_HOLD_MS) this.keyLatches.set(e.code, downAt + MIN_KEY_HOLD_MS)
      this.keyDownTimes.delete(e.code)
    }
    const onBlur = () => { this.keys.clear(); this.keyLatches.clear(); this.keyDownTimes.clear(); this.jumpHeld = false; this.touches.clear(); this.moveTouch = null; this.updateTouchVisual(null) }
    const onMouseMove = (e: MouseEvent) => {
      if (!this.enabled) return
      if (this.pointerLocked) {
        this.lookX -= e.movementX * this.opts.sensitivity
        this.lookY -= e.movementY * this.opts.sensitivity * (this.opts.invertY ? -1 : 1)
      }
    }
    const onPointerLock = () => { this.pointerLocked = document.pointerLockElement === canvas }
    const onClick = () => {
      if (this.opts.pointerLock && document.pointerLockElement !== canvas && !this.usingTouch) {
        canvas.requestPointerLock?.()
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      if (!this.enabled || e.pointerType !== 'touch') return
      this.usingTouch = true
      if (document.pointerLockElement === canvas) document.exitPointerLock?.()
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const kind: TouchTrack['kind'] = x < rect.width * 0.48 ? 'move' : 'look'
      const track = { id: e.pointerId, kind, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY }
      this.touches.set(e.pointerId, track)
      if (kind === 'move') { this.moveTouch = track; this.updateTouchVisual(track) }
      canvas.setPointerCapture?.(e.pointerId)
      e.preventDefault()
    }
    const onPointerMove = (e: PointerEvent) => {
      const t = this.touches.get(e.pointerId)
      if (!t) return
      if (t.kind === 'look') {
        this.lookX -= (e.clientX - t.x) * this.opts.touchSensitivity
        this.lookY -= (e.clientY - t.y) * this.opts.touchSensitivity * (this.opts.invertY ? -1 : 1)
      }
      t.x = e.clientX; t.y = e.clientY
      if (t.kind === 'move') this.updateTouchVisual(t)
      e.preventDefault()
    }
    const endTouch = (e: PointerEvent) => {
      const t = this.touches.get(e.pointerId)
      this.touches.delete(e.pointerId)
      if (t?.kind === 'move') { this.moveTouch = null; this.updateTouchVisual(null) }
    }

    window.addEventListener('keydown', onKeyDown, { passive: false })
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('mousemove', onMouseMove)
    document.addEventListener('pointerlockchange', onPointerLock)
    canvas.addEventListener('click', onClick)
    canvas.addEventListener('pointerdown', onPointerDown, { passive: false })
    canvas.addEventListener('pointermove', onPointerMove, { passive: false })
    canvas.addEventListener('pointerup', endTouch)
    canvas.addEventListener('pointercancel', endTouch)
    this.disposers = [
      () => window.removeEventListener('keydown', onKeyDown),
      () => window.removeEventListener('keyup', onKeyUp),
      () => window.removeEventListener('blur', onBlur),
      () => window.removeEventListener('mousemove', onMouseMove),
      () => document.removeEventListener('pointerlockchange', onPointerLock),
      () => canvas.removeEventListener('click', onClick),
      () => canvas.removeEventListener('pointerdown', onPointerDown),
      () => canvas.removeEventListener('pointermove', onPointerMove),
      () => canvas.removeEventListener('pointerup', endTouch),
      () => canvas.removeEventListener('pointercancel', endTouch),
    ]
    return () => this.detach()
  }

  detach() {
    for (const dispose of this.disposers) dispose()
    this.disposers.length = 0
    this.canvas = null
    this.keys.clear()
    this.keyLatches.clear()
    this.keyDownTimes.clear()
    this.touches.clear()
    this.updateTouchVisual(null)
    this.pointerLocked = false
  }

  /** External mobile joystick/button contract for UI lanes. x right, z forward, normalized -1..1. */
  virtualMove(x: number, z: number) { this.virtualX = clamp1(x); this.virtualZ = clamp1(z) }
  virtualSprint(on: boolean) { this.externalSprint = on }
  pressJump() { this.jumpPulse = true }
  holdJump(on: boolean) { this.jumpHeld = on }
  releaseJump() { this.jumpHeld = false }
  pressUse() { this.useQueued = true }

  /** Compose the fixed-step input. Caller passes the returned object once, then calls endStep. */
  sample(out: MoveInput = this.state): MoveInput {
    let x = this.virtualX
    let z = this.virtualZ
    if (this.keyDown('KeyA') || this.keyDown('ArrowLeft')) x -= 1
    if (this.keyDown('KeyD') || this.keyDown('ArrowRight')) x += 1
    if (this.keyDown('KeyW') || this.keyDown('ArrowUp')) z += 1
    if (this.keyDown('KeyS') || this.keyDown('ArrowDown')) z -= 1

    const t = this.moveTouch
    if (t) {
      const dx = t.x - t.startX, dy = t.y - t.startY
      const radius = 54
      x += clamp1(dx / radius)
      z += clamp1(-dy / radius)
    }

    const mag = Math.hypot(x, z)
    if (mag > 1) { x /= mag; z /= mag }
    out.x = x
    out.z = z
    out.sprint = this.externalSprint || this.keyDown('ShiftLeft') || this.keyDown('ShiftRight')
    out.jump = this.jumpHeld || this.jumpPulse
    this.jumpPulse = false
    out.lookX = this.lookX
    out.lookY = this.lookY
    return out
  }

  endStep() {
    this.lookX = 0
    this.lookY = 0
    this.state.jump = false
  }

  consumeUse() {
    const queued = this.useQueued
    this.useQueued = false
    return queued
  }
}

function clamp1(v: number) { return Math.max(-1, Math.min(1, v)) }
function isEditable(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}
