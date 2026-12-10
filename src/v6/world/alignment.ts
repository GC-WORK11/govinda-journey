import type { ChapterId, ChapterMountAlignment } from './types'

export const INTERIOR_REAR_DOOR = {
  width: 1.75,
  height: 1.65,
} as const

/**
 * Recommended continuous-journey mounts. Formula:
 * parentZOffset = targetParentZ - parentScale * referenceLocalZ.
 * The uniform 0.9 scale keeps the 1.75-unit local doorway about 1.58 parent units wide.
 */
export const INTERIOR_MOUNT_ALIGNMENTS = {
  'weekend-builder-desk': {
    chapter: 'weekend-builder-desk',
    parentScale: 0.9,
    referenceLocalZ: -0.72,
    targetParentZ: -3.8,
    parentZOffset: -3.152,
    note: 'reference is the center of the main builder desk group',
  },
  'sign-flow-accessibility-lab': {
    chapter: 'sign-flow-accessibility-lab',
    parentScale: 0.9,
    referenceLocalZ: -0.75,
    targetParentZ: -3.4,
    parentZOffset: -2.725,
    note: 'reference is the center of the camera/laptop bench group',
  },
  'ent-distributed-compute-room': {
    chapter: 'ent-distributed-compute-room',
    parentScale: 0.9,
    referenceLocalZ: -0.55,
    targetParentZ: -3.5,
    parentZOffset: -3.005,
    note: 'reference is the center of the shared four-laptop table group',
  },
  'coagent-market-news-studio': {
    chapter: 'coagent-market-news-studio',
    parentScale: 0.9,
    referenceLocalZ: -0.55,
    targetParentZ: -3.6,
    parentZOffset: -3.105,
    note: 'reference is the center of the producer desk group',
  },
  'hackathon-workshop-classroom': {
    chapter: 'hackathon-workshop-classroom',
    parentScale: 0.9,
    referenceLocalZ: -1.55,
    targetParentZ: -3.6,
    parentZOffset: -2.205,
    note: 'reference is the center of the front demo/judge table group',
  },
} satisfies Partial<Record<ChapterId, ChapterMountAlignment>>

export function interiorMountAlignment(chapter: ChapterId): ChapterMountAlignment | undefined {
  return (INTERIOR_MOUNT_ALIGNMENTS as Partial<Record<ChapterId, ChapterMountAlignment>>)[chapter]
}
