import { ChapterId } from '../story/chapters'

export type Obstacle =
  | { chapter: ChapterId; kind: 'circle'; x: number; z: number; r: number }
  | { chapter: ChapterId; kind: 'box'; x: number; z: number; hx: number; hz: number }

/** Solid props only. Small pickups and signs stay walk-through so exploration never feels sticky. */
export const OBSTACLES: Obstacle[] = [
  { chapter: 'origin', kind: 'box', x: -8.3, z: -5.0, hx: 3.3, hz: 2.3 },
  { chapter: 'origin', kind: 'circle', x: 6.8, z: -4.1, r: 1.0 },
  { chapter: 'origin', kind: 'circle', x: -1.8, z: 3.4, r: 0.55 },
  { chapter: 'origin', kind: 'circle', x: -10.8, z: 7.5, r: 0.7 },
  { chapter: 'origin', kind: 'circle', x: 10.4, z: 8.0, r: 0.7 },

  { chapter: 'iit', kind: 'box', x: -6.5, z: -8.2, hx: 5.0, hz: 2.0 },
  { chapter: 'iit', kind: 'box', x: 6.5, z: -8.2, hx: 4.5, hz: 2.0 },
  { chapter: 'iit', kind: 'circle', x: 0.2, z: -5.5, r: 0.7 },
  { chapter: 'iit', kind: 'box', x: 7.3, z: 3.8, hx: 1.6, hz: 0.55 },
  { chapter: 'iit', kind: 'circle', x: -10.3, z: 5.2, r: 0.7 },
  { chapter: 'iit', kind: 'circle', x: 10.3, z: 5.4, r: 0.7 },

  { chapter: 'weekend', kind: 'box', x: 0, z: -3.5, hx: 2.0, hz: 0.78 },
  { chapter: 'weekend', kind: 'box', x: -4.49, z: -2.3, hx: 0.16, hz: 3.8 },
  { chapter: 'weekend', kind: 'box', x: 4.49, z: -2.3, hx: 0.16, hz: 3.8 },
  { chapter: 'weekend', kind: 'box', x: -3.01, z: -5.96, hx: 1.61, hz: 0.16 },
  { chapter: 'weekend', kind: 'box', x: 3.01, z: -5.96, hx: 1.61, hz: 0.16 },
  { chapter: 'weekend', kind: 'circle', x: -6.9, z: -1.8, r: 0.75 },
  { chapter: 'weekend', kind: 'circle', x: 6.6, z: -1.9, r: 0.75 },
  { chapter: 'weekend', kind: 'circle', x: -3.8, z: 5.8, r: 0.5 },
  { chapter: 'weekend', kind: 'circle', x: 10.4, z: 7.0, r: 0.7 },
  { chapter: 'weekend', kind: 'circle', x: -10.3, z: 6.5, r: 0.7 },

  { chapter: 'alive', kind: 'box', x: -8.7, z: -5.2, hx: 3.5, hz: 2.3 },
  { chapter: 'alive', kind: 'box', x: 8.7, z: -5.0, hx: 3.3, hz: 2.2 },
  { chapter: 'alive', kind: 'circle', x: -7.2, z: 2.8, r: 0.45 },
  { chapter: 'alive', kind: 'circle', x: 0.5, z: -6.8, r: 0.45 },
  { chapter: 'alive', kind: 'circle', x: 7.5, z: 3.4, r: 0.45 },
  { chapter: 'alive', kind: 'circle', x: 2.8, z: 5.7, r: 0.55 },

  { chapter: 'signflow', kind: 'box', x: 0.2, z: -3.55, hx: 2.0, hz: 0.78 },
  { chapter: 'signflow', kind: 'box', x: -4.59, z: -2.3, hx: 0.16, hz: 3.71 },
  { chapter: 'signflow', kind: 'box', x: 4.59, z: -2.3, hx: 0.16, hz: 3.71 },
  { chapter: 'signflow', kind: 'box', x: -3.05, z: -5.9, hx: 1.65, hz: 0.16 },
  { chapter: 'signflow', kind: 'box', x: 3.05, z: -5.9, hx: 1.65, hz: 0.16 },
  { chapter: 'signflow', kind: 'circle', x: -6.8, z: 0.8, r: 0.65 },
  { chapter: 'signflow', kind: 'circle', x: 6.8, z: 0.6, r: 0.65 },
  { chapter: 'signflow', kind: 'circle', x: -9.8, z: 6.4, r: 0.7 },
  { chapter: 'signflow', kind: 'circle', x: 9.7, z: 6.2, r: 0.7 },

  { chapter: 'ent', kind: 'box', x: 0.1, z: -3.5, hx: 2.15, hz: 1.18 },
  { chapter: 'ent', kind: 'box', x: -4.79, z: -2.55, hx: 0.16, hz: 4.0 },
  { chapter: 'ent', kind: 'box', x: 4.79, z: -2.55, hx: 0.16, hz: 4.0 },
  { chapter: 'ent', kind: 'box', x: -3.19, z: -6.43, hx: 1.74, hz: 0.16 },
  { chapter: 'ent', kind: 'box', x: 3.19, z: -6.43, hx: 1.74, hz: 0.16 },
  { chapter: 'ent', kind: 'circle', x: -7.1, z: 0.2, r: 0.75 },
  { chapter: 'ent', kind: 'circle', x: 7.0, z: 0.4, r: 0.75 },
  { chapter: 'ent', kind: 'circle', x: -8.4, z: 5.8, r: 0.85 },
  { chapter: 'ent', kind: 'circle', x: 8.3, z: 5.7, r: 0.85 },

  { chapter: 'coagent', kind: 'box', x: 0.1, z: -3.6, hx: 2.05, hz: 0.86 },
  { chapter: 'coagent', kind: 'box', x: -4.96, z: -2.65, hx: 0.16, hz: 4.08 },
  { chapter: 'coagent', kind: 'box', x: 4.96, z: -2.65, hx: 0.16, hz: 4.08 },
  { chapter: 'coagent', kind: 'box', x: -3.32, z: -6.59, hx: 1.79, hz: 0.16 },
  { chapter: 'coagent', kind: 'box', x: 3.32, z: -6.59, hx: 1.79, hz: 0.16 },
  { chapter: 'coagent', kind: 'circle', x: -6.7, z: 0.6, r: 0.75 },
  { chapter: 'coagent', kind: 'circle', x: 6.9, z: 0.4, r: 0.75 },

  { chapter: 'workshop', kind: 'box', x: -1.4, z: -3.08, hx: 0.57, hz: 0.43 },
  { chapter: 'workshop', kind: 'box', x: 1.4, z: -3.08, hx: 0.57, hz: 0.43 },
  { chapter: 'workshop', kind: 'box', x: -1.89, z: -1.8, hx: 0.78, hz: 0.78 },
  { chapter: 'workshop', kind: 'box', x: 1.89, z: -1.8, hx: 0.78, hz: 0.78 },
  { chapter: 'workshop', kind: 'box', x: -1.89, z: -0.13, hx: 0.78, hz: 0.78 },
  { chapter: 'workshop', kind: 'box', x: 1.89, z: -0.13, hx: 0.78, hz: 0.78 },
  { chapter: 'workshop', kind: 'box', x: -4.23, z: -1.43, hx: 0.16, hz: 3.43 },
  { chapter: 'workshop', kind: 'box', x: 4.23, z: -1.43, hx: 0.16, hz: 3.43 },
  { chapter: 'workshop', kind: 'box', x: -2.8, z: -4.76, hx: 1.54, hz: 0.16 },
  { chapter: 'workshop', kind: 'box', x: 2.8, z: -4.76, hx: 1.54, hz: 0.16 },
  { chapter: 'workshop', kind: 'box', x: -0.95, z: -12.53, hx: 0.16, hz: 0.18 },
  { chapter: 'workshop', kind: 'box', x: 0.95, z: -12.53, hx: 0.16, hz: 0.18 },
  { chapter: 'workshop', kind: 'circle', x: -6.8, z: 1.0, r: 0.7 },
  { chapter: 'workshop', kind: 'circle', x: 6.8, z: 0.7, r: 0.7 },
  { chapter: 'workshop', kind: 'circle', x: -9.8, z: 6.4, r: 0.7 },
  { chapter: 'workshop', kind: 'circle', x: 9.7, z: 6.2, r: 0.7 },
]
