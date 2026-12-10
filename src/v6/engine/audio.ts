type AudioGraph = {
  ctx: AudioContext
  master: GainNode
  wind: GainNode
  windFilter: BiquadFilterNode
  hum: OscillatorNode
  humGain: GainNode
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
  if (graph) graph.master.gain.setTargetAtTime(next ? 0 : 0.22, graph.ctx.currentTime, 0.05)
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
  master.gain.value = muted ? 0 : 0.22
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

  graph = { ctx, master, wind, windFilter, hum, humGain }
}

export function setAudioChapter(index: number) {
  if (!graph) return
  const t = graph.ctx.currentTime
  graph.windFilter.frequency.setTargetAtTime(360 + index * 72, t, 0.8)
  graph.wind.gain.setTargetAtTime(index === 3 ? 0.026 : 0.016 + index * 0.001, t, 0.8)
  graph.hum.frequency.setTargetAtTime(76 + index * 5, t, 1.1)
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
