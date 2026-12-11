import { useEffect, useMemo } from 'react'
import { useGame } from '../state'
import { suppressInteraction, relockPointerForDesktop } from '../engine/input'

export function DialogueBox() {
  const dialogue = useGame((state) => state.dialogue)
  const advance = useGame((state) => state.advanceDialogue)
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])

  useEffect(() => {
    if (!dialogue) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'e' || event.key === 'E' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        const closing = dialogue.index === dialogue.lines.length - 1
        suppressInteraction()
        advance()
        if (closing) relockPointerForDesktop()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialogue, advance])

  if (!dialogue) return null
  const last = dialogue.index === dialogue.lines.length - 1
  const advanceAndRelock = () => {
    suppressInteraction()
    advance()
    if (last) relockPointerForDesktop()
  }

  return (
    <div className="v6-dialogue-wrap" role="dialog" aria-live="polite" aria-label={`${dialogue.speaker} dialogue`}>
      <button className="v6-dialogue" onClick={advanceAndRelock}>
        <span className="v6-dialogue-speaker">
          {dialogue.speaker}
          {dialogue.role && <small>{dialogue.role}</small>}
        </span>
        <span className="v6-dialogue-line">{dialogue.lines[dialogue.index]}</span>
        <span className="v6-dialogue-next">{coarsePointer ? (last ? 'Tap to close' : 'Tap to continue') : <>{last ? 'Close' : 'Continue'} <kbd>E</kbd></>}</span>
      </button>
    </div>
  )
}
