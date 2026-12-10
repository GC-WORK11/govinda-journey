import { useEffect, useMemo, useRef, useState } from 'react'
import { CHAPTERS, CHAPTER_ORDER, chapterZ } from '../story/chapters'
import { chapterProgress, isChapterUnlocked, useGame } from '../state'
import { audioMuted, setAudioMuted } from '../engine/audio'
import { playerRuntime, spawnYaw } from '../engine/playerRuntime'

export function HUD() {
  const phase = useGame((state) => state.phase)
  const current = useGame((state) => state.currentChapter)
  const prompt = useGame((state) => state.prompt)
  const hint = useGame((state) => state.hint)
  const dialogueOpen = useGame((state) => !!state.dialogue)
  const mechanicOpen = useGame((state) => !!state.mechanic)
  const journalOpen = useGame((state) => state.journalOpen)
  const finished = useGame((state) => state.finished)
  const [soundOn, setSoundOn] = useState(!audioMuted())
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])
  const chapter = CHAPTERS[current]
  if (phase === 'menu') return null

  return (
    <div className="v6-hud" aria-hidden={phase !== 'playing'}>
      <div className="v6-topline">
        <div className="v6-wordmark">
          <strong>The Journey of Govinda</strong>
          <span>{chapter.place} · {chapter.year}</span>
        </div>
        <ProgressRail />
        <div className="v6-hud-actions">
          <button onClick={() => { const next = !soundOn; setSoundOn(next); setAudioMuted(!next) }} aria-label="Toggle sound">{soundOn ? 'Sound' : 'Muted'}</button>
          <button onClick={() => useGame.getState().toggleJournal()} aria-label="Open journal">Journal</button>
          <button onClick={() => useGame.getState().pause()} aria-label="Pause game">Pause</button>
        </div>
      </div>

      {!dialogueOpen && !mechanicOpen && !journalOpen && phase === 'playing' && (
        <>
          <div className="v6-objective">
            <span>{chapter.kicker}</span>
            <strong>{chapter.title}</strong>
            <p>{chapter.objective}</p>
          </div>
          <div className="v6-crosshair" />
        </>
      )}

      {prompt && !dialogueOpen && !mechanicOpen && !journalOpen && (
        <div className="v6-prompt">
          {prompt.kind !== 'gate' && <kbd>E</kbd>}
          <span>{coarsePointer && prompt.kind !== 'gate' ? `Tap Use — ${prompt.label}` : prompt.label}</span>
        </div>
      )}
      {hint && <div className="v6-hint">{hint}</div>}
      <CompletionToast />
      <ChapterTitleCard />
      <Journal />
      <PauseMenu />
      {finished && <Finale />}
    </div>
  )
}

function ProgressRail() {
  const chapters = useGame((state) => state.chapters)
  const current = useGame((state) => state.currentChapter)
  return (
    <div className="v6-progress" aria-label="Journey progress">
      {CHAPTER_ORDER.map((id, index) => (
        <span key={id} className={`${chapters[id] ? 'done' : ''} ${index === current ? 'current' : ''}`} />
      ))}
    </div>
  )
}

function CompletionToast() {
  const chapters = useGame((state) => state.chapters)
  const [toast, setToast] = useState<string | null>(null)
  const previous = useRef(chapters)
  useEffect(() => {
    const old = previous.current
    const newly = CHAPTERS.find((chapter) => chapters[chapter.id] && !old[chapter.id])
    previous.current = chapters
    if (!newly) return
    setToast(newly.completionLine)
    const timer = window.setTimeout(() => setToast(null), 3800)
    return () => window.clearTimeout(timer)
  }, [chapters])
  if (!toast) return null
  return <div className="v6-completion">{toast}</div>
}

function ChapterTitleCard() {
  const current = useGame((state) => state.currentChapter)
  const phase = useGame((state) => state.phase)
  const [shown, setShown] = useState<number | null>(null)
  useEffect(() => {
    if (phase !== 'playing') return
    setShown(current)
    const timer = window.setTimeout(() => setShown(null), current === 0 ? 3400 : 2700)
    return () => window.clearTimeout(timer)
  }, [current, phase])
  if (shown === null || phase !== 'playing') return null
  const chapter = CHAPTERS[shown]
  return (
    <div className="v6-chapter-card" key={shown}>
      <span>{String(shown + 1).padStart(2, '0')} · {chapter.place}</span>
      <strong>{chapter.title}</strong>
      <em>{chapter.kicker}</em>
    </div>
  )
}

function Journal() {
  const open = useGame((state) => state.journalOpen)
  const flags = useGame((state) => state.flags)
  const chapters = useGame((state) => state.chapters)
  const toggle = useGame((state) => state.toggleJournal)
  if (!open) return null
  return (
    <div className="v6-journal-wrap" role="dialog" aria-modal="true" aria-label="Journey journal">
      <div className="v6-journal">
        <button className="v6-icon-button v6-journal-close" onClick={() => toggle(false)} aria-label="Close journal">×</button>
        <span className="v6-eyebrow">Truth-audited journal</span>
        <h2>What the world is allowed to claim</h2>
        <div className="v6-journal-list">
          {CHAPTERS.map((chapter) => {
            const unlocked = isChapterUnlocked(chapter.index, chapters)
            const progress = chapterProgress(chapter.id, flags, chapters)
            return (
              <section key={chapter.id} className={`${chapters[chapter.id] ? 'complete' : ''} ${!unlocked ? 'locked' : ''}`}>
                <header>
                  <span>{String(chapter.index + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{chapter.title}</h3>
                    <small>{chapter.place}</small>
                  </div>
                  <b>{chapters[chapter.id] ? 'complete' : unlocked ? `${Math.round(progress * 100)}%` : 'locked'}</b>
                </header>
                {unlocked && (
                  <>
                    <p>{chapter.brief}</p>
                    <ul>
                      {chapter.facts.map((fact) => <li key={fact}>{fact}</li>)}
                    </ul>
                    <div className="v6-journal-links">
                      {chapter.links.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noreferrer">{link.label}</a>)}
                      <button
                        type="button"
                        className="v6-return-link"
                        onClick={() => {
                          const state = useGame.getState()
                          state.closeDialogue()
                          state.closeMechanic()
                          toggle(false)
                          playerRuntime.teleport(0, chapterZ(chapter.index) + 10, chapter.index === 0 ? spawnYaw() : 0)
                        }}
                      >
                        Return to this place
                      </button>
                    </div>
                  </>
                )}
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function PauseMenu() {
  const phase = useGame((state) => state.phase)
  const quality = useGame((state) => state.quality)
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])
  if (phase !== 'paused') return null
  return (
    <div className="v6-pause-wrap" role="dialog" aria-modal="true" aria-label="Paused">
      <div className="v6-pause">
        <span className="v6-eyebrow">Paused</span>
        <h2>The world is waiting.</h2>
        <label>
          Quality
          <select value={quality} onChange={(event) => useGame.getState().setQuality(event.target.value as typeof quality)}>
            <option value="auto">Auto — smooth first</option>
            <option value="high">High — sharpest</option>
            <option value="balanced">Balanced</option>
            <option value="lite">Lite — weakest devices</option>
          </select>
        </label>
        <div className="v6-pause-actions">
          <button className="v6-primary" onClick={() => useGame.getState().resume()}>Resume</button>
          <button onClick={() => useGame.getState().toggleJournal(true)}>Open journal</button>
          <button className="danger" onClick={() => { if (window.confirm('Reset the saved journey?')) useGame.getState().reset() }}>Reset journey</button>
        </div>
        <p className="v6-controls-note">{coarsePointer ? 'Left stick moves · push farther to run · drag the right side to look · Use interacts · Jump hops' : 'WASD or arrows move · Shift sprints · Mouse looks · E interacts · Space jumps · J opens journal · P pauses'}</p>
      </div>
    </div>
  )
}

function Finale() {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  return (
    <div className="v6-finale-wrap" role="dialog" aria-modal="true" aria-label="Journey complete">
      <div className="v6-finale">
        <span className="v6-eyebrow">The horizon is open</span>
        <h2>You walked the work, not the hype.</h2>
        <p>
          ALive, Sign-Flow, Ent, the Model Runtime Router, Co-Agent, the weekend tools and the workshops are linked in the journal.
          The game’s claims are deliberately limited to the public résumé and portfolio.
        </p>
        <div className="v6-finale-links">
          <a href="https://govinda-01.vercel.app" target="_blank" rel="noreferrer">Portfolio</a>
          <a href="https://govinda-01.vercel.app/Govinda_Chauhan_Resume_Variant_B2.pdf" target="_blank" rel="noreferrer">Résumé</a>
          <a href="https://github.com/GC-WORK11" target="_blank" rel="noreferrer">GitHub</a>
        </div>
        <div className="v6-pause-actions">
          <button className="v6-primary" onClick={() => setDismissed(true)}>Keep walking</button>
          <button onClick={() => useGame.getState().reset()}>Play again</button>
        </div>
      </div>
    </div>
  )
}
