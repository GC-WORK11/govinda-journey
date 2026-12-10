import { useMemo } from 'react'
import { V6C } from '../palette'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayCable, ClayPlatform, ClayPlaque, ClayTree, Desk, Laptop, StreetLamp } from '../primitives'
import { BookStack, MergedGroundScatter, PathStones } from '../props'
import { ClayCharacter } from '../characters'
import { useScatterInstances, InstancedCones } from '../instancing'
import { lodFor, type EnvironmentSceneProps } from '../../world/types'

/**
 * Home/origin as a safe public-memory space: a warm threshold, a study corner,
 * and a road outward. It intentionally contains no private family facts.
 */
export default function HomeOrigin({ quality, densityScale = 1, reducedMotion = false, includeCharacters = true, includeLights = true, includePlatform = true, lampLit }: EnvironmentSceneProps) {
  const lod = lodFor(quality)
  const grassCount = Math.min(lod.maxScatterInstances, Math.round(72 * lod.density * densityScale))
  const grass = useScatterInstances({ count: grassCount, radius: 5, seed: 11, scale: [0.035, 0.14, 0.035], band: [0.32, 0.9], y: (d) => 0.05 + Math.max(0, 1 - d / 5) * 0.04, avoid: [[0, -1.9, 1.3], [-1.7, -0.7, 0.95], [1.85, 0.95, 0.6]] })
  const laneLights = useMemo(() => [0, 1, 2].map((i) => [-1.2 + i * 1.2, 0, 2.6 - i * 1.15] as [number, number, number]), [])
      const sceneContent = (
        <>
        <MergedGroundScatter radius={5} seed={11} density={lod.density * densityScale} ground={V6C.leaf} avoid={[[0, 1.1, 1.2], [0, -1.8, 1.1], [-1.7, -0.7, 0.95], [1.85, 0.95, 0.6]]} />
        <InstancedCones instances={grass} color={V6C.leafDark} castShadow={false} />

        {/* the threshold: home as a public architectural memory, not private biography */}
        <group position={[0, 0.02, -1.9]} rotation={[0, 0.05, 0]}>
          <ClayBox size={[2.15, 1.55, 0.28]} color={V6C.cream} radius={0.07} position={[0, 0.78, 0]} />
          <ClayBox size={[2.45, 0.34, 0.48]} color={V6C.terracotta} radius={0.09} position={[0, 1.68, 0.02]} />
          <ClayBox size={[0.62, 0.92, 0.08]} color={V6C.wood} radius={0.055} position={[0, 0.49, 0.17]} />
          <ClayBox size={[0.36, 0.32, 0.055]} color={V6C.waterLight} radius={0.035} position={[-0.68, 0.98, 0.16]} castShadow={false} />
          <ClayBox size={[0.36, 0.32, 0.055]} color={V6C.waterLight} radius={0.035} position={[0.68, 0.98, 0.16]} castShadow={false} />
          <ClayCable points={[[-0.95, 1.35, 0.18], [-0.2, 1.22, 0.25], [0.72, 1.36, 0.18]]} color={V6C.brass} radius={0.012} />
        </group>

        {/* study corner: the first visible thread toward building */}
        <group position={[-1.7, 0.03, -0.7]} rotation={[0, 0.58, 0]}>
          <Desk width={1.25} depth={0.62} height={0.58} />
          <Laptop position={[0.1, 0.64, -0.03]} scale={0.75} />
          <BookStack count={quality === 'low' ? 3 : 5} position={[-0.43, 0.65, 0.05]} />
          <ClayPlaque lines={['first notes']} small="a starting point" size={[0.72, 0.34]} position={[0.02, 1.18, -0.38]} />
        </group>

        {/* path outward */}
        <PathStones count={quality === 'low' ? 8 : 13} length={5.6} position={[0.38, 0.02, 2.25]} rotation={[0, -0.32, 0]} />
        {laneLights.map((p, i) => (
          <AmbientMotion key={i} spec={{ id: `home-lamp-${i}`, type: 'flicker', targetHint: 'lane lamp', amplitude: 0.025, speed: 2.1 + i * 0.2, phase: i }} reducedMotion={reducedMotion}>
            <StreetLamp position={p} height={1.28 + i * 0.08} lit={lampLit?.[i] ?? true} />
          </AmbientMotion>
        ))}

        {/* courtyard planting */}
        <ClayTree position={[2.15, 0.02, -1.2]} height={0.95} color={V6C.leafDark} />
        <ClayTree position={[-2.45, 0.02, 1.25]} height={1.1} color={V6C.moss} />
        <group position={[1.85, 0.02, 0.95]} rotation={[0, -0.45, 0]}>
          <ClayBox size={[0.8, 0.26, 0.36]} color={V6C.terracotta} radius={0.07} position={[0, 0.15, 0]} />
          <ClayBox size={[0.72, 0.18, 0.3]} color={V6C.earth} radius={0.05} position={[0, 0.29, 0]} />
        </group>

        {includeCharacters && quality !== 'low' ? (
          <ClayCharacter archetype="student" pose="walking" position={[0.7, 0.05, 1.25]} rotation={[0, 2.7, 0]} scale={0.76} reducedMotion={reducedMotion} />
        ) : null}
        </>
      )

  return (
    <group>
      {includeLights ? <ClayLightRig intensity={0.92} /> : null}
      {includePlatform ? (
        <ClayPlatform radius={5.15} color={V6C.leaf} seed={11}>
          {sceneContent}
        </ClayPlatform>
      ) : sceneContent}

    </group>
  )
}
