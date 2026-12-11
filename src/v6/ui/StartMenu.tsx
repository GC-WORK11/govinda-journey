import { useEffect, useMemo, useState } from 'react'
import { hasSavedJourney, useGame } from '../state'
import { initAudio } from '../engine/audio'

export function StartMenu() {
  const phase = useGame((state) => state.phase)
  const quality = useGame((state) => state.quality)
  const [ready, setReady] = useState(false)
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 120)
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
        <p className="v6-premise">
          At 2:17 in the morning, the proof of the work goes quiet. Eight systems wait inside memory:
          a street that needs cleaner air, hands the computer never learned to hear, machines learning
          to carry one model together. Walk inside them. Restore the signal. Leave the classroom door open.
        </p>
        <div className="v6-mission-strip" aria-label="Journey structure">
          <span>8 signals</span>
          <span>5 playable systems</span>
          <span>1 open road</span>
        </div>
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
          The missing signal is the game’s symbolic frame. Characters are archetypes, and project claims stay tied to the public résumé and portfolio.
        </small>
      </div>
    </div>
  )
}
