import { useMemo } from 'react'
import * as THREE from 'three'
import { V6C } from '../palette'
import { clayMaterial } from '../materials'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayPlatform, ClayPlaque, ClaySphere, ClayTree } from '../primitives'
import { MergedGroundScatter, PathStones } from '../props'
import { ClayCharacter, CHARACTER_SKINS } from '../characters'
import { InstancedSpheres, useScatterInstances } from '../instancing'
import { lodFor, type EnvironmentSceneProps } from '../../world/types'

/** Future horizon: open, unresolved and hopeful without claiming what happens next. */
export default function FutureHorizon({ quality, densityScale = 1, reducedMotion = false }: EnvironmentSceneProps) {
  const lod = lodFor(quality)
  const clouds = useMemo(() => {
    const count = quality === 'low' ? 8 : 16
    return Array.from({ length: count }, (_, i) => ({
      position: [-3.2 + (i % 8) * 0.9, 2.0 + Math.floor(i / 8) * 0.34, -2.6 - (i % 3) * 0.25] as [number, number, number],
      scale: [0.28 + (i % 3) * 0.08, 0.1, 0.13 + (i % 2) * 0.04] as [number, number, number],
      color: i % 2 ? V6C.paper : V6C.sky,
    }))
  }, [quality])
  const fireflies = useScatterInstances({
    count: Math.min(lod.maxScatterInstances, Math.round(36 * lod.density * densityScale)),
    radius: 4.8,
    seed: 91,
    scale: [0.018, 0.018, 0.018],
    band: [0.25, 0.92],
    y: 0.5,
  })
  return (
    <group>
      <ClayLightRig intensity={1.12} />
      <ClayPlatform radius={5.35} color={V6C.moss} seed={91}>
        <MergedGroundScatter radius={5.1} seed={91} density={lod.density * densityScale} ground={V6C.moss} avoid={[[0, 1.2, 1.1]]} />

        {/* path to the edge of what is known */}
        <PathStones count={quality === 'low' ? 9 : 15} length={6.0} position={[0, 0.02, 1.45]} rotation={[0, 0.04, 0]} />
        <ClayPlaque lines={['what next?']} small="the path stays open" size={[1.2, 0.42]} position={[-1.15, 0.92, -1.55]} rotation={[0, 0.35, 0]} />

        {/* open clay gate, not a finish line */}
        <group position={[0, 0.02, -2.25]}>
          {[-1, 1].map((side) => (
            <ClayBox key={side} size={[0.24, 1.75, 0.28]} color={V6C.wood} radius={0.06} position={[side * 0.68, 0.86, 0]} />
          ))}
          <ClayBox size={[1.65, 0.22, 0.32]} color={V6C.woodLight} radius={0.06} position={[0, 1.76, 0]} />
          {[-1, 1].map((side) => (
            <ClayBox key={side} size={[0.46, 1.12, 0.08]} color={V6C.terracotta} radius={0.055} position={[side * 0.48, 0.66, 0.1]} rotation={[0, side * 0.55, 0]} />
          ))}
        </group>

        {/* unfinished stepping stones beyond the gate: possibility without a promised outcome */}
        {[0, 1, 2].map((i) => (
          <ClayBox key={i} size={[0.62 - i * 0.07, 0.08, 0.38]} color={i % 2 ? V6C.stoneLight : V6C.stone} radius={0.06} position={[(i - 1) * 0.32, 0.16 + i * 0.12, -2.9 - i * 0.45]} rotation={[0, (i - 1) * 0.14, 0]} />
        ))}

        {/* sunrise rings on the horizon, matte paper/clay rather than neon */}
        <group position={[0, 1.25, -3.15]}>
          {[1.1, 0.75, 0.42].map((r, i) => (
            <mesh key={r} rotation={[0, 0, 0]} material={clayMaterial(i === 1 ? V6C.horizonPink : V6C.marigold, { transparent: true, opacity: 0.24 - i * 0.045, side: THREE.DoubleSide })}>
              <torusGeometry args={[r, 0.025, 8, 64]} />
            </mesh>
          ))}
          <ClaySphere radius={0.24} color={V6C.marigold} position={[0, -0.02, 0]} castShadow={false} />
        </group>

        {/* drifting handmade clouds */}
        <AmbientMotion spec={{ id: 'horizon-clouds', type: 'drift', targetHint: 'paper clouds', amplitude: 0.18, speed: 0.12 }} reducedMotion={reducedMotion}>
          <InstancedSpheres instances={clouds} color={V6C.paper} castShadow={false} receiveShadow={false} />
        </AmbientMotion>
        {quality !== 'low' ? (
          <AmbientMotion spec={{ id: 'horizon-fireflies', type: 'bob', targetHint: 'horizon motes', amplitude: 0.08, speed: 0.65 }} reducedMotion={reducedMotion}>
            <InstancedSpheres instances={fireflies} color={V6C.marigold} castShadow={false} receiveShadow={false} />
          </AmbientMotion>
        ) : null}

        <ClayTree position={[-2.2, 0.02, -1.0]} height={1.25} color={V6C.leafDark} />
        <ClayTree position={[2.35, 0.02, -0.55]} height={1.45} color={V6C.moss} />
        <ClayTree position={[-2.5, 0.02, 1.65]} height={0.9} color={V6C.leaf} />
        <ClayCharacter archetype="student" pose="walking" position={[0.15, 0.05, -0.6]} rotation={[0, Math.PI, 0]} scale={0.78} skin={CHARACTER_SKINS[0]} reducedMotion={reducedMotion} />
      </ClayPlatform>
    </group>
  )
}
