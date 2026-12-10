import { fnv1a } from './math'

export const SAVE_VERSION = 1
export const DEFAULT_SAVE_KEY = 'govinda-journey:v6'

export type ProgressSnapshot = {
  version: number
  step: number
  simTime: number
  player: { x: number; y: number; z: number; yaw: number; pitch: number }
  flags: Record<string, boolean>
  counters: Record<string, number>
  completed: string[]
  updatedAt: number
}

export type SaveEnvelope = { version: number; checksum: string; payload: string }

export function emptyProgress(now = 0): ProgressSnapshot {
  return { version: SAVE_VERSION, step: 0, simTime: 0, player: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, flags: {}, counters: {}, completed: [], updatedAt: now }
}

/** Stable enough for equality checks/replay validation because object keys are sorted explicitly. */
export function serializeProgress(p: ProgressSnapshot) {
  const flags = Object.keys(p.flags).sort().map((k) => [k, p.flags[k]])
  const counters = Object.keys(p.counters).sort().map((k) => [k, p.counters[k]])
  return JSON.stringify({ ...p, flags, counters, completed: [...p.completed].sort() })
}

export function encodeSave(p: ProgressSnapshot): string {
  const payload = serializeProgress(p)
  const env: SaveEnvelope = { version: SAVE_VERSION, checksum: fnv1a(payload), payload }
  return JSON.stringify(env)
}

export function decodeSave(text: string, migrate?: (raw: unknown, version: number) => ProgressSnapshot | null): ProgressSnapshot | null {
  try {
    const env = JSON.parse(text) as SaveEnvelope
    if (!env || typeof env.payload !== 'string' || fnv1a(env.payload) !== env.checksum) return null
    const raw = JSON.parse(env.payload)
    if (env.version === SAVE_VERSION) return normalizeProgress(raw)
    return migrate?.(raw, env.version) ?? null
  } catch { return null }
}

function normalizeProgress(raw: any): ProgressSnapshot | null {
  if (!raw || typeof raw !== 'object') return null
  const p = emptyProgress(Number(raw.updatedAt) || 0)
  p.step = Number(raw.step) || 0
  p.simTime = Number(raw.simTime) || 0
  const pl = raw.player || {}
  p.player.x = Number(pl.x) || 0; p.player.y = Number(pl.y) || 0; p.player.z = Number(pl.z) || 0
  p.player.yaw = Number(pl.yaw) || 0; p.player.pitch = Number(pl.pitch) || 0
  const readFlags = (v: any, out: Record<string, boolean>) => {
    if (Array.isArray(v)) for (const pair of v) { const k = pair?.[0], val = pair?.[1]; if (typeof k === 'string') out[k] = !!val }
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) out[k] = !!v[k]
  }
  const readCounters = (v: any, out: Record<string, number>) => {
    if (Array.isArray(v)) for (const pair of v) { const k = pair?.[0], val = pair?.[1]; if (typeof k === 'string' && Number.isFinite(val)) out[k] = Number(val) }
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) if (Number.isFinite(v[k])) out[k] = v[k]
  }
  readFlags(raw.flags, p.flags)
  readCounters(raw.counters, p.counters)
  p.completed = Array.isArray(raw.completed) ? raw.completed.filter((x: unknown) => typeof x === 'string') : []
  return p
}

export interface SaveStore {
  read(key: string): string | null
  write(key: string, value: string): void
  remove(key: string): void
}

export class MemorySaveStore implements SaveStore {
  private data = new Map<string, string>()
  read(key: string) { return this.data.get(key) ?? null }
  write(key: string, value: string) { this.data.set(key, value) }
  remove(key: string) { this.data.delete(key) }
}

export class LocalStorageSaveStore implements SaveStore {
  read(key: string) { try { return localStorage.getItem(key) } catch { return null } }
  write(key: string, value: string) { try { localStorage.setItem(key, value) } catch { /* private mode */ } }
  remove(key: string) { try { localStorage.removeItem(key) } catch { /* private mode */ } }
}

/** Small progress facade; no framework dependency, no reactive copies on the hot path. */
export class ProgressStore {
  state: ProgressSnapshot
  constructor(readonly store: SaveStore = new MemorySaveStore(), readonly key = DEFAULT_SAVE_KEY) {
    this.state = emptyProgress()
  }
  load() {
    const text = this.store.read(this.key)
    this.state = text ? decodeSave(text) ?? emptyProgress() : emptyProgress()
    return this.state
  }
  save(now = Date.now()) {
    this.state.updatedAt = now
    this.store.write(this.key, encodeSave(this.state))
  }
  clear() { this.store.remove(this.key); this.state = emptyProgress() }
  setFlag(id: string, value = true) { this.state.flags[id] = value }
  addCounter(id: string, amount = 1) { this.state.counters[id] = (this.state.counters[id] ?? 0) + amount }
  complete(id: string) { if (!this.state.completed.includes(id)) this.state.completed.push(id) }
}
