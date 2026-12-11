type AudioGraph = {
  ctx: AudioContext
  master: GainNode
  wind: GainNode
  windFilter: BiquadFilterNode
  hum: OscillatorNode
  humGain: GainNode
  padA: OscillatorNode
  padB: OscillatorNode
  padC: OscillatorNode
  padGain: GainNode
  padFilter: BiquadFilterNode
}

let graph: AudioGraph | null = null
let muted = readMutedPreference()

function readMutedPreference() {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem('govinda-journey-v6-muted') === '1'
  } catch {
    return false
  }
}

export function setAudioMuted(next: boolean) {
  muted = next
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem('govinda-journey-v6-muted', next ? '1' : '0')
  } catch {
    // Sound still toggles for the session when persistent storage is unavailable.
  }
  if (graph) graph.master.gain.setTargetAtTime(next ? 0 : 0.28, graph.ctx.currentTime, 0.05)
}

export function audioMuted() {
  return muted
}

export function initAudio() {
  if (graph || typeof window === 'undefined') {
    if (graph?.ctx.state === 'suspended') void graph.ctx.resume()
    return
  }
  const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return
  const ctx = new AudioCtor()
  const master = ctx.createGain()
  master.gain.value = muted ? 0 : 0.28
  master.connect(ctx.destination)

  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer
  noise.loop = true
  const windFilter = ctx.createBiquadFilter()
  windFilter.type = 'lowpass'
  windFilter.frequency.value = 420
  const wind = ctx.createGain()
  wind.gain.value = 0.018
  noise.connect(windFilter).connect(wind).connect(master)
  noise.start()

  const hum = ctx.createOscillator()
  hum.type = 'sine'
  hum.frequency.value = 82
  const humGain = ctx.createGain()
  humGain.gain.value = 0.006
  hum.connect(humGain).connect(master)
  hum.start()

  const padFilter = ctx.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = 640
  padFilter.Q.value = 0.6
  const padGain = ctx.createGain()
  padGain.gain.value = 0.0001
  padFilter.connect(padGain).connect(master)
  const padA = ctx.createOscillator()
  padA.type = 'sine'
  padA.frequency.value = 164.8
  const padB = ctx.createOscillator()
  padB.type = 'triangle'
  padB.frequency.value = 247.2
  const padC = ctx.createOscillator()
  padC.type = 'sine'
  padC.frequency.value = 329.6
  const padLevels = [0.012, 0.0065, 0.0045]
  ;[padA, padB, padC].forEach((osc, index) => {
    const gain = ctx.createGain()
    gain.gain.value = padLevels[index]
    osc.connect(gain).connect(padFilter)
    osc.start()
  })
  padGain.gain.setTargetAtTime(0.72, ctx.currentTime + 0.2, 1.4)

  graph = { ctx, master, wind, windFilter, hum, humGain, padA, padB, padC, padGain, padFilter }
}

const CHAPTER_ROOTS = [164.8, 174.6, 196, 220, 233.1, 246.9, 261.6, 293.7, 329.6]

export function setAudioChapter(index: number) {
  if (!graph) return
  const t = graph.ctx.currentTime
  graph.windFilter.frequency.setTargetAtTime(360 + index * 72, t, 0.8)
  graph.wind.gain.setTargetAtTime(index === 3 ? 0.026 : 0.016 + index * 0.001, t, 0.8)
  graph.hum.frequency.setTargetAtTime(76 + index * 5, t, 1.1)
  const root = CHAPTER_ROOTS[index] ?? CHAPTER_ROOTS[0]
  graph.padA.frequency.setTargetAtTime(root, t, 1.6)
  graph.padB.frequency.setTargetAtTime(root * 1.5, t, 1.8)
  graph.padC.frequency.setTargetAtTime(root * (index >= 5 ? 2.02 : 2), t, 2.0)
  graph.padFilter.frequency.setTargetAtTime(560 + index * 55, t, 1.2)
  motif([root * 2, root * 2.5, root * 3], 0.018, 0.16)
}

function motif(frequencies: number[], level: number, spacing: number) {
  if (!graph || muted) return
  const { ctx, master } = graph
  frequencies.forEach((frequency, index) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = frequency
    const start = ctx.currentTime + index * spacing
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(level, start + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.05)
    osc.connect(gain).connect(master)
    osc.start(start)
    osc.stop(start + 1.1)
  })
}

export function footstep(strength = 1) {
  if (!graph || muted) return
  const { ctx, master } = graph
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.value = 72 + Math.random() * 18
  gain.gain.setValueAtTime(0.0001, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.035 * strength, ctx.currentTime + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09)
  osc.connect(gain).connect(master)
  osc.start()
  osc.stop(ctx.currentTime + 0.1)
}

export function uiTone(kind: 'select' | 'error' = 'select') {
  if (!graph || muted) return
  const { ctx, master } = graph
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = kind === 'error' ? 'sawtooth' : 'triangle'
  osc.frequency.value = kind === 'error' ? 150 : 620
  gain.gain.setValueAtTime(0.0001, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(kind === 'error' ? 0.018 : 0.014, ctx.currentTime + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (kind === 'error' ? 0.16 : 0.08))
  osc.connect(gain).connect(master)
  osc.start()
  osc.stop(ctx.currentTime + 0.18)
}

export function tick() {
  if (!graph || muted) return
  const { ctx, master } = graph
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.value = 720
  gain.gain.setValueAtTime(0.0001, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.018, ctx.currentTime + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09)
  osc.connect(gain).connect(master)
  osc.start()
  osc.stop(ctx.currentTime + 0.1)
}

export function chime(kind: 'interact' | 'complete' | 'open' = 'interact') {
  if (!graph || muted) return
  const { ctx, master } = graph
  const notes = kind === 'complete' ? [392, 494, 587] : kind === 'open' ? [330, 392] : [440]
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    const start = ctx.currentTime + i * 0.055
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(kind === 'complete' ? 0.055 : 0.034, start + 0.018)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42)
    osc.connect(gain).connect(master)
    osc.start(start)
    osc.stop(start + 0.46)
  })
}
