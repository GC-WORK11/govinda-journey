export type InputState = {
  keys: Set<string>
  lookDX: number
  lookDY: number
  joyX: number
  joyY: number
  jumpQueued: boolean
  interactQueued: boolean
  sprint: boolean
  usingTouch: boolean
  suppressUntil: number
}

export const input: InputState = {
  keys: new Set(),
  lookDX: 0,
  lookDY: 0,
  joyX: 0,
  joyY: 0,
  jumpQueued: false,
  interactQueued: false,
  sprint: false,
  usingTouch: false,
  suppressUntil: 0,
}

export type LookDelta = { dx: number; dy: number }

/** Allocation-free form for fixed-step runtime code. */
export function consumeLookInto(out: LookDelta) {
  out.dx = input.lookDX
  out.dy = input.lookDY
  input.lookDX = 0
  input.lookDY = 0
  return out
}

/** Compatibility API for parent/UI lanes. Prefer consumeLookInto in hot paths. */
export function consumeLook() {
  const dx = input.lookDX
  const dy = input.lookDY
  input.lookDX = 0
  input.lookDY = 0
  return { dx, dy }
}

export function queueInteract() {
  if (performance.now() < input.suppressUntil) return
  // TouchControls calls this on pointerdown. Opening dialogue immediately lets the
  // browser's synthesized tap/click pass through to the dialogue button beneath the
  // Use control, instantly advancing or closing the dialogue. Arm the interaction
  // after the real finger lift (with a fallback for cancelled/lost pointer events).
  if (typeof window === 'undefined') {
    input.interactQueued = true
    return
  }
  let armed = false
  const arm = () => {
    if (armed) return
    armed = true
    window.setTimeout(() => {
      if (performance.now() >= input.suppressUntil) input.interactQueued = true
    }, 25)
  }
  window.addEventListener('pointerup', arm, { once: true })
  window.addEventListener('pointercancel', arm, { once: true })
  window.setTimeout(arm, 320)
}

export function suppressInteraction(ms = 90) {
  input.suppressUntil = performance.now() + ms
  input.interactQueued = false
}

export function queueJump() {
  input.jumpQueued = true
}

export function setJoystick(x: number, y: number) {
  input.usingTouch = true
  input.joyX = x
  input.joyY = y
}

export function addTouchLook(dx: number, dy: number) {
  input.usingTouch = true
  input.lookDX += dx
  input.lookDY += dy
}

export function endTouchMove() {
  input.joyX = 0
  input.joyY = 0
}

export function relockPointerForDesktop() {
  if (input.usingTouch || typeof document === 'undefined') return
  const canvas = document.querySelector<HTMLCanvasElement>('.v6-canvas canvas')
  if (!canvas || document.pointerLockElement === canvas) return
  try {
    const request = canvas.requestPointerLock?.()
    request?.catch?.(() => {})
  } catch {
    // Pointer lock can require a fresh click in some browsers; gameplay still works.
  }
}
