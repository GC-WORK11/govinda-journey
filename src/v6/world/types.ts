import type { ComponentType } from 'react'

export type Vec3 = [number, number, number]
export type Vec2 = [number, number]

export type ChapterId =
  | 'home-origin'
  | 'iit-patna-campus'
  | 'weekend-builder-desk'
  | 'delhi-alive-streets'
  | 'hackathon-workshop-classroom'
  | 'sign-flow-accessibility-lab'
  | 'ent-distributed-compute-room'
  | 'coagent-market-news-studio'
  | 'future-horizon'

export type QualityLevel = 'low' | 'medium' | 'high'

export type AnchorKind =
  | 'spawn'
  | 'story'
  | 'interaction'
  | 'camera'
  | 'exit'
  | 'ambient'
  | 'character'

export type CollisionShape =
  | { type: 'box'; size: Vec3 }
  | { type: 'cylinder'; radius: number; height: number }
  | { type: 'capsule'; radius: number; height: number }

export interface CollisionProxy {
  id: string
  shape: CollisionShape
  position: Vec3
  rotationY?: number
  blocksMovement: boolean
  walkable?: boolean
  note?: string
}

export interface LandmarkAnchor {
  id: string
  kind: AnchorKind
  label: string
  position: Vec3
  lookAt?: Vec3
  radius: number
  priority?: number
  /** Stable keys the story engine can map to factual beats; art never asserts private facts. */
  factKeys?: string[]
}

export type AmbientMotionType = 'sway' | 'bob' | 'rotate' | 'drift' | 'pulse' | 'flicker'

export interface AmbientSpec {
  id: string
  type: AmbientMotionType
  /** Semantic target used by integrators when replacing the default wrapper. */
  targetHint: string
  amplitude: number
  speed: number
  phase?: number
  axis?: 'x' | 'y' | 'z'
  reducedMotion?: 'off' | 'reduced'
}

export interface LodProfile {
  quality: QualityLevel
  density: number
  maxScatterInstances: number
  characterDetail: 'simple' | 'standard' | 'full'
  shadow: 'off' | 'key-only' | 'full'
}

export interface DrawBudget {
  quality: QualityLevel
  estimatedCalls: number
  estimatedTriangles: number
  notes: string[]
}

export interface AssetRef {
  id: string
  url: string
  kind: 'texture' | 'manifest' | 'generated-data'
  bytesApprox: number
}

export interface EnvironmentSceneProps {
  quality: QualityLevel
  densityScale?: number
  reducedMotion?: boolean
  /** Parent integrations can disable local archetype figures when their own player/NPC system is active. */
  includeCharacters?: boolean
  /** Parent integrations can disable local light rigs when the continuous world supplies lighting. */
  includeLights?: boolean
  /** Standalone art audits render the circular island base; the continuous world can omit it. */
  includePlatform?: boolean
  /** ALive renders its illustrative route in standalone audits; the game replaces it with state-driven feedback. */
  includeRoute?: boolean
  /** Home-origin lane lamps can be driven by real game progress in the continuous world. */
  lampLit?: boolean[]
}

export interface EnvironmentDefinition {
  id: ChapterId
  title: string
  chapter: string
  intent: string
  scene: ComponentType<EnvironmentSceneProps>
  spawn: Vec3
  bounds: { radius: number; ceiling: number }
  palette: {
    ground: string
    primary: string
    secondary: string
    accent: string
  }
  collisionProxies: CollisionProxy[]
  anchors: LandmarkAnchor[]
  ambient: AmbientSpec[]
  lods: LodProfile[]
  assets: AssetRef[]
  budgets: DrawBudget[]
}

export interface ChapterMountAlignment {
  chapter: ChapterId
  /** Uniform parent scale recommended for the room diorama. */
  parentScale: number
  /** Local z coordinate of the desk/table interaction reference inside this art scene. */
  referenceLocalZ: number
  /** Parent continuous-path z position that the reference should land on. */
  targetParentZ: number
  /** Parent z translation for the scene origin: targetParentZ - parentScale * referenceLocalZ. */
  parentZOffset: number
  note: string
}

export interface RenderStats {
  calls: number
  triangles: number
  points: number
  lines: number
  frame: number
}

export const LOD_PROFILES: LodProfile[] = [
  { quality: 'low', density: 0.45, maxScatterInstances: 48, characterDetail: 'simple', shadow: 'off' },
  { quality: 'medium', density: 0.75, maxScatterInstances: 96, characterDetail: 'standard', shadow: 'key-only' },
  { quality: 'high', density: 1, maxScatterInstances: 160, characterDetail: 'full', shadow: 'full' },
]

export function lodFor(quality: QualityLevel): LodProfile {
  return LOD_PROFILES.find((lod) => lod.quality === quality) ?? LOD_PROFILES[1]
}
