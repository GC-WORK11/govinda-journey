import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS, ChapterId, InteractionDef, CharacterDef, chapterZ } from '../story/chapters'
import { input, consumeLook } from './input'
import { nearestChapterIndex, resolveMove, gatePosition } from './collision'
import { useGame } from '../state'
import { playerRuntime } from './playerRuntime'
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

const forwardVec = new THREE.Vector3()
const targetVec = new THREE.Vector3()
const candidateVec = new THREE.Vector3()
const lookVec = new THREE.Vector3()
const scanEuler = new THREE.Euler(0, 0, 0, 'YXZ')

type Candidate =
  | { type: 'interaction'; chapter: (typeof CHAPTERS)[number]; interaction: InteractionDef; distance: number }
  | { type: 'character'; chapter: (typeof CHAPTERS)[number]; character: CharacterDef; distance: number }
  | { type: 'gate'; chapter: (typeof CHAPTERS)[number]; distance: number }

export function FirstPersonPlayer() {
  const { camera, gl } = useThree()
  const pos = useRef(playerRuntime.position)
  const vel = useRef(new THREE.Vector3())
  const yaw = playerRuntime
  const pitch = playerRuntime
  const vy = useRef(0)
  const grounded = useRef(true)
  const bob = useRef(0)
  const lastStepPhase = useRef(0)
  const lastNearest = useRef(-1)

  useEffect(() => {
    camera.rotation.order = 'YXZ'
    camera.position.copy(pos.current)
    camera.rotation.set(0, 0, 0)
  }, [camera])

  useEffect(() => {
    const dom = gl.domElement
    const keydown = (event: KeyboardEvent) => {
      if (event.repeat) return
      const key = event.key.toLowerCase()
      input.keys.add(key)
      if (key === 'e') input.interactQueued = true
      if (key === ' ') {
        input.jumpQueued = true
        event.preventDefault()
      }
      if (key === 'shift') input.sprint = true
      if (key === 'j') useGame.getState().toggleJournal()
      if (key === 'escape') {
        const state = useGame.getState()
        if (state.dialogue) state.closeDialogue()
        else if (state.mechanic) state.closeMechanic()
        else if (state.journalOpen) state.toggleJournal(false)
      }
    }
    const keyup = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      input.keys.delete(key)
      if (key === 'shift') input.sprint = false
    }
    const mousemove = (event: MouseEvent) => {
      if (document.pointerLockElement !== dom) return
      input.lookDX += event.movementX
      input.lookDY += event.movementY
    }
    const click = () => {
      if (!input.usingTouch && document.pointerLockElement !== dom) {
        dom.requestPointerLock?.()
      }
    }
    const blur = () => {
      input.keys.clear()
      input.sprint = false
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', blur)
    document.addEventListener('mousemove', mousemove)
    dom.addEventListener('click', click)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', blur)
      document.removeEventListener('mousemove', mousemove)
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
    const dt = Math.min(rawDelta, 0.05)
    const state = useGame.getState()
    const uiBlocking = state.phase !== 'playing' || !!state.dialogue || !!state.mechanic || state.journalOpen

    const look = consumeLook()
    if (!uiBlocking) {
      yaw.yaw -= look.dx * LOOK_SPEED
      pitch.pitch = THREE.MathUtils.clamp(pitch.pitch - look.dy * LOOK_SPEED, -PITCH_LIMIT, PITCH_LIMIT)
    }

    let moveX = 0
    let moveZ = 0
    if (!uiBlocking) {
      if (input.keys.has('w') || input.keys.has('arrowup')) moveZ += 1
      if (input.keys.has('s') || input.keys.has('arrowdown')) moveZ -= 1
      if (input.keys.has('a') || input.keys.has('arrowleft')) moveX -= 1
      if (input.keys.has('d') || input.keys.has('arrowright')) moveX += 1
      moveX += input.joyX
      moveZ += input.joyY
    }
    const len = Math.hypot(moveX, moveZ)
    if (len > 1) {
      moveX /= len
      moveZ /= len
    }

    const speed = input.sprint ? RUN : WALK
    const sin = Math.sin(yaw.yaw)
    const cos = Math.cos(yaw.yaw)
    const desiredX = (cos * moveX - sin * moveZ) * speed
    const desiredZ = (-sin * moveX - cos * moveZ) * speed
    const blend = 1 - Math.exp(-ACCEL * dt)
    vel.current.x += (desiredX - vel.current.x) * blend
    vel.current.z += (desiredZ - vel.current.z) * blend

    const nx = pos.current.x + vel.current.x * dt
    const nz = pos.current.z + vel.current.z * dt
    const [rx, rz] = resolveMove(pos.current.x, pos.current.z, nx, nz, RADIUS, state.chapters)
    pos.current.x = rx
    pos.current.z = rz

    if (!uiBlocking && input.jumpQueued && grounded.current) {
      vy.current = JUMP
      grounded.current = false
    }
    input.jumpQueued = false

    vy.current -= GRAVITY * dt
    pos.current.y += vy.current * dt
    if (pos.current.y <= EYE) {
      pos.current.y = EYE
      vy.current = 0
      grounded.current = true
    }

    const horizontalSpeed = Math.hypot(vel.current.x, vel.current.z)
    if (horizontalSpeed > 0.35 && grounded.current) {
      bob.current += dt * horizontalSpeed * 2.4
      const phase = Math.floor(bob.current / Math.PI)
      if (phase !== lastStepPhase.current) {
        lastStepPhase.current = phase
        footstep(Math.min(1, horizontalSpeed / RUN))
      }
    }
    const bobY = Math.sin(bob.current) * Math.min(0.035, horizontalSpeed * 0.006)

    playerRuntime.pitch = pitch.pitch
    playerRuntime.yaw = yaw.yaw
    camera.position.set(pos.current.x, pos.current.y + bobY, pos.current.z)
    camera.rotation.set(pitch.pitch, yaw.yaw, 0)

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
  })

  return null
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
    return
  }
  scanEuler.set(pitch, yaw, 0)
  forwardVec.set(0, 0, -1).applyEuler(scanEuler)
  let best: Candidate | null = null

  for (const { chapter } of interactionIndex) {
    const cz = chapterZ(chapter.index)
    if (Math.abs(pos.z - cz) > 24) continue

    for (const interaction of chapter.interactions) {
      candidateVec.set(interaction.position[0], interaction.position[1], cz + interaction.position[2])
      const distance = candidateVec.distanceTo(pos)
      const radius = interaction.radius ?? 2.8
      if (distance > radius) continue
      targetVec.copy(candidateVec).sub(pos).normalize()
      if (targetVec.dot(forwardVec) < 0.18 && distance > 1.05) continue
      if (!best || distance < best.distance) best = { type: 'interaction', chapter, interaction, distance }
    }

    for (const character of chapter.characters) {
      candidateVec.set(character.position[0], 1.15, cz + character.position[2])
      const distance = candidateVec.distanceTo(pos)
      const radius = character.radius ?? 2.9
      if (distance > radius) continue
      targetVec.copy(candidateVec).sub(pos).normalize()
      if (targetVec.dot(forwardVec) < 0.08 && distance > 1.15) continue
      if (!best || distance < best.distance) best = { type: 'character', chapter, character, distance }
    }
  }

  if (!best) {
    const current = state.currentChapter
    if (current < CHAPTERS.length - 1 && !state.chapters[CHAPTERS[current].id]) {
      const gate = gatePosition(current)
      candidateVec.set(gate[0], 1.2, gate[2])
      const distance = candidateVec.distanceTo(pos)
      if (distance < 3.2) best = { type: 'gate', chapter: CHAPTERS[current], distance }
    }
  }

  if (!best) {
    state.setPrompt(null)
    ;(scanInteractions as unknown as { candidate?: Candidate }).candidate = undefined
    return
  }

  ;(scanInteractions as unknown as { candidate?: Candidate }).candidate = best
  if (best.type === 'interaction') {
    state.setPrompt({ id: best.interaction.id, label: best.interaction.prompt, chapter: best.chapter.id, kind: 'interaction' })
  } else if (best.type === 'character') {
    state.setPrompt({ id: best.character.id, label: `Talk to ${best.character.name}`, chapter: best.chapter.id, kind: 'character' })
  } else {
    state.setPrompt({ id: `gate-${best.chapter.id}`, label: 'The path is not open yet', chapter: best.chapter.id, kind: 'gate' })
  }
}

function triggerPrompt(state: ReturnType<typeof useGame.getState>) {
  const candidate = (scanInteractions as unknown as { candidate?: Candidate }).candidate
  if (!candidate) return

  if (candidate.type === 'gate') {
    state.setHint(candidate.chapter.objective)
    window.setTimeout(() => useGame.getState().setHint(null), 3200)
    return
  }

  if (candidate.type === 'character') {
    const { character, chapter } = candidate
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
    state.openDialogue({ speaker: character.name, role: character.role, lines, afterFlag })
    return
  }

  const { interaction, chapter } = candidate
  if (interaction.kind === 'mechanic' && interaction.mechanic) {
    chime('open')
    state.openMechanic(interaction.mechanic, chapter.id)
    return
  }

  const already = interaction.flag ? !!state.flags[interaction.flag] : false
  if (interaction.flag && !already) state.setFlag(interaction.flag)
  const completionNow = chapter.requiredFlags.length > 0 && chapter.requiredFlags.every((flag) => useGame.getState().flags[flag])
  const lines = already && interaction.kind !== 'lamp' && interaction.kind !== 'sensor'
    ? interaction.body
    : completionNow
      ? [...interaction.body, chapter.completionLine]
      : interaction.body
  chime('interact')
  state.openDialogue({ speaker: interaction.title, role: chapter.place, lines })
}
