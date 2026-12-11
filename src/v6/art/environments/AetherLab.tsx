import { useMemo } from 'react'
import { V6C } from '../palette'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayCable, ClayCylinder, ClayPlaque, ClaySphere, Desk, Laptop, PaperSheet, RearDoorwayWall } from '../primitives'
import { StickyNotes, TileFloor } from '../props'
import { InstancedBoxes } from '../instancing'
import type { EnvironmentSceneProps } from '../../world/types'

/** AETHER motion lab: a video camera, a moving mechanical arm, and a simulation desk. */
export default function AetherLab({ quality, reducedMotion = false, includeLights = true }: EnvironmentSceneProps) {
  const traceDots = useMemo(
    () =>
      Array.from({ length: quality === 'low' ? 7 : 11 }, (_, i) => {
        const t = i / (quality === 'low' ? 6 : 10)
        const angle = -0.75 + t * 1.5
        return {
          position: [Math.sin(angle) * 0.52, 1.46 - Math.cos(angle) * 0.36, -0.58] as [number, number, number],
          scale: [0.045, 0.045, 0.045] as [number, number, number],
          color: i % 3 === 0 ? V6C.terracotta : V6C.marigold,
        }
      }),
    [quality],
  )

  return (
    <group>
      {includeLights ? <ClayLightRig indoor intensity={1.04} /> : null}
      <TileFloor width={5.6} depth={4.6} tile={0.5} colorA={V6C.paperDim} colorB={V6C.sand} />
      <RearDoorwayWall width={5.6} height={2.45} doorWidth={1.75} doorHeight={1.65} color={V6C.cream} position={[0, 0, -2.22]} />
      <ClayBox size={[0.16, 2.45, 4.6]} color={V6C.paperDim} radius={0.03} position={[-2.72, 1.22, 0]} receiveShadow />
      <ClayBox size={[0.16, 2.45, 4.6]} color={V6C.paperDim} radius={0.03} position={[2.72, 1.22, 0]} receiveShadow />

      <ClayPlaque lines={['AETHER']} small="video to simulation" size={[1.25, 0.42]} position={[0, 1.98, -1.98]} />

      {/* center motion test bench with a clay pendulum arm */}
      <group position={[0, 0, -0.58]}>
        <Desk width={2.0} depth={0.9} height={0.7} />
        <ClayBox size={[0.78, 0.08, 0.42]} color={V6C.charcoal} radius={0.025} position={[0, 0.78, 0]} />
        <ClayCylinder radius={0.04} height={0.62} color={V6C.charcoal} position={[-0.32, 1.1, 0]} />
        <ClayCylinder radius={0.04} height={0.62} color={V6C.charcoal} position={[0.32, 1.1, 0]} />
        <ClayBox size={[0.74, 0.06, 0.08]} color={V6C.wood} radius={0.02} position={[0, 1.4, 0]} />
        <AmbientMotion spec={{ id: 'aether-pendulum', type: 'sway', targetHint: 'test arm', amplitude: 0.24, speed: 1.35 }} reducedMotion={reducedMotion}>
          <group position={[0, 1.38, 0]}>
            <ClayCylinder radius={0.024} height={0.4} color={V6C.terracotta} position={[0, -0.2, 0]} />
            <ClaySphere radius={0.088} color={V6C.marigold} position={[0, -0.41, 0]} />
          </group>
        </AmbientMotion>
      </group>

      {/* tracked motion arc above the test bench */}
      <InstancedBoxes instances={traceDots} color={V6C.marigold} castShadow={false} />

      {/* camera on tripod (left) */}
      <group position={[-1.72, 0, -0.15]} rotation={[0, 0.48, 0]}>
        <ClayCylinder radius={0.025} height={0.95} color={V6C.charcoal} position={[0, 0.48, 0]} />
        <ClayCylinder radius={0.22} height={0.04} color={V6C.charcoal} position={[0, 0.02, 0]} />
        <ClayBox size={[0.36, 0.22, 0.26]} color={V6C.charcoal} radius={0.04} position={[0, 1.04, 0]} />
        <ClayCylinder radius={0.075} height={0.14} color={V6C.signBlue} position={[0, 1.04, 0.16]} rotation={[Math.PI / 2, 0, 0]} />
        <ClaySphere radius={0.032} color={V6C.terracotta} position={[0.12, 1.12, 0.1]} castShadow={false} />
      </group>

      {/* simulation desk (right) */}
      <group position={[1.75, 0, -0.52]} rotation={[0, -0.35, 0]}>
        <Desk width={1.05} depth={0.62} height={0.7} />
        <Laptop position={[-0.14, 0.76, 0]} scale={0.85} />
        <PaperSheet lines={['4 test runs', 'within 11%']} position={[0.26, 0.765, 0.05]} />
      </group>

      {/* cables from camera to bench to simulation desk */}
      <ClayCable points={[[-1.58, 0.94, -0.18], [-1.12, 0.62, -0.45], [-0.82, 0.76, -0.58]]} color={V6C.signBlue} radius={0.018} />
      <ClayCable points={[[0.82, 0.76, -0.58], [1.18, 0.62, -0.54], [1.45, 0.78, -0.52]]} color={V6C.terracotta} radius={0.018} />

      <group position={[-2.64, 1.24, -0.4]} rotation={[0, Math.PI / 2, 0]}>
        <StickyNotes count={quality === 'low' ? 6 : 12} width={1.05} height={0.95} seed={93} colors={[V6C.marigold, V6C.terracotta, V6C.paper, V6C.signBlue]} />
      </group>
    </group>
  )
}
