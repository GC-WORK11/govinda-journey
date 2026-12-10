import HomeOrigin from '../art/environments/HomeOrigin'
import IitPatnaCampus from '../art/environments/IitPatnaCampus'
import WeekendBuilderDesk from '../art/environments/WeekendBuilderDesk'
import DelhiAliveStreets from '../art/environments/DelhiAliveStreets'
import HackathonClassroom from '../art/environments/HackathonClassroom'
import SignFlowLab from '../art/environments/SignFlowLab'
import EntComputeRoom from '../art/environments/EntComputeRoom'
import CoAgentStudio from '../art/environments/CoAgentStudio'
import FutureHorizon from '../art/environments/FutureHorizon'
import {
  LOD_PROFILES,
  type AmbientSpec,
  type AssetRef,
  type CollisionProxy,
  type DrawBudget,
  type EnvironmentDefinition,
  type LandmarkAnchor,
  type Vec3,
} from './types'

const box = (id: string, position: Vec3, size: Vec3, note?: string, rotationY = 0): CollisionProxy => ({
  id,
  shape: { type: 'box', size },
  position,
  rotationY,
  blocksMovement: true,
  note,
})

const cylinder = (id: string, position: Vec3, radius: number, height: number, note?: string): CollisionProxy => ({
  id,
  shape: { type: 'cylinder', radius, height },
  position,
  blocksMovement: true,
  note,
})

const walkable = (id: string, position: Vec3, size: Vec3, note?: string): CollisionProxy => ({
  id,
  shape: { type: 'box', size },
  position,
  blocksMovement: false,
  walkable: true,
  note,
})

const anchor = (id: string, kind: LandmarkAnchor['kind'], label: string, position: Vec3, radius = 0.9, lookAt?: Vec3, factKeys?: string[], priority = 0): LandmarkAnchor => ({
  id,
  kind,
  label,
  position,
  lookAt,
  radius,
  factKeys,
  priority,
})

const ambient = (id: string, type: AmbientSpec['type'], targetHint: string, amplitude: number, speed: number): AmbientSpec => ({
  id,
  type,
  targetHint,
  amplitude,
  speed,
  reducedMotion: 'off',
})

const textureAssets: AssetRef[] = [
  { id: 'paper-grain', url: '/v6-assets/textures/paper-grain.svg', kind: 'texture', bytesApprox: 7314 },
  { id: 'clay-speckle', url: '/v6-assets/textures/clay-speckle.svg', kind: 'texture', bytesApprox: 8578 },
  { id: 'manifest', url: '/v6-assets/v6-asset-manifest.json', kind: 'manifest', bytesApprox: 607 },
]

const hazeAsset: AssetRef = { id: 'haze-soft', url: '/v6-assets/textures/haze-soft.svg', kind: 'texture', bytesApprox: 4584 }

const budgets = (high: number, medium: number, low: number, triangles: number, notes: string[]): DrawBudget[] => [
  { quality: 'high', estimatedCalls: high, estimatedTriangles: triangles, notes },
  { quality: 'medium', estimatedCalls: medium, estimatedTriangles: Math.round(triangles * 0.72), notes },
  { quality: 'low', estimatedCalls: low, estimatedTriangles: Math.round(triangles * 0.48), notes },
]

const outdoorAmbient: AmbientSpec[] = [
  ambient('lamp-flicker', 'flicker', 'warm lamp heads', 0.02, 1.8),
  ambient('paper-drift', 'drift', 'small moving paper/cloud pieces', 0.15, 0.25),
]

export const CHAPTERS: Record<EnvironmentDefinition['id'], EnvironmentDefinition> = {
  'home-origin': {
    id: 'home-origin',
    title: 'The first threshold',
    chapter: 'Home / origin',
    intent: 'A warm public origin space: threshold, study corner and the road outward, without inventing private family facts.',
    scene: HomeOrigin,
    spawn: [0, 0.08, 3.75],
    bounds: { radius: 5.4, ceiling: 3.4 },
    palette: { ground: '#8fb36b', primary: '#f3e9da', secondary: '#d9825b', accent: '#eec978' },
    collisionProxies: [
      walkable('courtyard-floor', [0, -0.02, 0], [9.6, 0.08, 9.6], 'platform top'),
      box('home-facade', [0, 0.78, -1.9], [2.2, 1.55, 0.36], 'threshold facade'),
      box('study-desk', [-1.7, 0.35, -0.7], [1.35, 0.7, 0.72], 'study desk', 0.58),
      cylinder('tree-east', [2.15, 0.7, -1.2], 0.34, 1.4, 'tree canopy/trunk'),
      cylinder('tree-west', [-2.45, 0.55, 1.25], 0.3, 1.1, 'tree canopy/trunk'),
      box('planter', [1.85, 0.18, 0.95], [0.85, 0.36, 0.42], 'courtyard planter', -0.45),
    ],
    anchors: [
      anchor('spawn-road', 'spawn', 'Arrive from the road', [0, 0.08, 3.75], 0.7, [0, 0.8, -1.8], undefined, 10),
      anchor('threshold', 'story', 'The first threshold', [0, 0.08, -0.75], 1.0, [0, 0.85, -1.9], ['origin.threshold'], 9),
      anchor('study-corner', 'interaction', 'First notes and laptop', [-1.25, 0.08, -0.15], 0.9, [-1.7, 0.8, -0.7], ['origin.study'], 8),
      anchor('road-out', 'exit', 'The road outward', [0.45, 0.08, 3.0], 1.1, [0.4, 0.2, 4.5], ['journey.forward', 'origin.path'], 8),
      anchor('courtyard-lamp', 'ambient', 'Evening courtyard lamp', [-1.2, 0.08, 2.6], 0.65, [-1.2, 1.2, 2.6]),
    ],
    ambient: [...outdoorAmbient, ambient('desk-lamp', 'flicker', 'small study lamp', 0.018, 1.8)],
    lods: LOD_PROFILES,
    assets: textureAssets,
    budgets: budgets(74, 61, 46, 48000, [
      'ground scatter is one merged mesh; grass is one instanced mesh',
      'character omitted on low quality; path stones remain instanced',
      'hero facade/desk pieces are reused cached materials',
    ]),
  },

  'iit-patna-campus': {
    id: 'iit-patna-campus',
    title: 'Campus court',
    chapter: 'IIT Patna',
    intent: 'A walkable campus court with brick academic edge, tree line, lamps and student archetypes.',
    scene: IitPatnaCampus,
    spawn: [0, 0.08, 3.9],
    bounds: { radius: 5.5, ceiling: 3.8 },
    palette: { ground: '#a7bd80', primary: '#b5654a', secondary: '#8fb36b', accent: '#8fc1c9' },
    collisionProxies: [
      walkable('campus-court-floor', [0, -0.02, 0], [9.8, 0.08, 9.8], 'platform top'),
      box('academic-block', [0, 0.78, -2.55], [4.4, 1.55, 0.44], 'brick academic edge'),
      box('bench-west', [-1.45, 0.13, 0.2], [1.2, 0.26, 0.68], 'stone bench', 0.35),
      box('bench-east', [1.5, 0.13, 0.75], [1.2, 0.26, 0.68], 'stone bench', -0.35),
      box('campus-gate-west', [-0.82, 0.825, 3.35], [0.22, 1.65, 0.26], 'entrance gate pillar'),
      box('campus-gate-east', [0.82, 0.825, 3.35], [0.22, 1.65, 0.26], 'entrance gate pillar'),
      cylinder('tree-west', [-2.7, 0.8, -0.75], 0.38, 1.7),
      cylinder('tree-east', [2.65, 0.72, -0.65], 0.35, 1.55),
    ],
    anchors: [
      anchor('spawn-campus-gate', 'spawn', 'Enter the campus court', [0, 0.08, 3.9], 0.7, [0, 1.0, -2.5], undefined, 10),
      anchor('academic-block', 'story', 'Brick academic edge', [0, 0.08, -1.45], 1.1, [0, 1.0, -2.55], ['education.iit-patna', 'campus.buildings'], 9),
      anchor('tree-walk', 'story', 'Tree-lined walk', [-1.6, 0.08, 1.45], 1.0, [-2.6, 1.2, -0.7], ['campus.walk'], 7),
      anchor('bench-circle', 'interaction', 'Court benches', [1.05, 0.08, 0.65], 0.9, [1.5, 0.5, 0.75], ['campus.students'], 6),
      anchor('exit-next-chapter', 'exit', 'Toward the weekend desk', [0, 0.08, 3.35], 0.9, [0, 0.3, 4.5]),
    ],
    ambient: outdoorAmbient,
    lods: LOD_PROFILES,
    assets: textureAssets,
    budgets: budgets(82, 66, 50, 38000, [
      'window grid is one instanced draw call',
      'scatter and tufts are merged/instanced rather than individual meshes',
      'two hero trees and limited character count preserve frame time',
    ]),
  },

  'weekend-builder-desk': {
    id: 'weekend-builder-desk',
    title: 'Weekend builder desk',
    chapter: 'Weekend builds',
    intent: 'A compact interior cockpit for the weekend web products: desk, launch cards, notes, keyboard and morning window.',
    scene: WeekendBuilderDesk,
    spawn: [0, 0.04, 2.15],
    bounds: { radius: 3.4, ceiling: 2.7 },
    palette: { ground: '#e8d6b8', primary: '#c99c6e', secondary: '#536e78', accent: '#d9825b' },
    collisionProxies: [
      walkable('room-floor', [0, -0.02, 0], [5.6, 0.06, 4.6], 'tile floor'),
      box('back-wall-west', [-1.84, 1.17, -2.22], [1.93, 2.35, 0.18], 'rear wall left of doorway'),
      box('back-wall-east', [1.84, 1.17, -2.22], [1.93, 2.35, 0.18], 'rear wall right of doorway'),
      box('back-wall-lintel', [0, 2.0, -2.22], [1.75, 0.7, 0.18], 'rear wall above doorway'),
      walkable('rear-doorway-open', [0, 0.825, -2.22], [1.75, 1.65, 0.24], 'open centered rear doorway'),
      box('left-wall', [-2.72, 1.17, 0], [0.18, 2.35, 4.6], 'room boundary'),
      box('right-wall', [2.72, 1.17, 0], [0.18, 2.35, 4.6], 'room boundary'),
      box('builder-desk', [0, 0.36, -0.72], [2.25, 0.75, 0.92], 'main desk'),
      box('desk-chair', [0, 0.35, 0.16], [0.6, 0.7, 0.55], 'chair'),
      cylinder('desk-plant', [2.05, 0.34, 1.35], 0.22, 0.75, 'small floor plant'),
    ],
    anchors: [
      anchor('spawn-room-door', 'spawn', 'Step into the workroom', [0, 0.04, 2.15], 0.65, [0, 0.8, -0.7], undefined, 10),
      anchor('main-desk', 'interaction', 'The weekend desk', [0, 0.04, 0.25], 1.0, [0, 0.8, -0.72], ['projects.weekend-builds'], 10),
      anchor('product-wall', 'story', 'Four small product cards', [0, 0.04, -1.0], 1.1, [0, 1.9, -2.1], ['projects.weekend-builds'], 9),
      anchor('ceo-hunt-card', 'interaction', 'CEO Hunt card', [-0.78, 0.04, -0.95], 0.48, [-0.78, 1.9, -2.1], ['projects.ceo-hunt'], 7),
      anchor('flow-pitch-card', 'interaction', 'Flow Pitch card', [-0.26, 0.04, -0.95], 0.48, [-0.26, 1.9, -2.1], ['projects.flow-pitch'], 7),
      anchor('delegators-workbench-card', 'interaction', 'Delegators Workbench card', [0.26, 0.04, -0.95], 0.48, [0.26, 1.9, -2.1], ['projects.delegators-workbench'], 7),
      anchor('doorway-ide-card', 'interaction', 'Doorway IDE card', [0.78, 0.04, -0.95], 0.48, [0.78, 1.9, -2.1], ['projects.doorway-ide'], 7),
      anchor('notice-board', 'interaction', 'Next small steps', [-1.35, 0.04, -1.2], 0.9, [-1.55, 1.3, -2.1], ['builder.process'], 7),
      anchor('morning-window', 'ambient', 'Morning window', [1.4, 0.04, -1.1], 0.8, [1.55, 1.35, -2.1]),
      anchor('rear-doorway', 'exit', 'Rear doorway to the path', [0, 0.04, -1.82], 0.72, [0, 0.9, -3.2], undefined, 8),
    ],
    ambient: [ambient('desk-lamp-pool', 'flicker', 'desk lamp shade', 0.018, 1.8)],
    lods: LOD_PROFILES,
    assets: textureAssets,
    budgets: budgets(91, 73, 55, 43000, [
      'tile floor and keyboard keys are each one instanced mesh',
      'product cards share cached clay materials',
      'wall/floor shell is seven large meshes total',
    ]),
  },

  'delhi-alive-streets': {
    id: 'delhi-alive-streets',
    title: 'Street-level air',
    chapter: 'Delhi / ALive',
    intent: 'A tactile Delhi street miniature with sensor posts, translucent haze and a lower-smoke route ribbon.',
    scene: DelhiAliveStreets,
    spawn: [0, 0.08, 3.75],
    bounds: { radius: 5.55, ceiling: 3.8 },
    palette: { ground: '#c9bfb0', primary: '#ddd5c6', secondary: '#78a9ad', accent: '#eec978' },
    collisionProxies: [
      walkable('street-floor', [0, -0.02, 0], [9.9, 0.08, 9.9], 'platform top'),
      walkable('street-center', [0, 0.04, 0], [1.35, 0.08, 5.2], 'walkable street bed'),
      box('west-facades', [-2.35, 0.75, 0], [0.5, 1.5, 3.8], 'street facade row'),
      box('east-facades', [2.35, 0.75, 0], [0.5, 1.5, 3.8], 'street facade row'),
      cylinder('sensor-west-a', [-0.9, 0.5, -1.45], 0.16, 1.0, 'sensor post'),
      cylinder('sensor-east', [0.95, 0.52, -0.25], 0.16, 1.05, 'sensor post'),
      cylinder('sensor-west-b', [-0.95, 0.56, 1.1], 0.16, 1.1, 'sensor post'),
    ],
    anchors: [
      anchor('spawn-street-end', 'spawn', 'Enter the street', [0, 0.08, 3.75], 0.75, [0, 1.0, -1.5], undefined, 10),
      anchor('first-sensor', 'interaction', 'Street sensor post', [-0.55, 0.08, -1.15], 0.8, [-0.9, 1.0, -1.45], ['alive.sensors'], 9),
      anchor('clean-route', 'story', 'A lower-smoke route', [0.15, 0.08, 0.1], 1.2, [0.2, 0.3, -0.3], ['alive.routing'], 9),
      anchor('street-haze', 'ambient', 'Layered street air', [-0.35, 0.08, 0.7], 0.9, [0, 1.0, 0.3], ['alive.street-haze'], 6),
      anchor('alive-sign', 'story', 'ALive street sign', [0, 0.08, -1.85], 0.9, [0, 1.55, -2.35], ['projects.alive'], 8),
      anchor('street-exit', 'exit', 'Leave the street', [0.25, 0.08, -2.55], 0.8, [0.2, 0.4, -3.4]),
    ],
    ambient: [ambient('alive-air-motes', 'drift', 'air particulate field', 0.12, 0.18), ambient('alive-sensor-pulse', 'pulse', 'sensor heads', 0.018, 1.4)],
    lods: LOD_PROFILES,
    assets: [...textureAssets, hazeAsset],
    budgets: budgets(86, 68, 51, 63000, [
      'facade windows and air motes are instanced',
      'haze is at most two transparent planes on medium/high and omitted on low',
      'street facades reuse a three-house module mirrored across the road',
    ]),
  },

  'hackathon-workshop-classroom': {
    id: 'hackathon-workshop-classroom',
    title: 'Hackathon classroom',
    chapter: 'Hackathon / workshop',
    intent: 'A warm classroom where teaching, building and judging overlap: tables, laptops, board, sticky notes and archetype participants.',
    scene: HackathonClassroom,
    spawn: [0, 0.04, 2.25],
    bounds: { radius: 3.65, ceiling: 2.8 },
    palette: { ground: '#e8d6b8', primary: '#d9e4df', secondary: '#a87a52', accent: '#eec978' },
    collisionProxies: [
      walkable('classroom-floor', [0, -0.02, 0], [6.2, 0.06, 4.9], 'tile floor'),
      box('back-wall-west', [-1.99, 1.22, -2.38], [2.23, 2.45, 0.18], 'rear wall left of doorway'),
      box('back-wall-east', [1.99, 1.22, -2.38], [2.23, 2.45, 0.18], 'rear wall right of doorway'),
      box('back-wall-lintel', [0, 2.05, -2.38], [1.75, 0.8, 0.18], 'rear wall above doorway'),
      walkable('rear-doorway-open', [0, 0.825, -2.38], [1.75, 1.65, 0.24], 'open centered rear doorway'),
      box('left-wall', [-3.02, 1.22, 0], [0.18, 2.45, 4.9]),
      box('right-wall', [3.02, 1.22, 0], [0.18, 2.45, 4.9]),
      box('front-table', [0, 0.35, -1.55], [1.8, 0.72, 0.62], 'judge table'),
      box('worktables-row-a', [0, 0.35, -0.55], [4.0, 0.72, 0.68], 'student tables'),
      box('worktables-row-b', [0, 0.35, 0.65], [4.0, 0.72, 0.68], 'student tables'),
    ],
    anchors: [
      anchor('spawn-classroom-door', 'spawn', 'Enter the classroom', [0, 0.04, 2.25], 0.7, [0, 1.2, -1.7], undefined, 10),
      anchor('workshop-board', 'story', 'Build, test, explain', [0, 0.04, -1.25], 1.0, [0, 2.02, -2.25], ['workshop.teaching'], 9),
      anchor('student-table', 'interaction', 'A working table', [-0.9, 0.04, 0.2], 0.95, [-1.35, 0.75, -0.55], ['hackathon.teams'], 8),
      anchor('judge-table', 'interaction', 'Demo table', [0.65, 0.04, -1.0], 0.85, [0, 0.8, -1.55], ['hackathon.demo'], 8),
      anchor('sticky-wall', 'ambient', 'Idea wall', [2.2, 0.04, -0.45], 0.8, [2.95, 1.3, -0.65]),
      anchor('rear-doorway', 'exit', 'Rear doorway to the path', [0, 0.04, -1.92], 0.72, [0, 0.9, -3.35], undefined, 8),
    ],
    ambient: [ambient('paper-plane-loop', 'drift', 'paper airplane', 0.26, 0.4)],
    lods: LOD_PROFILES,
    assets: textureAssets,
    budgets: budgets(112, 88, 64, 46000, [
      'floor marks and cups are instanced',
      'character count drops from four to three on low; tables reuse shared assemblies',
      'highest cost is deliberate: this is the most populated chapter',
    ]),
  },

  'sign-flow-accessibility-lab': {
    id: 'sign-flow-accessibility-lab',
    title: 'Sign-Flow lab',
    chapter: 'Accessibility / input',
    intent: 'A camera-and-laptop accessibility lab with a sculptural clay hand, 21 landmark beads and custom gesture cards.',
    scene: SignFlowLab,
    spawn: [0, 0.04, 2.15],
    bounds: { radius: 3.45, ceiling: 2.75 },
    palette: { ground: '#e8d6b8', primary: '#8aa9bd', secondary: '#fbf6ee', accent: '#eec978' },
    collisionProxies: [
      walkable('lab-floor', [0, -0.02, 0], [5.7, 0.06, 4.5], 'tile floor'),
      box('back-wall-west', [-1.86, 1.17, -2.18], [1.98, 2.35, 0.18], 'rear wall left of doorway'),
      box('back-wall-east', [1.86, 1.17, -2.18], [1.98, 2.35, 0.18], 'rear wall right of doorway'),
      box('back-wall-lintel', [0, 2.0, -2.18], [1.75, 0.7, 0.18], 'rear wall above doorway'),
      walkable('rear-doorway-open', [0, 0.825, -2.18], [1.75, 1.65, 0.24], 'open centered rear doorway'),
      box('left-wall', [-2.78, 1.17, 0], [0.18, 2.35, 4.5]),
      box('right-wall', [2.78, 1.17, 0], [0.18, 2.35, 4.5]),
      box('lab-bench', [0, 0.36, -0.75], [2.35, 0.75, 0.9], 'main bench'),
      cylinder('hand-sculpture', [0.55, 0.85, 0.55], 0.45, 1.5, 'hand landmark sculpture'),
    ],
    anchors: [
      anchor('spawn-lab-door', 'spawn', 'Enter the accessibility lab', [0, 0.04, 2.15], 0.7, [0, 0.9, -0.5], undefined, 10),
      anchor('camera-rig', 'interaction', 'Phone camera rig', [0.45, 0.04, -0.25], 0.85, [0.62, 1.0, -0.77], ['signflow.camera'], 9),
      anchor('hand-landmarks', 'story', '21 hand landmark points', [0.0, 0.04, 0.95], 1.05, [0.55, 1.1, 0.55], ['signflow.twenty-one-points'], 10),
      anchor('gesture-cards', 'interaction', 'Custom gesture cards', [1.1, 0.04, -1.2], 0.85, [1.75, 1.24, -2.05], ['signflow.custom-signs'], 8),
      anchor('signflow-board', 'story', 'Teach your own signs', [-1.1, 0.04, -1.1], 0.9, [-1.6, 1.28, -2.05], ['projects.signflow'], 8),
      anchor('rear-doorway', 'exit', 'Rear doorway to the path', [0, 0.04, -1.8], 0.72, [0, 0.9, -3.15], undefined, 8),
    ],
    ambient: [ambient('landmark-scan', 'pulse', 'hand landmark beads', 0.025, 1.8)],
    lods: LOD_PROFILES,
    assets: textureAssets,
    budgets: budgets(94, 74, 56, 39000, [
      'all 21 landmark beads are one instanced mesh',
      'hand is a sculptural assembly rather than a skinned mesh',
      'floor is instanced tiles and walls are three large meshes',
    ]),
  },

  'ent-distributed-compute-room': {
    id: 'ent-distributed-compute-room',
    title: 'Shared weight',
    chapter: 'Ent / distributed compute',
    intent: 'Four ordinary laptops around one table share visible model shards through warm clay cable paths.',
    scene: EntComputeRoom,
    spawn: [0, 0.04, 2.15],
    bounds: { radius: 3.5, ceiling: 2.8 },
    palette: { ground: '#e8d6b8', primary: '#c47d55', secondary: '#536e78', accent: '#caa66b' },
    collisionProxies: [
      walkable('compute-room-floor', [0, -0.02, 0], [5.8, 0.06, 4.7], 'tile floor'),
      box('back-wall-west', [-1.89, 1.2, -2.28], [2.03, 2.4, 0.18], 'rear wall left of doorway'),
      box('back-wall-east', [1.89, 1.2, -2.28], [2.03, 2.4, 0.18], 'rear wall right of doorway'),
      box('back-wall-lintel', [0, 2.025, -2.28], [1.75, 0.75, 0.18], 'rear wall above doorway'),
      walkable('rear-doorway-open', [0, 0.825, -2.28], [1.75, 1.65, 0.24], 'open centered rear doorway'),
      box('left-wall', [-2.82, 1.2, 0], [0.18, 2.4, 4.7]),
      box('right-wall', [2.82, 1.2, 0], [0.18, 2.4, 4.7]),
      box('compute-table', [0, 0.36, -0.55], [2.3, 0.75, 1.45], 'central shared table'),
      box('equipment-shelf', [2.45, 0.8, -0.8], [0.45, 1.6, 1.6], 'equipment shelf'),
    ],
    anchors: [
      anchor('spawn-compute-room', 'spawn', 'Enter the compute room', [0, 0.04, 2.15], 0.7, [0, 0.8, -0.55], undefined, 10),
      anchor('four-laptops', 'story', 'Four ordinary laptops', [0, 0.04, 0.4], 1.1, [0, 0.82, -0.55], ['ent.four-laptops'], 10),
      anchor('shard-stack', 'interaction', 'Shared model shards', [0, 0.04, -0.15], 0.9, [0, 1.0, -0.92], ['ent.shards'], 9),
      anchor('memory-wall', 'story', 'Memory routing wall', [-1.25, 0.04, -1.15], 0.95, [-1.95, 1.1, -2.1], ['ent.memory-routing'], 8),
      anchor('cable-exit', 'ambient', 'Cables leaving the table', [1.25, 0.04, -1.0], 0.8, [1.8, 0.35, -1.35], ['ent.network'], 6),
      anchor('rear-doorway', 'exit', 'Rear doorway to the path', [0, 0.04, -1.86], 0.72, [0, 0.9, -3.25], undefined, 8),
    ],
    ambient: [ambient('ent-shard-pulse', 'pulse', 'active model shard stack', 0.02, 1.1)],
    lods: LOD_PROFILES,
    assets: textureAssets,
    budgets: budgets(101, 78, 58, 54000, [
      'model shards and gauge ticks are each one instanced mesh',
      'laptops share geometry/material assemblies with only color variation',
      'cable web uses merged tube curves rather than segmented meshes',
    ]),
  },

  'coagent-market-news-studio': {
    id: 'coagent-market-news-studio',
    title: 'Market desk studio',
    chapter: 'Co-Agent / market intelligence',
    intent: 'A tactile editorial studio where source cards, draft paper, automation monitor and studio light converge at a producer desk.',
    scene: CoAgentStudio,
    spawn: [0, 0.04, 2.2],
    bounds: { radius: 3.6, ceiling: 2.85 },
    palette: { ground: '#e8d6b8', primary: '#8fa883', secondary: '#d9e4df', accent: '#d9825b' },
    collisionProxies: [
      walkable('studio-floor', [0, -0.02, 0], [6.0, 0.06, 4.8], 'tile floor'),
      box('back-wall-west', [-1.94, 1.22, -2.32], [2.13, 2.45, 0.18], 'rear wall left of doorway'),
      box('back-wall-east', [1.94, 1.22, -2.32], [2.13, 2.45, 0.18], 'rear wall right of doorway'),
      box('back-wall-lintel', [0, 2.05, -2.32], [1.75, 0.8, 0.18], 'rear wall above doorway'),
      walkable('rear-doorway-open', [0, 0.825, -2.32], [1.75, 1.65, 0.24], 'open centered rear doorway'),
      box('left-wall', [-2.92, 1.22, 0], [0.18, 2.45, 4.8]),
      box('right-wall', [2.92, 1.22, 0], [0.18, 2.45, 4.8]),
      box('producer-desk', [0, 0.36, -0.55], [2.25, 0.75, 0.95], 'central desk'),
      box('automation-monitor', [1.65, 0.82, -0.82], [0.82, 0.65, 0.18], 'side monitor', -0.3),
      cylinder('studio-light-stand', [-1.8, 0.6, 0.75], 0.18, 1.2, 'studio lamp'),
    ],
    anchors: [
      anchor('spawn-studio-door', 'spawn', 'Enter the market studio', [0, 0.04, 2.2], 0.7, [0, 1.0, -0.7], undefined, 10),
      anchor('source-wall', 'story', 'Source cards on the wall', [-0.55, 0.04, -1.15], 1.1, [-1.55, 1.35, -2.05], ['coagent.sources'], 9),
      anchor('producer-desk', 'interaction', 'Draft at the producer desk', [0, 0.04, 0.1], 1.0, [0, 0.82, -0.55], ['coagent.drafting'], 10),
      anchor('automation-monitor', 'interaction', 'Automation monitor', [1.25, 0.04, -0.35], 0.85, [1.65, 0.85, -0.82], ['coagent.automation'], 8),
      anchor('studio-light', 'ambient', 'Studio lamp', [-1.3, 0.04, 0.75], 0.75, [-1.8, 1.1, 0.75]),
      anchor('rear-doorway', 'exit', 'Rear doorway to the path', [0, 0.04, -1.9], 0.72, [0, 0.9, -3.3], undefined, 8),
    ],
    ambient: [ambient('editorial-ticker-drift', 'drift', 'source ticker blocks', 0.04, 0.32)],
    lods: LOD_PROFILES,
    assets: textureAssets,
    budgets: budgets(96, 76, 57, 34000, [
      'source cards and ticker blocks are instanced in two draw calls',
      'studio uses three wall meshes plus one instanced tile floor',
      'editorial cables are merged tube curves',
    ]),
  },

  'future-horizon': {
    id: 'future-horizon',
    title: 'Open horizon',
    chapter: 'Future',
    intent: 'An open gate, unfinished stepping stones, sunrise rings and paper clouds. Hopeful without claiming a specific future.',
    scene: FutureHorizon,
    spawn: [0, 0.08, 3.85],
    bounds: { radius: 5.6, ceiling: 4.2 },
    palette: { ground: '#a7bd80', primary: '#eec978', secondary: '#e5b7a7', accent: '#fbf6ee' },
    collisionProxies: [
      walkable('horizon-floor', [0, -0.02, 0], [10, 0.08, 10], 'platform top'),
      cylinder('gate-west-post', [-0.68, 0.86, -2.25], 0.18, 1.75, 'open gate post'),
      cylinder('gate-east-post', [0.68, 0.86, -2.25], 0.18, 1.75, 'open gate post'),
      box('gate-lintel', [0, 1.76, -2.25], [1.65, 0.25, 0.35], 'gate lintel'),
      cylinder('tree-west', [-2.2, 0.62, -1.0], 0.32, 1.25),
      cylinder('tree-east', [2.35, 0.72, -0.55], 0.35, 1.45),
    ],
    anchors: [
      anchor('spawn-horizon-path', 'spawn', 'Start on the open path', [0, 0.08, 3.85], 0.75, [0, 1.1, -2.3], undefined, 10),
      anchor('open-gate', 'story', 'An open gate', [0, 0.08, -1.55], 1.1, [0, 1.15, -2.25], ['future.open-path'], 10),
      anchor('unfinished-stones', 'interaction', 'Unfinished stepping stones', [0, 0.08, -2.55], 1.0, [0, 0.5, -3.2], ['future.unfinished'], 8),
      anchor('sunrise-rings', 'camera', 'Sunrise horizon rings', [0, 0.08, -1.1], 1.2, [0, 1.35, -3.15], ['future.horizon'], 7),
      anchor('what-next-sign', 'story', 'What next?', [-0.8, 0.08, -1.0], 0.85, [-1.15, 0.92, -1.55], ['future.question'], 8),
    ],
    ambient: [ambient('horizon-clouds', 'drift', 'paper clouds', 0.18, 0.12), ambient('horizon-fireflies', 'bob', 'horizon motes', 0.08, 0.65)],
    lods: LOD_PROFILES,
    assets: textureAssets,
    budgets: budgets(78, 62, 45, 65000, [
      'clouds and fireflies are instanced even though grouped under ambient drift',
      'sunrise rings share transparent cached materials',
      'low quality omits fireflies and reduces path/cloud density',
    ]),
  },
}

export const CHAPTER_ORDER = Object.keys(CHAPTERS) as EnvironmentDefinition['id'][]

export function chapterDefinition(id: EnvironmentDefinition['id']) {
  return CHAPTERS[id]
}
