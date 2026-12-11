import { useMemo } from 'react'
import { V6C } from '../palette'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayCable, ClayPlaque, ClaySphere, Desk, Laptop, RearDoorwayWall } from '../primitives'
import { CableWeb, StickyNotes, TileFloor } from '../props'
import { ClayCharacter, CHARACTER_SKINS } from '../characters'
import { InstancedBoxes } from '../instancing'
import type { EnvironmentSceneProps } from '../../world/types'

/** Ent distributed-compute room: four ordinary laptops visibly sharing one large model. */
export default function EntComputeRoom({ quality, reducedMotion = false, includeCharacters = true, includeLights = true }: EnvironmentSceneProps) {
  const shardInstances = useMemo(() => {
    const colors = [V6C.entCopper, V6C.brass, V6C.signBlue, V6C.moss]
    const lanes = [-0.72, -0.38, 0.38, 0.72]
    return Array.from({ length: quality === 'low' ? 16 : 24 }, (_, i) => {
      const lane = i % 4
      const stack = Math.floor(i / 4)
      return {
        position: [lanes[lane] ?? 0, 0.78 + stack * 0.04, -0.92] as [number, number, number],
        rotation: [0, (lane - 1.5) * 0.03, 0] as [number, number, number],
        scale: [0.22, 0.032, 0.17] as [number, number, number],
        color: colors[lane],
      }
    })
  }, [quality])
  const gaugeTicks = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        position: [-1.98 + (i % 6) * 0.16, 1.0 + Math.floor(i / 6) * 0.16, -2.06] as [number, number, number],
        scale: [0.09, 0.045, 0.025] as [number, number, number],
        color: i % 4 === 3 ? V6C.terracotta : V6C.moss,
      })),
    [],
  )
  return (
    <group>
      {includeLights ? <ClayLightRig indoor intensity={0.92} /> : null}
      <TileFloor width={5.8} depth={4.7} tile={0.5} colorA={V6C.paperDim} colorB={V6C.sand} />
      <RearDoorwayWall width={5.8} height={2.4} doorWidth={1.75} doorHeight={1.65} color={V6C.cream} position={[0, 0, -2.28]} />
      <ClayBox size={[0.16, 2.4, 4.7]} color={V6C.paperDim} radius={0.03} position={[-2.82, 1.2, 0]} receiveShadow />
      <ClayBox size={[0.16, 2.4, 4.7]} color={V6C.paperDim} radius={0.03} position={[2.82, 1.2, 0]} receiveShadow />

      {/* central shared worktable */}
      <group position={[0, 0, -0.55]}>
        <Desk width={2.3} depth={1.45} height={0.7} />
        {[
          [-0.72, -0.34, 0.55],
          [0.72, -0.34, -0.55],
          [-0.72, 0.42, 2.55],
          [0.72, 0.42, -2.55],
        ].map(([x, z, ry], i) => (
          <Laptop key={i} position={[x, 0.76, z]} rotation={[0, ry, 0]} scale={0.92} screenColor={i % 2 ? V6C.screenPaper : V6C.screen} />
        ))}
        <InstancedBoxes instances={shardInstances} color={V6C.entCopper} />
        <CableWeb radius={0.76} count={4} y={0.8} />
      </group>

      {/* memory/routing wall: tactile meter blocks, no invented numbers */}
      <group position={[-1.95, 0, -2.18]}>
        <ClayPlaque lines={['Ent']} small="first run · four laptops · 27B" size={[1.05, 0.4]} position={[1.3, 1.88, 0.08]} />
        <ClayBox size={[1.35, 0.9, 0.08]} color={V6C.paper} radius={0.045} position={[0, 0.86, 0]} />
        <InstancedBoxes instances={gaugeTicks} color={V6C.moss} castShadow={false} />
      </group>

      {/* shelving and spare equipment as clay boxes, warm rather than server-room cyberpunk */}
      <group position={[2.64, 0, -0.8]} rotation={[0, -Math.PI / 2, 0]}>
        {[0, 1].map((shelf) => (
          <group key={shelf} position={[0, 0.72 + shelf * 0.58, 0]}>
            <ClayBox size={[1.55, 0.08, 0.36]} color={V6C.woodLight} radius={0.025} />
            {[-0.52, 0, 0.52].map((x, i) => (
              <ClayBox key={x} size={[0.32, 0.24 + i * 0.03, 0.25]} color={i % 2 ? V6C.stone : V6C.entCopper} radius={0.035} position={[x, 0.16, 0]} />
            ))}
          </group>
        ))}
      </group>
      <group position={[2.76, 1.3, 0.7]} rotation={[0, -Math.PI / 2, 0]}>
        <StickyNotes count={quality === 'low' ? 7 : 12} width={1.1} height={1.0} seed={71} colors={[V6C.entCopper, V6C.brass, V6C.paper, V6C.moss]} />
      </group>

      {/* soft cable paths leaving the room: distribution made spatial */}
      <ClayCable points={[[-0.8, 0.76, -0.55], [-1.5, 0.45, -1.2], [-2.25, 0.2, -1.6]]} color={V6C.entCopper} radius={0.018} />
      <ClayCable points={[[0.8, 0.76, -0.55], [1.5, 0.42, -1.15], [2.2, 0.18, -1.55]]} color={V6C.brass} radius={0.018} />

      {quality !== 'low' ? (
        <AmbientMotion spec={{ id: 'ent-shard-pulse', type: 'pulse', targetHint: 'active model shard stack', amplitude: 0.02, speed: 1.1 }} reducedMotion={reducedMotion}>
          <ClaySphere radius={0.09} color={V6C.marigold} position={[0, 1.34, -0.92]} castShadow={false} />
        </AmbientMotion>
      ) : null}
      {includeCharacters ? <ClayCharacter archetype="teammate" pose="typing" position={[-1.25, 0.03, 0.72]} rotation={[0, 2.45, 0]} scale={0.76} skin={CHARACTER_SKINS[0]} reducedMotion={reducedMotion} /> : null}
    </group>
  )
}
