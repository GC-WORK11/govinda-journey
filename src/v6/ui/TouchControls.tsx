import { useEffect, useRef } from 'react'
import { addTouchLook, endTouchMove, input, queueInteract, queueJump, setJoystick } from '../engine/input'
import { useGame } from '../state'

export function TouchControls() {
  const phase = useGame((state) => state.phase)
  const blocked = useGame((state) => !!state.dialogue || !!state.mechanic || state.journalOpen)
  const canUse = useGame((state) => state.prompt?.kind === 'interaction' || state.prompt?.kind === 'character')
  const stick = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const activeStick = useRef<number | null>(null)
  const activeLook = useRef<number | null>(null)
  const lookLast = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const markTouch = () => { input.usingTouch = true }
    window.addEventListener('touchstart', markTouch, { passive: true })
    return () => window.removeEventListener('touchstart', markTouch)
  }, [])

  if (phase !== 'playing' || blocked) return null

  const updateStick = (clientX: number, clientY: number) => {
    const el = stick.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const max = rect.width * 0.36
    let dx = clientX - cx
    let dy = clientY - cy
    const len = Math.hypot(dx, dy)
    if (len > max) {
      dx = dx / len * max
      dy = dy / len * max
    }
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`
    // Screen-up is forward, so invert y into game-forward.
    setJoystick(dx / max, -dy / max)
  }

  return (
    <div className="v6-touch" aria-hidden={false}>
      <div
        className="v6-lookpad"
        onPointerDown={(event) => {
          if (event.clientX < window.innerWidth * 0.42 || activeLook.current !== null) return
          activeLook.current = event.pointerId
          lookLast.current = { x: event.clientX, y: event.clientY }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (activeLook.current !== event.pointerId) return
          const dx = event.clientX - lookLast.current.x
          const dy = event.clientY - lookLast.current.y
          lookLast.current = { x: event.clientX, y: event.clientY }
          addTouchLook(dx * 2.2, dy * 2.2)
        }}
        onPointerUp={(event) => {
          if (activeLook.current === event.pointerId) activeLook.current = null
        }}
        onPointerCancel={(event) => {
          if (activeLook.current === event.pointerId) activeLook.current = null
        }}
      />
      <div
        ref={stick}
        className="v6-stick"
        onPointerDown={(event) => {
          activeStick.current = event.pointerId
          event.currentTarget.setPointerCapture(event.pointerId)
          updateStick(event.clientX, event.clientY)
        }}
        onPointerMove={(event) => {
          if (activeStick.current === event.pointerId) updateStick(event.clientX, event.clientY)
        }}
        onPointerUp={(event) => {
          if (activeStick.current !== event.pointerId) return
          activeStick.current = null
          if (knob.current) knob.current.style.transform = 'translate(0, 0)'
          endTouchMove()
        }}
        onPointerCancel={(event) => {
          if (activeStick.current !== event.pointerId) return
          activeStick.current = null
          if (knob.current) knob.current.style.transform = 'translate(0, 0)'
          endTouchMove()
        }}
      >
        <div ref={knob} className="v6-stick-knob" />
      </div>
      <div className="v6-touch-buttons">
        <button disabled={!canUse} onPointerDown={(event) => { event.preventDefault(); queueInteract() }}>Use</button>
        <button onPointerDown={(event) => { event.preventDefault(); queueJump() }}>Jump</button>
      </div>
    </div>
  )
}
