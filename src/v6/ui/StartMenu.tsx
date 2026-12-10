import { useEffect, useMemo, useState } from 'react'
import { hasSavedJourney, useGame } from '../state'
import { initAudio } from '../engine/audio'

export function StartMenu() {
  const phase = useGame((state) => state.phase)
  const quality = useGame((state) => state.quality)
  const [ready, setReady] = useState(false)
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 240)
    return () => window.clearTimeout(timer)
  }, [])

  if (phase !== 'menu') return null
  const hasSave = hasSavedJourney()

  const start = (reset = false) => {
    initAudio()
    if (reset) useGame.getState().reset()
    else useGame.getState().start()
    if (!coarsePointer) {
      const canvas = document.querySelector<HTMLCanvasElement>('.v6-canvas canvas')
      const request = canvas?.requestPointerLock?.()
      request?.catch?.(() => {})
    }
  }

  return (
    <div className={`v6-start ${ready ? 'ready' : ''}`}>
      <div className="v6-start-inner">
        <span className="v6-eyebrow">A first-person story mode</span>
        <h1>The Journey<br />of Govinda</h1>
        <p>
          Walk through the public record: small weekend products, Delhi’s street air,
          Sign-Flow, distributed inference, Co-Agent, and the classrooms the work is meant to reach.
        </p>
        <div className="v6-start-actions">
          <button className="v6-primary" onClick={() => start(false)}>{hasSave ? 'Continue the journey' : 'Begin walking'}</button>
          {hasSave && <button onClick={() => { if (window.confirm('Start over and clear the saved journey?')) start(true) }}>Start over</button>}
        </div>
        <div className="v6-quality-row" aria-label="Quality setting">
          <span>Quality</span>
          {(['auto', 'high', 'balanced', 'lite'] as const).map((mode) => (
            <button key={mode} className={quality === mode ? 'selected' : ''} onClick={() => useGame.getState().setQuality(mode)}>
              {mode}
            </button>
          ))}
        </div>
        <div className="v6-controls">
          {coarsePointer ? (
            <>
              <span>Left stick — move · push farther to run</span>
              <span>Drag right side — look · Use — interact</span>
              <span>Jump — hop · Journal — journey and places</span>
            </>
          ) : (
            <>
              <span>WASD / arrows — move · Shift — sprint</span>
              <span>Mouse — look · Space — jump</span>
              <span>E — interact · J — journal · P — pause</span>
            </>
          )}
        </div>
        <small className="v6-truth-note">
          Symbolic characters are labelled as archetypes. Project claims are drawn from the public résumé and portfolio.
        </small>
      </div>
    </div>
  )
}
