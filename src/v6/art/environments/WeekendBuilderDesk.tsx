import { useMemo } from 'react'
import { V6C } from '../palette'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { BookStack, NoticeBoard, StickyNotes, TileFloor } from '../props'
import { ClayBox, ClayCable, ClayCylinder, ClayPlaque, ClaySphere, ClayTree, Desk, Laptop, PaperSheet, Chair, RearDoorwayWall } from '../primitives'
import { InstancedBoxes } from '../instancing'
import type { EnvironmentSceneProps } from '../../world/types'

/** Weekend-builder desk: the small indoor cockpit where the weekend web products take shape. */
export default function WeekendBuilderDesk({ quality, reducedMotion = false, includeLights = true }: EnvironmentSceneProps) {
  const productCards = useMemo(
    () => [
      { title: 'CEO Hunt', x: -0.78, color: V6C.moss },
      { title: 'Flow Pitch', x: -0.26, color: V6C.rose },
      { title: 'Workbench', x: 0.26, color: V6C.marigold },
      { title: 'Doorway IDE', x: 0.78, color: V6C.signBlue },
    ],
    [],
  )
  const keys = useMemo(
    () =>
      Array.from({ length: quality === 'low' ? 18 : 32 }, (_, i) => ({
        position: [((i % 8) - 3.5) * 0.05, 0.055, Math.floor(i / 8) * 0.045 - 0.02] as [number, number, number],
        scale: [0.035, 0.012, 0.028] as [number, number, number],
        color: i % 5 ? V6C.stoneLight : V6C.paper,
      })),
    [quality],
  )
  return (
    <group>
      {includeLights ? <ClayLightRig indoor intensity={0.95} /> : null}
      {/* compact room shell, open toward the player camera */}
      <TileFloor width={5.6} depth={4.6} tile={0.48} />
      <RearDoorwayWall width={5.6} height={2.35} doorWidth={1.75} doorHeight={1.65} color={V6C.cream} position={[0, 0, -2.22]} />
      <ClayBox size={[0.16, 2.35, 4.6]} color={V6C.paperDim} radius={0.035} position={[-2.72, 1.17, 0]} receiveShadow />
      <ClayBox size={[0.16, 2.35, 4.6]} color={V6C.paperDim} radius={0.035} position={[2.72, 1.17, 0]} receiveShadow />

      {/* morning window, soft not cinematic neon */}
      <group position={[1.55, 1.35, -2.12]}>
        <ClayBox size={[1.15, 0.92, 0.06]} color={V6C.waterLight} radius={0.045} castShadow={false} />
        {[0, 1].map((i) => <ClayBox key={i} size={[0.035, 0.92, 0.07]} color={V6C.paper} radius={0.012} position={[(i - 0.5) * 0.42, 0, 0.02]} />)}
        <ClayBox size={[1.15, 0.035, 0.07]} color={V6C.paper} radius={0.012} position={[0, 0, 0.02]} />
      </group>

      {/* a worn round rug anchors the compact cockpit without adding collision complexity */}
      <ClayCylinder radius={1.35} height={0.018} color={V6C.rose} position={[0, 0.018, 0.08]} receiveShadow />
      <ClayCylinder radius={1.02} height={0.01} color={V6C.paperDim} position={[0, 0.03, 0.08]} receiveShadow />

      {/* main desk cockpit */}
      <group position={[0, 0, -0.72]} rotation={[0, 0.02, 0]}>
        <Desk width={2.25} depth={0.9} height={0.72} />
        <Chair position={[0.68, 0, 0.9]} rotation={[0, Math.PI - 0.34, 0]} scale={0.9} />
        <Laptop position={[0.12, 0.78, -0.07]} scale={1.06} />
        <InstancedBoxes instances={keys} color={V6C.stoneLight} castShadow={false} />
        <BookStack count={quality === 'low' ? 3 : 5} position={[-0.82, 0.79, -0.04]} />
        <PaperSheet lines={['weekend', 'build list']} position={[0.78, 0.782, 0.1]} rotation={[-Math.PI / 2, 0, -0.12]} />
        <ClaySphere radius={0.09} color={V6C.terracotta} position={[0.95, 0.82, -0.2]} />
      </group>

      {/* product wall: four small launch cards, no inflated claims */}
      <group position={[0, 1.9, -2.11]}>
        {productCards.map((card, i) => (
          <group key={card.title} position={[card.x, 0, 0]} rotation={[0, 0, (i - 1.5) * 0.015]}>
            <ClayBox size={[0.43, 0.52, 0.045]} color={card.color} radius={0.045} />
            <ClayPlaque lines={card.title} size={[0.34, 0.16]} position={[0, 0.03, 0.032]} />
          </group>
        ))}
      </group>

      <group position={[-1.55, 1.35, -2.1]}>
        <NoticeBoard title="next small steps" notes={['ship', 'open link', 'listen', 'iterate']} />
      </group>
      <group position={[2.69, 1.25, -0.6]} rotation={[0, -Math.PI / 2, 0]}>
        <StickyNotes count={quality === 'low' ? 8 : 14} width={1.15} height={1.05} seed={31} />
      </group>

      {/* left-wall shelf and a small plant keep the interior inhabited rather than staged */}
      <group position={[-2.58, 1.02, 0.72]} rotation={[0, Math.PI / 2, 0]}>
        <ClayBox size={[1.05, 0.08, 0.28]} color={V6C.woodLight} radius={0.03} />
        {[-0.34, -0.18, 0.02, 0.22].map((x, i) => (
          <ClayBox key={x} size={[0.11, 0.34 + (i % 2) * 0.06, 0.18]} color={[V6C.moss, V6C.rose, V6C.marigold, V6C.signBlue][i]} radius={0.018} position={[x, 0.2, 0]} rotation={[0, 0, (i - 1.5) * 0.025]} />
        ))}
      </group>
      <group position={[2.05, 0.02, 1.35]}>
        <ClayCylinder radius={0.18} height={0.22} color={V6C.terracotta} position={[0, 0.11, 0]} />
        <ClayTree height={0.72} color={V6C.leafDark} position={[0, 0.18, 0]} />
      </group>

      {/* cable and warm lamp make the desk feel used, not staged */}
      <ClayCable points={[[0.3, 0.76, -0.88], [0.55, 0.5, -1.12], [0.9, 0.12, -1.45]]} color={V6C.charcoal} radius={0.014} />
      <group position={[-0.92, 0.78, -0.75]} scale={0.85}>
        <ClayBox size={[0.18, 0.06, 0.18]} color={V6C.brass} radius={0.035} />
        <AmbientMotion spec={{ id: 'desk-lamp-pool', type: 'flicker', targetHint: 'desk lamp shade', amplitude: 0.018, speed: 1.8 }} reducedMotion={reducedMotion}>
          <ClaySphere radius={0.16} color={V6C.marigold} position={[0, 0.42, 0]} scale={[1.15, 0.72, 1.15]} />
        </AmbientMotion>
      </group>
    </group>
  )
}
