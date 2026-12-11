import { create } from 'zustand'
import { CHAPTER_ORDER, CHAPTERS, ChapterId, MechanicType, chapterById } from './story/chapters'
import { playerRuntime, spawnYaw } from './engine/playerRuntime'
import { chime, tick } from './engine/audio'

export type GamePhase = 'menu' | 'playing' | 'paused'
export type QualityMode = 'auto' | 'high' | 'balanced' | 'lite'

export type Dialogue = {
  speaker: string
  role?: string
  lines: string[]
  index: number
  afterFlag?: string
}

export type Prompt = {
  id: string
  label: string
  chapter: ChapterId
  kind: 'interaction' | 'character' | 'gate'
}

type SaveData = {
  flags: Record<string, true>
  chapters: Record<string, true>
  quality: QualityMode
  position?: { x: number; z: number; yaw: number }
}

type GameState = {
  phase: GamePhase
  quality: QualityMode
  flags: Record<string, true>
  chapters: Record<string, true>
  currentChapter: number
  furthestChapter: number
  prompt: Prompt | null
  dialogue: Dialogue | null
  mechanic: MechanicType | null
  mechanicChapter: ChapterId | null
  journalOpen: boolean
  finished: boolean
  hint: string | null
  startedAt: number
  start: () => void
  pause: () => void
  resume: () => void
  reset: () => void
  setQuality: (quality: QualityMode) => void
  setPrompt: (prompt: Prompt | null) => void
  setCurrentChapter: (index: number) => void
  setFlag: (flag: string) => void
  openDialogue: (dialogue: Omit<Dialogue, 'index'>) => void
  advanceDialogue: () => void
  closeDialogue: () => void
  openMechanic: (mechanic: MechanicType, chapter: ChapterId) => void
  closeMechanic: () => void
  completeMechanic: (chapter: ChapterId) => void
  toggleJournal: (open?: boolean) => void
  setHint: (hint: string | null) => void
}

const SAVE_KEY = 'govinda-journey-v6-save'
const emptySave = (): SaveData => ({ flags: {}, chapters: {}, quality: 'auto' })

function readSave(): SaveData {
  if (typeof window === 'undefined') return emptySave()
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    if (!raw) return emptySave()
    const parsed = JSON.parse(raw) as Partial<SaveData>
    return {
      flags: parsed.flags && typeof parsed.flags === 'object' ? parsed.flags as Record<string, true> : {},
      chapters: parsed.chapters && typeof parsed.chapters === 'object' ? parsed.chapters as Record<string, true> : {},
      quality: parsed.quality === 'high' || parsed.quality === 'balanced' || parsed.quality === 'lite' ? parsed.quality : 'auto',
      position: parsed.position && Number.isFinite(parsed.position.x) && Number.isFinite(parsed.position.z)
        ? { x: parsed.position.x, z: parsed.position.z, yaw: Number.isFinite(parsed.position.yaw) ? parsed.position.yaw : 0 }
        : undefined,
    }
  } catch {
    return emptySave()
  }
}

export function writeSave(state: Pick<GameState, 'flags' | 'chapters' | 'quality'>) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      flags: state.flags,
      chapters: state.chapters,
      quality: state.quality,
      position: { x: playerRuntime.position.x, z: playerRuntime.position.z, yaw: playerRuntime.yaw },
    }))
  } catch {
    // localStorage can be unavailable in private browsing; the game remains playable without persistence.
  }
}

const furthestFromChapters = (chapters: Record<string, true>) => {
  let furthest = 0
  for (let i = 0; i < CHAPTER_ORDER.length; i++) {
    if (i === 0 || chapters[CHAPTER_ORDER[i - 1]]) furthest = i
  }
  return furthest
}

const initialSave = readSave()

export const useGame = create<GameState>((set, get) => ({
  phase: 'menu',
  quality: initialSave.quality,
  flags: initialSave.flags,
  chapters: initialSave.chapters,
  currentChapter: 0,
  furthestChapter: furthestFromChapters(initialSave.chapters),
  prompt: null,
  dialogue: null,
  mechanic: null,
  mechanicChapter: null,
  journalOpen: false,
  finished: !!initialSave.chapters.workshop,
  hint: null,
  startedAt: Date.now(),

  start: () => set({ phase: 'playing', hint: null, startedAt: Date.now() }),
  pause: () => {
    if (get().phase === 'playing') set({ phase: 'paused' })
  },
  resume: () => set({ phase: 'playing' }),
  reset: () => {
    try { window.localStorage.removeItem(SAVE_KEY) } catch { /* ignore */ }
    playerRuntime.teleport(0, 10.5, spawnYaw())
    set({
      phase: 'playing', flags: {}, chapters: {}, currentChapter: 0, furthestChapter: 0,
      prompt: null, dialogue: null, mechanic: null, mechanicChapter: null, journalOpen: false,
      finished: false, hint: null, startedAt: Date.now(),
    })
  },
  setQuality: (quality) => {
    set({ quality })
    writeSave(get())
  },
  setPrompt: (prompt) => {
    const old = get().prompt
    if (old?.id === prompt?.id && old?.label === prompt?.label) return
    set({ prompt })
  },
  setCurrentChapter: (index) => {
    if (index !== get().currentChapter) set({ currentChapter: index })
  },
  setFlag: (flag) => {
    const state = get()
    if (state.flags[flag]) return
    const flags = { ...state.flags, [flag]: true as const }
    const chapters = { ...state.chapters }
    let furthestChapter = state.furthestChapter
    for (const chapter of CHAPTERS) {
      if (!chapter.requiredFlags.length || chapters[chapter.id]) continue
      if (chapter.requiredFlags.every((required) => flags[required])) {
        chapters[chapter.id] = true
        furthestChapter = Math.max(furthestChapter, chapter.index + 1)
      }
    }
    const completedNow = Object.keys(chapters).some((id) => chapters[id] && !state.chapters[id])
    set({ flags, chapters, furthestChapter: Math.min(furthestChapter, CHAPTER_ORDER.length - 1) })
    if (completedNow) {
      chime('complete')
      playerRuntime.impact(0.024)
    }
    writeSave({ ...state, flags, chapters })
  },
  openDialogue: (dialogue) => set({ dialogue: { ...dialogue, index: 0 }, prompt: null }),
  advanceDialogue: () => {
    const dialogue = get().dialogue
    if (!dialogue) return
    if (dialogue.index < dialogue.lines.length - 1) {
      tick()
      set({ dialogue: { ...dialogue, index: dialogue.index + 1 } })
      return
    }
    const afterFlag = dialogue.afterFlag
    set({ dialogue: null })
    if (afterFlag) get().setFlag(afterFlag)
  },
  closeDialogue: () => {
    const dialogue = get().dialogue
    const afterFlag = dialogue?.afterFlag
    set({ dialogue: null })
    if (afterFlag) get().setFlag(afterFlag)
  },
  openMechanic: (mechanic, chapter) => set({ mechanic, mechanicChapter: chapter, prompt: null }),
  closeMechanic: () => set({ mechanic: null, mechanicChapter: null }),
  completeMechanic: (chapterId) => {
    const state = get()
    if (state.chapters[chapterId]) {
      set({ mechanic: null, mechanicChapter: null })
      return
    }
    const chapters = { ...state.chapters, [chapterId]: true as const }
    const chapter = chapterById(chapterId)
    const furthestChapter = Math.min(Math.max(state.furthestChapter, chapter.index + 1), CHAPTER_ORDER.length - 1)
    const finished = chapterId === 'workshop' || state.finished
    set({ chapters, furthestChapter, mechanic: null, mechanicChapter: null, finished })
    chime('complete')
    playerRuntime.impact(0.026)
    writeSave({ ...state, chapters })
  },
  toggleJournal: (open) => set({ journalOpen: open ?? !get().journalOpen }),
  setHint: (hint) => set({ hint }),
}))

const bootPosition = initialSave.position
if (bootPosition) playerRuntime.teleport(bootPosition.x, bootPosition.z, bootPosition.yaw)

export function hasSavedJourney() {
  const save = readSave()
  return Boolean(save.position) || Object.keys(save.flags).length > 0 || Object.keys(save.chapters).length > 0
}

export const isChapterComplete = (id: ChapterId) => !!useGame.getState().chapters[id]
export const isChapterUnlocked = (index: number, chapters: Record<string, true>) =>
  index === 0 || !!chapters[CHAPTER_ORDER[index - 1]]

export function chapterProgress(id: ChapterId, flags: Record<string, true>, chapters: Record<string, true>) {
  const chapter = chapterById(id)
  if (chapters[id]) return 1
  const trackable = chapter.interactions.filter((interaction) => interaction.kind !== 'mechanic')
  if (!trackable.length) return 0
  const seen = trackable.filter((interaction) => flags[interaction.flag ?? `seen-${interaction.id}`]).length
  return seen / trackable.length
}
