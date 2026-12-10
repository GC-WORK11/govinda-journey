import { useMemo } from 'react'
import { V6C } from '../palette'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayPlaque, ClaySphere, Desk, PaperSheet, RearDoorwayWall } from '../primitives'
import { NoticeBoard, StickyNotes, TileFloor } from '../props'
import { ClayCharacter, CHARACTER_SKINS } from '../characters'
import { InstancedBoxes, InstancedCylinders, type InstanceTransform } from '../instancing'
import type { EnvironmentSceneProps } from '../../world/types'

/** Hackathon/workshop classroom: teaching, building and judging in one warm tactile room. */
export default function HackathonClassroom({ quality, reducedMotion = false, includeCharacters = true, includeLights = true }: EnvironmentSceneProps) {
  const cups = useMemo(
    () =>
      Array.from({ length: quality === 'low' ? 4 : 8 }, (_, i) => ({
        position: [-1.55 + (i % 4) * 0.85, 0.79, -0.15 + Math.floor(i / 4) * 0.75] as [number, number, number],
        scale: [0.055, 0.09, 0.055] as [number, number, number],
        color: i % 2 ? V6C.paper : V6C.terracotta,
      })),
    [quality],
  )
  const floorMarks = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        position: [-2.1 + (i % 6) * 0.82, 0.014, -1.25 + Math.floor(i / 6) * 0.86] as [number, number, number],
        scale: [0.18, 0.012, 0.035] as [number, number, number],
        color: i % 2 ? V6C.sand : V6C.paperDim,
      })),
    [],
  )
  const workstations = useMemo(() => {
    const deskTops: InstanceTransform[] = []
    const legs: InstanceTransform[] = []
    const chairSeats: InstanceTransform[] = []
    const chairBacks: InstanceTransform[] = []
    const laptopBases: InstanceTransform[] = []
    const laptopScreens: InstanceTransform[] = []
    const trackpads: InstanceTransform[] = []
    for (const z of [-0.55, 0.65]) {
      for (const x of [-1.35, 1.35]) {
        deskTops.push({ position: [x, 0.68, z], scale: [1.05, 0.09, 0.62], color: V6C.woodLight })
        for (const lx of [-1, 1]) for (const lz of [-1, 1]) {
          legs.push({ position: [x + lx * 0.425, 0.34, z + lz * 0.21], scale: [0.045, 0.68, 0.045], color: V6C.wood })
        }
        const cz = z + 0.62
        chairSeats.push({ position: [x, 0.42, cz], scale: [0.48, 0.09, 0.46], color: V6C.terracotta })
        chairBacks.push({ position: [x, 0.72, cz + 0.22], rotation: [0.12, Math.PI, 0], scale: [0.48, 0.56, 0.09], color: V6C.terracotta })
        for (const lx of [-1, 1]) for (const lz of [-1, 1]) {
          legs.push({ position: [x + lx * 0.18, 0.21, cz + lz * 0.17], scale: [0.028, 0.42, 0.028], color: V6C.woodDark })
        }
        laptopBases.push({ position: [x + 0.1, 0.73, z - 0.05], scale: [0.39, 0.032, 0.26], color: V6C.charcoal })
        laptopScreens.push({ position: [x + 0.1, 0.88, z - 0.18], rotation: [-0.32, 0, 0], scale: [0.39, 0.26, 0.025], color: V6C.charcoal })
        laptopScreens.push({ position: [x + 0.1, 0.88, z - 0.157], rotation: [-0.32, 0, 0], scale: [0.33, 0.2, 0.009], color: V6C.screen })
        trackpads.push({ position: [x + 0.1, 0.752, z - 0.01], scale: [0.13, 0.009, 0.072], color: V6C.stoneDark })
      }
    }
    return { deskTops, legs, chairSeats, chairBacks, laptopBases, laptopScreens, trackpads }
  }, [])
  return (
    <group>
      {includeLights ? <ClayLightRig indoor intensity={1.02} /> : null}
      <TileFloor width={6.2} depth={4.9} tile={0.52} colorA={V6C.paperDim} colorB={V6C.sand} />
      <RearDoorwayWall width={6.2} height={2.45} doorWidth={1.75} doorHeight={1.65} color={V6C.cream} position={[0, 0, -2.38]} />
      <ClayBox size={[0.16, 2.45, 4.9]} color={V6C.paperDim} radius={0.03} position={[-3.02, 1.22, 0]} receiveShadow />
      <ClayBox size={[0.16, 2.45, 4.9]} color={V6C.paperDim} radius={0.03} position={[3.02, 1.22, 0]} receiveShadow />
      <InstancedBoxes instances={floorMarks} color={V6C.sand} castShadow={false} />

      {/* teaching wall: agenda, workshop notes, projector blank enough for story UI to own content */}
      <group position={[0, 2.02, -2.28]}>
        <ClayBox size={[1.65, 0.48, 0.08]} color={V6C.screenPaper} radius={0.045} />
        <ClayPlaque lines={['build, test, explain']} small="workshop board" size={[1.25, 0.24]} position={[0, 0.03, 0.055]} />
        <ClayBox size={[0.7, 0.055, 0.11]} color={V6C.woodLight} radius={0.02} position={[0, -0.28, 0.03]} />
      </group>
      <group position={[-2.35, 1.3, -2.27]}><NoticeBoard title="hackathon" notes={['team', 'scope', 'demo', 'questions']} /></group>
      <group position={[2.98, 1.3, -0.65]} rotation={[0, -Math.PI / 2, 0]}><StickyNotes count={quality === 'low' ? 9 : 16} width={1.25} height={1.1} seed={52} /></group>

      {/* two rows of worktables, batched as repeated clay assemblies */}
      <InstancedBoxes instances={workstations.deskTops} color={V6C.woodLight} />
      <InstancedCylinders instances={workstations.legs} color={V6C.wood} />
      <InstancedBoxes instances={workstations.chairSeats} color={V6C.terracotta} />
      <InstancedBoxes instances={workstations.chairBacks} color={V6C.terracotta} />
      <InstancedBoxes instances={workstations.laptopBases} color={V6C.charcoal} />
      <InstancedBoxes instances={workstations.laptopScreens} color={V6C.charcoal} castShadow={false} />
      <InstancedBoxes instances={workstations.trackpads} color={V6C.stoneDark} castShadow={false} />
      <InstancedCylinders instances={cups} color={V6C.paper} castShadow />

      {/* front judge/client tables with a real center aisle through the room */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.0, 0, -1.18]}>
          <Desk width={0.78} depth={0.58} height={0.68} />
          {side === 1 ? <PaperSheet lines={['demo notes']} position={[0.08, 0.725, 0.02]} /> : null}
          {side === -1 ? <ClaySphere radius={0.09} color={V6C.marigold} position={[-0.18, 0.75, 0]} scale={[1, 0.75, 1]} /> : null}
        </group>
      ))}

      {/* archetype figures only */}
      {includeCharacters ? <ClayCharacter archetype="teacher" pose="presenting" position={[-0.55, 0.02, -1.82]} rotation={[0, 0.28, 0]} scale={0.82} skin={CHARACTER_SKINS[0]} reducedMotion={reducedMotion} /> : null}
      {includeCharacters ? <ClayCharacter archetype="hackathon-judge" pose="seated" position={[0.72, 0.13, -1.48]} rotation={[0, -2.75, 0]} scale={0.74} skin={CHARACTER_SKINS[1]} reducedMotion={reducedMotion} /> : null}
      {includeCharacters ? <ClayCharacter archetype="workshop-student" pose="typing" position={[-1.35, 0.13, 0.03]} rotation={[0, Math.PI, 0]} scale={0.72} skin={CHARACTER_SKINS[2]} reducedMotion={reducedMotion} /> : null}
      {includeCharacters && quality !== 'low' ? (
        <ClayCharacter archetype="teammate" pose="typing" position={[1.35, 0.13, 1.23]} rotation={[0, Math.PI, 0]} scale={0.72} skin={CHARACTER_SKINS[3]} reducedMotion={reducedMotion} />
      ) : null}

      {/* a paper airplane path: playful hand-made motion without breaking the scene */}
      {quality === 'high' ? (
        <AmbientMotion spec={{ id: 'paper-plane-loop', type: 'drift', targetHint: 'paper airplane', amplitude: 0.26, speed: 0.4 }} reducedMotion={reducedMotion}>
          <group position={[0.4, 1.55, 0.2]} rotation={[0.2, 0.7, 0.15]}>
            <ClayBox size={[0.3, 0.025, 0.12]} color={V6C.paper} radius={0.015} />
            <ClayBox size={[0.16, 0.02, 0.18]} color={V6C.paperDim} radius={0.012} position={[-0.08, 0.02, 0]} rotation={[0, 0.35, 0]} />
          </group>
        </AmbientMotion>
      ) : null}
    </group>
  )
}
