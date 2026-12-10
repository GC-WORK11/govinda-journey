export type QualityLevel = {
  name: string
  pixelRatioCap: number
  shadowMap: boolean
  shadowResolution: number
  maxParticles: number
  maxDprMobile: number
  effects: boolean
  viewDistance: number
}

export const QUALITY_LEVELS: QualityLevel[] = [
  { name: 'ultra', pixelRatioCap: 2, shadowMap: true, shadowResolution: 2048, maxParticles: 2048, maxDprMobile: 1.75, effects: true, viewDistance: 220 },
  { name: 'high', pixelRatioCap: 1.5, shadowMap: true, shadowResolution: 1536, maxParticles: 1200, maxDprMobile: 1.5, effects: true, viewDistance: 180 },
  { name: 'balanced', pixelRatioCap: 1.25, shadowMap: true, shadowResolution: 1024, maxParticles: 700, maxDprMobile: 1.25, effects: true, viewDistance: 145 },
  { name: 'mobile', pixelRatioCap: 1, shadowMap: false, shadowResolution: 512, maxParticles: 300, maxDprMobile: 1, effects: false, viewDistance: 105 },
  { name: 'battery', pixelRatioCap: 0.75, shadowMap: false, shadowResolution: 256, maxParticles: 120, maxDprMobile: 0.85, effects: false, viewDistance: 75 },
]

export type AdaptiveQualityOptions = {
  targetFrameMs: number
  upgradeFrameMs: number
  levels: QualityLevel[]
  initialLevel: number
  holdFrames: number
  mobile: boolean
}

export const DEFAULT_ADAPTIVE_QUALITY: AdaptiveQualityOptions = {
  targetFrameMs: 8.33, // 120 fps on capable machines
  upgradeFrameMs: 6.9, // only upgrade with real headroom
  levels: QUALITY_LEVELS,
  initialLevel: 1,
  holdFrames: 90,
  mobile: false,
}

export type QualityApply = (level: QualityLevel, index: number) => void

/**
 * Adaptive quality ladder with hysteresis. It drops quickly under sustained load and upgrades slowly.
 * The callback is the only renderer coupling; engine logic stays testable and deterministic.
 */
export class AdaptiveQuality {
  levelIndex: number
  readonly options: AdaptiveQualityOptions
  private emaMs = 0
  private badFrames = 0
  private goodFrames = 0
  private lastChangeFrame = 0
  frame = 0

  constructor(readonly apply: QualityApply, options: Partial<AdaptiveQualityOptions> = {}) {
    this.options = { ...DEFAULT_ADAPTIVE_QUALITY, ...options }
    this.levelIndex = this.options.initialLevel
    if (this.options.mobile) this.levelIndex = Math.max(this.levelIndex, 2)
    this.applyCurrent()
  }

  get level() { return this.options.levels[this.levelIndex] }

  /** Feed one frame time in milliseconds. Call once per rendered frame. */
  sample(frameMs: number) {
    this.frame++
    this.emaMs = this.emaMs ? this.emaMs * 0.92 + frameMs * 0.08 : frameMs
    if (this.frame - this.lastChangeFrame < this.options.holdFrames) return this.level

    if (this.emaMs > this.options.targetFrameMs * 1.12) {
      this.badFrames++
      this.goodFrames = 0
    } else if (this.emaMs < this.options.upgradeFrameMs) {
      this.goodFrames++
      this.badFrames = 0
    } else {
      this.badFrames = 0
      this.goodFrames = 0
    }

    if (this.badFrames >= 45 && this.levelIndex < this.options.levels.length - 1) {
      this.levelIndex++
      this.badFrames = 0
      this.lastChangeFrame = this.frame
      this.applyCurrent()
    } else if (this.goodFrames >= 240 && this.levelIndex > 0) {
      this.levelIndex--
      this.goodFrames = 0
      this.lastChangeFrame = this.frame
      this.applyCurrent()
    }
    return this.level
  }

  forceLevel(index: number) {
    this.levelIndex = Math.max(0, Math.min(this.options.levels.length - 1, index))
    this.lastChangeFrame = this.frame
    this.applyCurrent()
  }

  private applyCurrent() { this.apply(this.level, this.levelIndex) }
}

/** Small helper lanes can call when building their renderer; never throws on odd devices. */
export function detectMobileQuality() {
  if (typeof navigator === 'undefined') return false
  return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints ?? 0) > 1
}
