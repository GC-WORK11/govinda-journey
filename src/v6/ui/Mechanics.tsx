import { useMemo, useState } from 'react'
import { CHAPTERS, ChapterId, chapterById } from '../story/chapters'
import { useGame } from '../state'
import { uiTone } from '../engine/audio'
import { relockPointerForDesktop } from '../engine/input'

export function MechanicsOverlay() {
  const mechanic = useGame((state) => state.mechanic)
  const chapterId = useGame((state) => state.mechanicChapter)
  const close = useGame((state) => state.closeMechanic)
  if (!mechanic || !chapterId) return null
  const chapter = chapterById(chapterId)
  return (
    <div className="v6-mechanic-wrap" role="dialog" aria-modal="true" aria-label={chapter.title}>
      <div className="v6-mechanic-card">
        <button className="v6-icon-button v6-mechanic-close" onClick={() => { close(); relockPointerForDesktop() }} aria-label="Close puzzle">×</button>
        <div className="v6-mechanic-head">
          <span>{chapter.kicker}</span>
          <h2>{chapter.title}</h2>
          <p>{chapter.objective}</p>
        </div>
        {mechanic === 'build-order' && <BuildOrder chapterId={chapterId} />}
        {mechanic === 'sign-match' && <SignMatch chapterId={chapterId} />}
        {mechanic === 'shard-balance' && <ShardBalance chapterId={chapterId} />}
        {mechanic === 'evidence-post' && <EvidencePost chapterId={chapterId} />}
        {mechanic === 'workshop-questions' && <WorkshopQuestions chapterId={chapterId} />}
      </div>
    </div>
  )
}

function FinishButton({ chapterId, children }: { chapterId: ChapterId; children: string }) {
  const completeMechanic = useGame((state) => state.completeMechanic)
  return <button className="v6-primary" onClick={() => { completeMechanic(chapterId); if (chapterId !== 'workshop') relockPointerForDesktop() }}>{children}</button>
}

function BuildOrder({ chapterId }: { chapterId: ChapterId }) {
  const correct = ['understand', 'design', 'build', 'measure', 'release']
  const labels: Record<string, string> = {
    understand: 'Understand the person',
    design: 'Cut the smallest useful shape',
    build: 'Build the working path',
    measure: 'Measure the real result',
    release: 'Release it online',
  }
  const display = useMemo(() => ['build', 'understand', 'release', 'design', 'measure'], [])
  const [picked, setPicked] = useState<string[]>([])
  const [mistake, setMistake] = useState(false)
  const done = picked.length === correct.length

  const click = (id: string) => {
    if (done || picked.includes(id)) return
    if (correct[picked.length] === id) {
      uiTone('select')
      setPicked([...picked, id])
      setMistake(false)
    } else {
      uiTone('error')
      setMistake(true)
      window.setTimeout(() => {
        setPicked([])
        setMistake(false)
      }, 650)
    }
  }

  return (
    <div className={`v6-build-order ${mistake ? 'mistake' : ''}`}>
      <div className="v6-card-grid five">
        {display.map((id) => (
          <button key={id} className={`v6-choice-card ${picked.includes(id) ? 'picked' : ''}`} onClick={() => click(id)}>
            <span className="v6-choice-index">{picked.includes(id) ? picked.indexOf(id) + 1 : '·'}</span>
            <strong>{labels[id]}</strong>
          </button>
        ))}
      </div>
      <div className="v6-order-track" aria-label="Build order progress">
        {correct.map((id, index) => (
          <span key={id} className={picked[index] === id ? 'filled' : ''}>
            <i>{index + 1}</i>
            <b>{picked[index] === id ? id : '·'}</b>
          </span>
        ))}
      </div>
      <p className="v6-mechanic-note">
        {mistake ? 'That order skips the person or the proof. Start again.' : done ? 'The work has a clean path now.' : 'Choose the next honest step.'}
      </p>
      {done && <FinishButton chapterId={chapterId}>Release the build</FinishButton>}
    </div>
  )
}

function SignMatch({ chapterId }: { chapterId: ChapterId }) {
  const signs = [
    { id: 'open', label: 'Open palm', variant: 0 },
    { id: 'pinch', label: 'Pinch', variant: 1 },
    { id: 'fist', label: 'Closed fist', variant: 2 },
  ]
  const actions = useMemo(() => [
    { id: 'pinch', label: 'Click a small target' },
    { id: 'open', label: 'Type a word' },
    { id: 'fist', label: 'Hold the pointer still' },
  ], [])
  const [selected, setSelected] = useState<string | null>(null)
  const [matches, setMatches] = useState<Record<string, string>>({})
  const [wrong, setWrong] = useState<string | null>(null)
  const done = Object.keys(matches).length === signs.length

  const chooseAction = (actionId: string) => {
    if (!selected || matches[selected]) return
    if (selected === actionId) {
      uiTone('select')
      setMatches({ ...matches, [selected]: actionId })
      setSelected(null)
      setWrong(null)
    } else {
      uiTone('error')
      setWrong(actionId)
      window.setTimeout(() => setWrong(null), 500)
    }
  }

  return (
    <div className="v6-sign-match">
      <div className="v6-match-columns">
        <div>
          <h3>Signs</h3>
          {signs.map((sign) => (
            <button key={sign.id} className={`v6-sign-choice ${selected === sign.id ? 'selected' : ''} ${matches[sign.id] ? 'matched' : ''}`} onClick={() => setSelected(sign.id)}>
              <SignHand variant={sign.variant} />
              <span>{sign.label}</span>
            </button>
          ))}
        </div>
        <div>
          <h3>Actions</h3>
          {actions.map((action) => {
            const matched = Object.values(matches).includes(action.id)
            return (
              <button key={action.id} className={`v6-action-choice ${matched ? 'matched' : ''} ${wrong === action.id ? 'wrong' : ''}`} onClick={() => chooseAction(action.id)}>
                {action.label}
              </button>
            )
          })}
        </div>
      </div>
      <p className="v6-mechanic-note">
        {done
          ? 'The system recognized 92.1% of signs correctly across five people it had never seen. Zero wrong words across 1,200 outputs.'
          : 'Choose a sign, then choose the action it should mean.'}
      </p>
      {done && <FinishButton chapterId={chapterId}>Let the signs carry meaning</FinishButton>}
    </div>
  )
}

function SignHand({ variant }: { variant: number }) {
  const visible = variant === 0 ? [true, true, true, true] : variant === 1 ? [true, true, false, false] : [false, false, false, false]
  return (
    <span className={`v6-hand v6-hand-${variant}`} aria-hidden>
      {visible.map((show, index) => <i key={index} style={{ opacity: show ? 1 : 0.18 }} />)}
      <b />
    </span>
  )
}

type Part = { id: string; label: string; weight: number }
const PARTS: Part[] = [
  { id: 'embed', label: 'Input embedding', weight: 2 },
  { id: 'early', label: 'Early layers', weight: 6 },
  { id: 'middle', label: 'Middle layers', weight: 7 },
  { id: 'late', label: 'Late layers', weight: 6 },
  { id: 'output', label: 'Output head', weight: 2 },
  { id: 'router', label: 'Router state', weight: 1 },
  { id: 'consensus', label: 'Consensus check', weight: 2 },
  { id: 'stream', label: 'Token stream', weight: 1 },
]
const MACHINES = [
  { id: 'linux-gpu', label: 'Linux GPU', capacity: 7 },
  { id: 'windows-cpu', label: 'Windows CPU', capacity: 6 },
  { id: 'linux-cpu', label: 'Linux CPU', capacity: 7 },
  { id: 'windows-gpu', label: 'Windows GPU', capacity: 7 },
]

function ShardBalance({ chapterId }: { chapterId: ChapterId }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [assignments, setAssignments] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const done = PARTS.every((part) => assignments[part.id])

  const usedByMachine = (machineId: string) => PARTS.reduce((sum, part) => sum + (assignments[part.id] === machineId ? part.weight : 0), 0)

  const clickPart = (part: Part) => {
    if (assignments[part.id]) {
      const next = { ...assignments }
      delete next[part.id]
      setAssignments(next)
      setSelected(part.id)
      return
    }
    setSelected(part.id)
  }

  const clickMachine = (machineId: string) => {
    const part = PARTS.find((item) => item.id === selected)
    if (!part || assignments[part.id]) return
    const machine = MACHINES.find((item) => item.id === machineId)!
    if (usedByMachine(machineId) + part.weight > machine.capacity) {
      uiTone('error')
      setError(machineId)
      window.setTimeout(() => setError(null), 520)
      return
    }
    uiTone('select')
    setAssignments({ ...assignments, [part.id]: machineId })
    setSelected(null)
  }

  return (
    <div className="v6-shards">
      <div className="v6-parts-row">
        {PARTS.map((part) => (
          <button key={part.id} className={`v6-part ${selected === part.id ? 'selected' : ''} ${assignments[part.id] ? 'assigned' : ''}`} onClick={() => clickPart(part)}>
            <strong>{part.label}</strong>
            <span>{part.weight} memory</span>
          </button>
        ))}
      </div>
      <div className="v6-machine-grid">
        {MACHINES.map((machine) => {
          const used = usedByMachine(machine.id)
          const pct = Math.round((used / machine.capacity) * 100)
          return (
            <button key={machine.id} className={`v6-machine ${error === machine.id ? 'wrong' : ''}`} onClick={() => clickMachine(machine.id)}>
              <strong>{machine.label}</strong>
              <span>{used} / {machine.capacity} memory</span>
              <i><b style={{ width: `${pct}%` }} /></i>
            </button>
          )
        })}
      </div>
      <p className="v6-mechanic-note">
        {done
          ? 'Latest résumé run: 35B Qwen across four machines, 212.7 tokens a second on two graphics cards, 120/120 matching answers.'
          : 'Select a model part, then choose a machine. Every machine must end exactly full.'}
      </p>
      {done && <FinishButton chapterId={chapterId}>Run the distributed model</FinishButton>}
    </div>
  )
}

const EVIDENCE = [
  { id: 'source', label: 'A real market change with a named source', useful: true },
  { id: 'pain', label: 'A customer pain observed this week', useful: true },
  { id: 'voice', label: 'A clear point of view in the team’s voice', useful: true },
  { id: 'viral', label: 'A viral post with no source', useful: false },
  { id: 'motivation', label: 'A generic motivational sentence', useful: false },
  { id: 'buzzwords', label: 'A cloud of impressive buzzwords', useful: false },
]

function EvidencePost({ chapterId }: { chapterId: ChapterId }) {
  const [selected, setSelected] = useState<string[]>([])
  const useful = selected.filter((id) => EVIDENCE.find((item) => item.id === id)?.useful).length
  const ready = selected.length === 3 && useful === 3
  const toggle = (id: string) => {
    uiTone('select')
    setSelected((old) => old.includes(id) ? old.filter((item) => item !== id) : old.length < 3 ? [...old, id] : old)
  }
  return (
    <div className="v6-evidence">
      <div className="v6-card-grid evidence">
        {EVIDENCE.map((item) => (
          <button key={item.id} className={`v6-choice-card ${selected.includes(item.id) ? 'picked' : ''}`} onClick={() => toggle(item.id)}>
            <strong>{item.label}</strong>
          </button>
        ))}
      </div>
      <p className="v6-mechanic-note">
        {ready ? 'The draft now has evidence, stakes, and voice.' : selected.length < 3 ? 'Choose exactly three cards. Noise does not become useful by sounding confident.' : 'One of these cards is noise. Remove it before drafting.'}
      </p>
      {ready && (
        <div className="v6-post-preview">
          <span>LinkedIn draft</span>
          <p>
            A real market change matters only when it reaches the person who has to act on it.
            This week’s signal is not noise: it changes what our team should watch next.
            The useful question is simple — what does this mean for the people doing the work?
          </p>
          <small>#MarketIntelligence #TeamVoice</small>
        </div>
      )}
      {ready && <FinishButton chapterId={chapterId}>Save the draft for review</FinishButton>}
    </div>
  )
}

const QUESTIONS = [
  {
    q: 'When you say AI, do you mean a robot?',
    options: [
      'No. It is software that can learn patterns and help with tasks.',
      'Yes. Every AI is a walking robot.',
      'It is magic, so do not worry about it.',
    ],
    correct: 0,
    why: 'Plain words make the tool less frightening and more useful.',
  },
  {
    q: 'Can someone from a small city build this too?',
    options: [
      'Only after moving to a big city.',
      'Yes. Start with one small problem, one tool, and one person who needs it.',
      'Yes, but only if you already know everything.',
    ],
    correct: 1,
    why: 'The first step should be small enough to start from anywhere.',
  },
  {
    q: 'Should I trust an AI answer immediately?',
    options: [
      'Yes, if it sounds confident.',
      'No. Never use it.',
      'Use it, but check the important parts before acting.',
    ],
    correct: 2,
    why: 'Verification is part of using the tool well.',
  },
]

function WorkshopQuestions({ chapterId }: { chapterId: ChapterId }) {
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [current, setCurrent] = useState(0)
  const [wrong, setWrong] = useState<number | null>(null)
  const [advancing, setAdvancing] = useState(false)
  const done = QUESTIONS.every((_, index) => answers[index] === QUESTIONS[index].correct)
  const question = QUESTIONS[current]

  const answer = (option: number) => {
    if (done || advancing) return
    const correct = option === question.correct
    uiTone(correct ? 'select' : 'error')
    if (!correct) {
      setWrong(option)
      window.setTimeout(() => setWrong(null), 520)
      return
    }
    setAnswers({ ...answers, [current]: option })
    setAdvancing(true)
    window.setTimeout(() => {
      setAdvancing(false)
      if (current < QUESTIONS.length - 1) setCurrent(current + 1)
    }, 720)
  }

  return (
    <div className="v6-workshop-q">
      <div className="v6-question-progress" aria-label={`Question ${current + 1} of ${QUESTIONS.length}`}>
        {QUESTIONS.map((_, index) => (
          <span key={index} className={answers[index] === QUESTIONS[index].correct ? 'done' : index === current ? 'current' : ''}>{index + 1}</span>
        ))}
      </div>
      <section className="v6-question single">
        <small>Student question {current + 1}</small>
        <h3>{question.q}</h3>
        <div className="v6-answer-row">
          {question.options.map((option, optionIndex) => {
            const chosen = answers[current] === optionIndex
            return (
              <button
                key={option}
                className={`${chosen ? 'correct' : ''} ${wrong === optionIndex ? 'wrong' : ''}`}
                onClick={() => answer(optionIndex)}
              >
                {option}
              </button>
            )
          })}
        </div>
        {advancing && <p>{question.why}</p>}
      </section>
      {done && <FinishButton chapterId={chapterId}>Open the horizon</FinishButton>}
    </div>
  )
}
