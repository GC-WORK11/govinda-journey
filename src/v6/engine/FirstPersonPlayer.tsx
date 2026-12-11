import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS, ChapterId, InteractionDef, CharacterDef, chapterZ } from '../story/chapters'
import { input, consumeLookInto, relockPointerForDesktop } from './input'
import { nearestChapterIndex, resolveMoveInto, gateZ } from './collision'
import { useGame, type Prompt } from '../state'
import { playerRuntime } from './playerRuntime'
import { recordIntegratedFrame, resetIntegratedPerf, summarizeIntegratedPerf } from '../perf/integrated'
import { installPointerCaptureGuard } from './pointerCaptureGuard'
import { chime, footstep } from './audio'

const EYE = 1.62
const RADIUS = 0.34
const WALK = 4.1
const RUN = 6.4
const ACCEL = 13
const GRAVITY = 18
const JUMP = 5.2
const LOOK_SPEED = 0.00225
const PITCH_LIMIT = 1.22
const FIXED_DT = 1 / 120
const MAX_FRAME_DT = 0.1
const MAX_CATCHUP_STEPS = 12
const MIN_KEY_HOLD_MS = 160

const forwardVec = new THREE.Vector3()
const targetVec = new THREE.Vector3()
const candidateVec = new THREE.Vector3()
const lookVec = new THREE.Vector3()
const moveOut = { x: 0, z: 0 }
const lookScratch = { dx: 0, dy: 0 }
const keyDownTimes = new Map<string, number>()
const keyLatches = new Map<string, number>()

function keyHeld(key: string) {
  return input.keys.has(key) || (keyLatches.get(key) ?? 0) > performance.now()
}
const scanEuler = new THREE.Euler(0, 0, 0, 'YXZ')

type ChapterDef = (typeof CHAPTERS)[number]
type ScanCandidate = {
  type: 'none' | 'interaction' | 'character' | 'gate'
  chapter: ChapterDef
  interaction: InteractionDef | null
  character: CharacterDef | null
  distance: number
}

const scanCandidate: ScanCandidate = { type: 'none', chapter: CHAPTERS[0], interaction: null, character: null, distance: Infinity }
const interactionPromptCache = new Map<string, Prompt>()
const characterPromptCache = new WeakMap<CharacterDef, Prompt>()
const gatePromptCache = new Map<ChapterDef['id'], Prompt>()

function promptForInteraction(interaction: InteractionDef, chapter: ChapterDef, flags: Record<string, true>, chapterDone: boolean) {
  const trackingFlag = interaction.flag ?? `seen-${interaction.id}`
  const done = interaction.mechanic ? chapterDone : !!flags[trackingFlag]
  const cacheKey = done ? `${interaction.id}:done` : interaction.id
  let prompt = interactionPromptCache.get(cacheKey)
  if (!prompt) {
    const doneLabel = interaction.mechanic
      ? 'Run it again'
      : interaction.kind === 'lamp'
        ? 'Lamp awake'
        : interaction.kind === 'sensor'
          ? 'Sensor awake'
          : interaction.kind === 'artifact'
            ? 'Signal recovered'
            : 'Read again'
    prompt = { id: interaction.id, label: done ? doneLabel : interaction.prompt, chapter: chapter.id, kind: 'interaction' }
    interactionPromptCache.set(cacheKey, prompt)
  }
  return prompt
}

function promptForCharacter(character: CharacterDef, chapter: ChapterDef) {
  let prompt = characterPromptCache.get(character)
  if (!prompt) {
    prompt = { id: character.id, label: `Talk to ${character.name}`, chapter: chapter.id, kind: 'character' }
    characterPromptCache.set(character, prompt)
  }
  return prompt
}

function promptForGate(chapter: ChapterDef) {
  let prompt = gatePromptCache.get(chapter.id)
  if (!prompt) {
    prompt = { id: `gate-${chapter.id}`, label: 'The path is not open yet', chapter: chapter.id, kind: 'gate' }
    gatePromptCache.set(chapter.id, prompt)
  }
  return prompt
}

export function FirstPersonPlayer() {
  const { camera, gl } = useThree()
  const pos = useRef(playerRuntime.position)
  const prevPos = useRef(new THREE.Vector3().copy(playerRuntime.position))
  const renderPos = useRef(new THREE.Vector3().copy(playerRuntime.position))
  const vel = useRef(new THREE.Vector3())
  const yaw = playerRuntime
  const pitch = playerRuntime
  const vy = useRef(0)
  const grounded = useRef(true)
  const bob = useRef(0)
  const roll = useRef(0)
  const wasGrounded = useRef(true)
  const lastStepPhase = useRef(0)
  const jumpBuffer = useRef(0)
  const accumulator = useRef(0)
  const fixedSteps = useRef(0)
  const lastTeleportVersion = useRef(playerRuntime.teleportVersion)
  const lastNearest = useRef(-1)
  const reducedMotion = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  useEffect(() => {
    camera.rotation.order = 'YXZ'
    camera.position.copy(pos.current)
    camera.rotation.set(0, 0, 0)
  }, [camera])

  useEffect(() => {
    const api = {
      summary: summarizeIntegratedPerf,
      reset: resetIntegratedPerf,
      renderer: () => ({
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        pixelRatio: gl.getPixelRatio(),
      }),
      state: () => ({
        x: pos.current.x,
        y: pos.current.y,
        z: pos.current.z,
        yaw: playerRuntime.yaw,
        pitch: playerRuntime.pitch,
        grounded: grounded.current,
        pointerLocked: document.pointerLockElement === gl.domElement,
        usingTouch: input.usingTouch,
        fixedDt: FIXED_DT,
        fixedSteps: fixedSteps.current,
        alpha: Math.min(1, accumulator.current / FIXED_DT),
        accumulator: accumulator.current,
      }),
    }
    ;(window as unknown as { __v6EnginePerf?: typeof api }).__v6EnginePerf = api
  }, [gl, camera])

  useEffect(() => {
    installPointerCaptureGuard()
    const dom = gl.domElement
    const keydown = (event: KeyboardEvent) => {
      if (event.repeat) return
      const key = event.key.toLowerCase()
      input.usingTouch = false
      const state = useGame.getState()
      const overlayOpen = !!state.dialogue || !!state.mechanic
      const inputBlocked = overlayOpen || state.journalOpen || state.phase !== 'playing'
      if (!inputBlocked) {
        keyDownTimes.set(key, performance.now())
        input.keys.add(key)
      }
      if (!inputBlocked && key === 'e' && performance.now() >= input.suppressUntil) input.interactQueued = true
      if (key === ' ') {
        if (!inputBlocked) input.jumpQueued = true
        event.preventDefault()
      }
      if (!inputBlocked && key === 'shift') input.sprint = true
      if (!overlayOpen && state.phase === 'playing' && key === 'j') {
        state.toggleJournal()
        if (state.journalOpen) relockPointerForDesktop()
      }
      if (!overlayOpen && key === 'p') {
        if (state.phase === 'playing') state.pause()
        else if (state.phase === 'paused') {
          state.resume()
          relockPointerForDesktop()
        }
      }
      if (key === 'escape') {
        if (state.dialogue) {
          state.closeDialogue()
          relockPointerForDesktop()
        } else if (state.mechanic) {
          state.closeMechanic()
          relockPointerForDesktop()
        } else if (state.journalOpen) {
          state.toggleJournal(false)
          relockPointerForDesktop()
        }
      }
    }
    const keyup = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      input.keys.delete(key)
      const downAt = keyDownTimes.get(key)
      const now = performance.now()
      // A real quick tap can otherwise be missed when keydown+keyup land inside one
      // low-FPS rAF gap. Extend only short taps; normal releases stay immediate.
      if (downAt !== undefined && now - downAt < MIN_KEY_HOLD_MS) keyLatches.set(key, downAt + MIN_KEY_HOLD_MS)
      keyDownTimes.delete(key)
      if (key === 'shift') input.sprint = false
    }
    const mousemove = (event: MouseEvent) => {
      if (document.pointerLockElement !== dom) return
      input.lookDX += event.movementX
      input.lookDY += event.movementY
    }
    const click = () => {
      if (!input.usingTouch && document.pointerLockElement !== dom) {
        const request = dom.requestPointerLock?.()
        request?.catch?.(() => {})
      }
    }
    const pointerdown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') input.usingTouch = false
    }
    const touchstart = () => {
      input.usingTouch = true
      if (document.pointerLockElement === dom) document.exitPointerLock?.()
    }
    const blur = () => {
      input.keys.clear()
      keyLatches.clear()
      keyDownTimes.clear()
      input.sprint = false
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', blur)
    window.addEventListener('touchstart', touchstart, { passive: true })
    document.addEventListener('mousemove', mousemove)
    dom.addEventListener('pointerdown', pointerdown)
    dom.addEventListener('click', click)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', blur)
      window.removeEventListener('touchstart', touchstart)
      document.removeEventListener('mousemove', mousemove)
      dom.removeEventListener('pointerdown', pointerdown)
      dom.removeEventListener('click', click)
    }
  }, [gl])

  const interactionIndex = useMemo(() => {
    const list: { chapter: (typeof CHAPTERS)[number]; items: (InteractionDef | CharacterDef)[] }[] = []
    for (const chapter of CHAPTERS) {
      list.push({ chapter, items: [...chapter.interactions, ...chapter.characters] })
    }
    return list
  }, [])

  useFrame((_, rawDelta) => {
    const frameStart = performance.now()
    const frameDt = Math.min(rawDelta, MAX_FRAME_DT)
    const state = useGame.getState()
    const uiBlocking = state.phase !== 'playing' || !!state.dialogue || !!state.mechanic || state.journalOpen
    if (uiBlocking && document.pointerLockElement === gl.domElement) document.exitPointerLock?.()

    consumeLookInto(lookScratch)
    if (!uiBlocking) {
      yaw.yaw -= lookScratch.dx * LOOK_SPEED
      pitch.pitch = THREE.MathUtils.clamp(pitch.pitch - lookScratch.dy * LOOK_SPEED, -PITCH_LIMIT, PITCH_LIMIT)
    }

    if (lastTeleportVersion.current !== playerRuntime.teleportVersion) {
      lastTeleportVersion.current = playerRuntime.teleportVersion
      vel.current.set(0, 0, 0)
      vy.current = 0
      jumpBuffer.current = 0
      grounded.current = true
      accumulator.current = 0
      prevPos.current.copy(pos.current)
    }

    accumulator.current += frameDt
    let steps = 0
    while (accumulator.current >= FIXED_DT && steps < MAX_CATCHUP_STEPS) {
      prevPos.current.copy(pos.current)
      stepPlayerFixed(FIXED_DT, state, uiBlocking, pos.current, prevPos.current, vel.current, vy, grounded, bob, lastStepPhase, jumpBuffer)
      accumulator.current -= FIXED_DT
      fixedSteps.current++
      steps++
    }
    if (steps === MAX_CATCHUP_STEPS && accumulator.current >= FIXED_DT) accumulator.current %= FIXED_DT
    const alpha = Math.min(1, accumulator.current / FIXED_DT)

    const horizontalSpeed = Math.hypot(vel.current.x, vel.current.z)
    const bobY = reducedMotion ? 0 : Math.sin(bob.current) * Math.min(0.035, horizontalSpeed * 0.006)
    renderPos.current.set(
      prevPos.current.x + (pos.current.x - prevPos.current.x) * alpha,
      prevPos.current.y + (pos.current.y - prevPos.current.y) * alpha,
      prevPos.current.z + (pos.current.z - prevPos.current.z) * alpha,
    )

    if (grounded.current && !wasGrounded.current && !reducedMotion) playerRuntime.impact(0.012)
    wasGrounded.current = grounded.current

    playerRuntime.pitch = pitch.pitch
    playerRuntime.yaw = yaw.yaw
    playerRuntime.impactTime += frameDt
    const impactEnvelope = reducedMotion ? 0 : Math.max(0, 1 - playerRuntime.impactTime / 0.34) * playerRuntime.impactStrength
    if (playerRuntime.impactTime > 0.34) playerRuntime.impactStrength = 0
    const shakeA = Math.sin(playerRuntime.impactTime * 91 + playerRuntime.impactSeed) * impactEnvelope
    const shakeB = Math.cos(playerRuntime.impactTime * 117 + playerRuntime.impactSeed * 0.7) * impactEnvelope
    const shakeRightX = Math.cos(yaw.yaw) * shakeA
    const shakeRightZ = -Math.sin(yaw.yaw) * shakeA
    camera.position.set(renderPos.current.x + shakeRightX, renderPos.current.y + bobY + shakeB * 0.55, renderPos.current.z + shakeRightZ)
    camera.rotation.set(pitch.pitch, yaw.yaw, 0)

    const perspective = camera as THREE.PerspectiveCamera
    const runBlend = THREE.MathUtils.clamp((horizontalSpeed - WALK) / (RUN - WALK), 0, 1)
    const targetFov = reducedMotion ? 68 : 68 + runBlend * 4.5
    if (Math.abs(perspective.fov - targetFov) > 0.01) {
      perspective.fov += (targetFov - perspective.fov) * Math.min(1, frameDt * 5.5)
      perspective.updateProjectionMatrix()
    }

    const lateralInput = (keyHeld('d') || keyHeld('arrowright') ? 1 : 0) - (keyHeld('a') || keyHeld('arrowleft') ? 1 : 0) + input.joyX
    const targetRoll = reducedMotion ? 0 : THREE.MathUtils.clamp(-lateralInput * (0.012 + runBlend * 0.012), -0.026, 0.026)
    roll.current += (targetRoll - roll.current) * Math.min(1, frameDt * 7)
    camera.rotation.z = roll.current + shakeA * 0.18

    const chapterIndex = nearestChapterIndex(pos.current.z)
    if (chapterIndex !== lastNearest.current) {
      lastNearest.current = chapterIndex
      state.setCurrentChapter(chapterIndex)
    }

    scanInteractions(state, pos.current, yaw.yaw, pitch.pitch, interactionIndex)
    if (input.interactQueued) {
      input.interactQueued = false
      if (!uiBlocking) triggerPrompt(state)
    }
    recordIntegratedFrame(rawDelta * 1000, performance.now() - frameStart, gl)
  })

  return null
}

type MutableRef<T> = { current: T }

function stepPlayerFixed(
  dt: number,
  state: ReturnType<typeof useGame.getState>,
  uiBlocking: boolean,
  pos: THREE.Vector3,
  _prevPos: THREE.Vector3,
  vel: THREE.Vector3,
  vy: MutableRef<number>,
  grounded: MutableRef<boolean>,
  bob: MutableRef<number>,
  lastStepPhase: MutableRef<number>,
  jumpBuffer: MutableRef<number>,
) {
  if (state.phase !== 'playing') return
  let moveX = 0
  let moveZ = 0
  if (!uiBlocking) {
    if (keyHeld('w') || keyHeld('arrowup')) moveZ += 1
    if (keyHeld('s') || keyHeld('arrowdown')) moveZ -= 1
    if (keyHeld('a') || keyHeld('arrowleft')) moveX -= 1
    if (keyHeld('d') || keyHeld('arrowright')) moveX += 1
    moveX += input.joyX
    moveZ += input.joyY
  }
  const len = Math.hypot(moveX, moveZ)
  if (len > 1) {
    moveX /= len
    moveZ /= len
  }

  const joyAmount = Math.hypot(input.joyX, input.joyY)
  const speed = input.sprint
    ? RUN
    : input.usingTouch && joyAmount > 0.05
      ? WALK + (RUN - WALK) * Math.min(1, joyAmount)
      : WALK
  const sin = Math.sin(playerRuntime.yaw)
  const cos = Math.cos(playerRuntime.yaw)
  const desiredX = (cos * moveX - sin * moveZ) * speed
  const desiredZ = (-sin * moveX - cos * moveZ) * speed
  const blend = 1 - Math.exp(-ACCEL * dt)
  vel.x += (desiredX - vel.x) * blend
  vel.z += (desiredZ - vel.z) * blend

  const nx = pos.x + vel.x * dt
  const nz = pos.z + vel.z * dt
  resolveMoveInto(pos.x, pos.z, nx, nz, RADIUS, state.chapters, moveOut)
  // Axis resolution clamps position when a wall/prop blocks movement. Clear the
  // corresponding velocity too; otherwise the controller keeps accelerating into
  // the blocker and feels springy/sticky when the player slides away.
  if (moveOut.x !== nx) vel.x = 0
  if (moveOut.z !== nz) vel.z = 0
  pos.x = moveOut.x
  pos.z = moveOut.z

  if (input.jumpQueued) {
    if (!uiBlocking) jumpBuffer.current = 0.14
    input.jumpQueued = false
  } else {
    jumpBuffer.current = Math.max(0, jumpBuffer.current - dt)
  }
  if (!uiBlocking && jumpBuffer.current > 0 && grounded.current) {
    vy.current = JUMP
    grounded.current = false
    jumpBuffer.current = 0
  }

  vy.current -= GRAVITY * dt
  pos.y += vy.current * dt
  if (pos.y <= EYE) {
    pos.y = EYE
    vy.current = 0
    grounded.current = true
  }

  const horizontalSpeed = Math.hypot(vel.x, vel.z)
  if (horizontalSpeed > 0.35 && grounded.current) {
    bob.current += dt * horizontalSpeed * 2.4
    const phase = Math.floor(bob.current / Math.PI)
    if (phase !== lastStepPhase.current) {
      lastStepPhase.current = phase
      footstep(Math.min(1, horizontalSpeed / RUN))
    }
  }
}

function scanInteractions(
  state: ReturnType<typeof useGame.getState>,
  pos: THREE.Vector3,
  yaw: number,
  pitch: number,
  interactionIndex: { chapter: (typeof CHAPTERS)[number]; items: (InteractionDef | CharacterDef)[] }[],
) {
  if (state.phase !== 'playing' || state.dialogue || state.mechanic || state.journalOpen) {
    state.setPrompt(null)
    scanCandidate.type = 'none'
    return
  }
  scanEuler.set(pitch, yaw, 0)
  forwardVec.set(0, 0, -1).applyEuler(scanEuler)
  scanCandidate.type = 'none'
  scanCandidate.interaction = null
  scanCandidate.character = null
  scanCandidate.distance = Infinity

  for (const { chapter } of interactionIndex) {
    const cz = chapterZ(chapter.index)
    if (Math.abs(pos.z - cz) > 24) continue

    for (const interaction of chapter.interactions) {
      candidateVec.set(interaction.position[0], interaction.position[1], cz + interaction.position[2])
      const distance = candidateVec.distanceTo(pos)
      const radius = interaction.radius ?? 2.8
      if (distance > radius) continue
      targetVec.copy(candidateVec).sub(pos).normalize()
      const alignment = targetVec.dot(forwardVec)
      if (alignment < 0.18 && distance > 1.05) continue
      const trackingFlag = interaction.flag ?? `seen-${interaction.id}`
      const chapterDone = !!state.chapters[chapter.id]
      const progressPenalty = interaction.mechanic
        ? (chapterDone ? 0.34 : -0.24)
        : interaction.flag
          ? (state.flags[trackingFlag] ? 0.32 : -0.2)
          : 0.18
      const score = distance - alignment * 1.2 + progressPenalty
      if (score < scanCandidate.distance) {
        scanCandidate.type = 'interaction'
        scanCandidate.chapter = chapter
        scanCandidate.interaction = interaction
        scanCandidate.character = null
        scanCandidate.distance = score
      }
    }

    for (const character of chapter.characters) {
      candidateVec.set(character.position[0], 1.15, cz + character.position[2])
      const distance = candidateVec.distanceTo(pos)
      const radius = character.radius ?? 2.9
      if (distance > radius) continue
      targetVec.copy(candidateVec).sub(pos).normalize()
      const alignment = targetVec.dot(forwardVec)
      if (alignment < 0.08 && distance > 1.15) continue
      const score = distance - alignment * 1.2 + 0.28
      if (score < scanCandidate.distance) {
        scanCandidate.type = 'character'
        scanCandidate.chapter = chapter
        scanCandidate.interaction = null
        scanCandidate.character = character
        scanCandidate.distance = score
      }
    }
  }

  if (scanCandidate.type === 'none') {
    const current = state.currentChapter
    if (current < CHAPTERS.length - 1 && !state.chapters[CHAPTERS[current].id]) {
      candidateVec.set(0, 1.2, gateZ(current))
      const distance = candidateVec.distanceTo(pos)
      if (distance < 3.2) {
        scanCandidate.type = 'gate'
        scanCandidate.chapter = CHAPTERS[current]
        scanCandidate.interaction = null
        scanCandidate.character = null
        scanCandidate.distance = distance
      }
    }
  }

  if (scanCandidate.type === 'none') {
    state.setPrompt(null)
    return
  }

  if (scanCandidate.type === 'interaction' && scanCandidate.interaction) {
    state.setPrompt(promptForInteraction(scanCandidate.interaction, scanCandidate.chapter, state.flags, !!state.chapters[scanCandidate.chapter.id]))
  } else if (scanCandidate.type === 'character' && scanCandidate.character) {
    state.setPrompt(promptForCharacter(scanCandidate.character, scanCandidate.chapter))
  } else if (scanCandidate.type === 'gate') {
    state.setPrompt(promptForGate(scanCandidate.chapter))
  }
}

let hintTimer: number | undefined
function showHint(state: ReturnType<typeof useGame.getState>, text: string, duration = 2800) {
  if (hintTimer) window.clearTimeout(hintTimer)
  state.setHint(text)
  hintTimer = window.setTimeout(() => useGame.getState().setHint(null), duration)
}

function triggerPrompt(state: ReturnType<typeof useGame.getState>) {
  const candidate = scanCandidate
  if (candidate.type === 'none') return

  if (candidate.type === 'gate') {
    showHint(state, candidate.chapter.objective, 3200)
    return
  }

  if (candidate.type === 'character') {
    const { character, chapter } = candidate
    if (!character) return
    const complete = !!state.chapters[chapter.id]
    let lines = complete ? character.afterLines : character.lines
    let afterFlag: string | undefined
    if (character.id === 'younger-echo') {
      const lamps = ['origin-lamp-0', 'origin-lamp-1', 'origin-lamp-2']
      if (!complete && lamps.every((flag) => state.flags[flag])) afterFlag = 'origin-echo-heard'
      else if (!complete) {
        lines = ['The courtyard is still dim.', 'Wake the three lamps first. Then I will know you are ready.']
      }
    }
    chime('interact')
    playerRuntime.impact(0.008)
    state.openDialogue({ speaker: character.name, role: character.role, lines, afterFlag })
    return
  }

  const { interaction, chapter } = candidate
  if (!interaction) return
  if (interaction.kind === 'mechanic' && interaction.mechanic) {
    chime('open')
    playerRuntime.impact(0.01)
    state.openMechanic(interaction.mechanic, chapter.id)
    return
  }

  const trackingFlag = interaction.flag ?? `seen-${interaction.id}`
  const already = !!state.flags[trackingFlag]
  if (!already) state.setFlag(trackingFlag)
  const completionNow = chapter.requiredFlags.length > 0 && chapter.requiredFlags.every((flag) => useGame.getState().flags[flag])
  const lines = already && interaction.kind !== 'lamp' && interaction.kind !== 'sensor'
    ? interaction.body
    : completionNow
      ? [...interaction.body, chapter.completionLine]
      : interaction.body
  chime('interact')
  playerRuntime.impact(completionNow ? 0.02 : 0.01)
  if (interaction.kind === 'lamp' || interaction.kind === 'sensor' || interaction.kind === 'artifact') {
    showHint(state, lines[0], completionNow ? 3000 : 2500)
    return
  }
  state.openDialogue({ speaker: interaction.title, role: chapter.place, lines })
}
