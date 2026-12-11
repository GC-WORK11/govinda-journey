import { useMemo } from 'react'
import { V6C } from '../palette'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayCable, ClayCylinder, ClayPlaque, ClaySphere, Desk, Laptop, PaperSheet, RearDoorwayWall } from '../primitives'
import { StickyNotes, TileFloor } from '../props'
import { ClayCharacter, CHARACTER_SKINS } from '../characters'
import { InstancedBoxes } from '../instancing'
import type { EnvironmentSceneProps } from '../../world/types'

/** Co-Agent market/news studio: editorial source flow becomes a tactile broadcast-room diorama. */
export default function CoAgentStudio({ quality, reducedMotion = false, includeCharacters = true, includeLights = true }: EnvironmentSceneProps) {
  const sourceCards = useMemo(
    () =>
      Array.from({ length: quality === 'low' ? 10 : 18 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1
        const lane = Math.floor(i / 2)
        const col = lane % 3
        const row = Math.floor(lane / 3)
        return {
          position: [side * (1.25 + col * 0.5), 1.0 + row * 0.34, -2.08] as [number, number, number],
          rotation: [0, 0, ((i * 17) % 7 - 3) * 0.01] as [number, number, number],
          scale: [0.42, 0.22, 0.025] as [number, number, number],
          color: [V6C.paper, V6C.screenPaper, V6C.moss, V6C.marigold][i % 4],
        }
      }),
    [quality],
  )
  const tickerBlocks = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        position: [-1.9 + i * 0.25, 1.87, -2.07] as [number, number, number],
        scale: [0.16 + (i % 3) * 0.035, 0.035, 0.025] as [number, number, number],
        color: i % 4 === 0 ? V6C.terracotta : V6C.studioGreen,
      })),
    [],
  )
  return (
    <group>
      {includeLights ? <ClayLightRig indoor intensity={1.04} /> : null}
      <TileFloor width={6.0} depth={4.8} tile={0.5} colorA={V6C.paperDim} colorB={V6C.sand} />
      <RearDoorwayWall width={6.0} height={2.45} doorWidth={1.75} doorHeight={1.65} color={V6C.cream} position={[0, 0, -2.32]} />
      <ClayBox size={[0.16, 2.45, 4.8]} color={V6C.paperDim} radius={0.03} position={[-2.92, 1.22, 0]} receiveShadow />
      <ClayBox size={[0.16, 2.45, 4.8]} color={V6C.paperDim} radius={0.03} position={[2.92, 1.22, 0]} receiveShadow />

      {/* editorial source wall */}
      <InstancedBoxes instances={sourceCards} color={V6C.paper} castShadow={false} />
      <InstancedBoxes instances={tickerBlocks} color={V6C.studioGreen} castShadow={false} />
      <ClayPlaque lines={['Co-Agent']} small="market desk" size={[1.15, 0.42]} position={[0, 1.9, -2.05]} />

      {/* central producer desk */}
      <group position={[0, 0, -0.55]}>
        <Desk width={2.25} depth={0.95} height={0.7} />
        <Laptop position={[-0.48, 0.76, -0.04]} scale={0.95} />
        <PaperSheet lines={['draft', 'with sources']} position={[0.36, 0.765, 0.06]} />
        <ClaySphere radius={0.1} color={V6C.studioGreen} position={[0.86, 0.79, -0.15]} scale={[1, 0.72, 1]} />
      </group>

      {/* automation monitor as a physical side screen */}
      <group position={[1.78, 0.82, -1.08]} rotation={[0, -0.3, 0]} scale={0.86}>
        <ClayBox size={[0.75, 0.56, 0.08]} color={V6C.charcoal} radius={0.045} />
        <ClayBox size={[0.65, 0.45, 0.025]} color={V6C.screenPaper} radius={0.03} position={[0, 0, 0.05]} castShadow={false} />
        {[-0.16, 0, 0.16].map((y, i) => (
          <ClayBox key={y} size={[0.42 - i * 0.08, 0.035, 0.012]} color={i ? V6C.studioGreen : V6C.terracotta} radius={0.01} position={[0, y, 0.07]} castShadow={false} />
        ))}
      </group>

      {/* camera/studio lamp shapes kept clay and matte */}
      <group position={[-1.95, 0.02, 0.1]} rotation={[0, 0.62, 0]} scale={0.86}>
        <ClayCylinder radius={0.18} height={0.045} color={V6C.charcoal} position={[0, 0.025, 0]} />
        <ClayCable points={[[0, 0.05, 0], [0, 0.9, 0], [0.28, 1.12, -0.1]]} color={V6C.charcoal} radius={0.025} />
        <ClayBox size={[0.32, 0.2, 0.24]} color={V6C.charcoal} radius={0.04} position={[0.35, 1.1, -0.12]} />
        <ClaySphere radius={0.075} color={V6C.marigold} position={[0.51, 1.1, -0.12]} castShadow={false} />
      </group>

      {/* physical source flow lines from wall into desk */}
      <ClayCable points={[[-1.1, 1.05, -2.0], [-0.9, 1.05, -1.35], [-0.55, 0.85, -0.6]]} color={V6C.studioGreen} radius={0.018} />
      <ClayCable points={[[0.8, 1.35, -2.0], [0.7, 1.1, -1.3], [0.35, 0.86, -0.6]]} color={V6C.marigold} radius={0.018} />

      <group position={[-2.86, 1.22, -0.45]} rotation={[0, Math.PI / 2, 0]}>
        <StickyNotes count={quality === 'low' ? 8 : 14} width={1.1} height={1.0} seed={81} colors={[V6C.studioGreen, V6C.marigold, V6C.paper, V6C.signBlue]} />
      </group>

      {quality === 'high' ? (
        <AmbientMotion spec={{ id: 'editorial-ticker-drift', type: 'drift', targetHint: 'source ticker blocks', amplitude: 0.04, speed: 0.32 }} reducedMotion={reducedMotion}>
          <ClaySphere radius={0.06} color={V6C.terracotta} position={[1.55, 1.86, -2.03]} castShadow={false} />
        </AmbientMotion>
      ) : null}
      {includeCharacters ? <ClayCharacter archetype="client-team-member" pose="typing" position={[1.02, 0.03, 0.5]} rotation={[0, -2.7, 0]} scale={0.76} skin={CHARACTER_SKINS[2]} reducedMotion={reducedMotion} /> : null}
    </group>
  )
}
