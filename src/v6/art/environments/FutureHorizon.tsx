import { useMemo } from 'react'
import * as THREE from 'three'
import { V6C } from '../palette'
import { clayMaterial } from '../materials'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayPlatform, ClayPlaque, ClaySphere, ClayTree } from '../primitives'
import { MergedGroundScatter, PathStones } from '../props'
import { ClayCharacter, CHARACTER_SKINS } from '../characters'
import { InstancedSpheres, useScatterInstances, type InstanceTransform } from '../instancing'
import { lodFor, type EnvironmentSceneProps } from '../../world/types'

const horizonStepX = [0, -0.16, 0.14, -0.08, 0.1, 0]

/** Future horizon: open, unresolved and hopeful without claiming what happens next. */
export default function FutureHorizon({ quality, densityScale = 1, reducedMotion = false, includeCharacters = true, includeLights = true }: EnvironmentSceneProps) {
  const lod = lodFor(quality)
  const clouds = useMemo(() => {
    const cloudCount = quality === 'low' ? 4 : 8
    const instances: InstanceTransform[] = []
    const rnd = (n: number) => {
      const x = Math.sin(91 * 17.31 + n * 12.9898) * 43758.5453
      return x - Math.floor(x)
    }
    for (let cloud = 0; cloud < cloudCount; cloud++) {
      const cx = -3.4 + (cloud % 4) * 2.15 + (rnd(cloud * 5 + 1) - 0.5) * 0.5
      const cy = 2.0 + Math.floor(cloud / 4) * 0.38 + (rnd(cloud * 5 + 2) - 0.5) * 0.16
      const cz = -3.35 - (cloud % 2) * 0.34 + (rnd(cloud * 5 + 3) - 0.5) * 0.28
      for (let lobe = 0; lobe < 3; lobe++) {
        const n = cloud * 15 + lobe * 3
        instances.push({
          position: [cx + (lobe - 1) * (0.18 + rnd(n) * 0.08), cy + (rnd(n + 1) - 0.5) * 0.08, cz + (rnd(n + 2) - 0.5) * 0.1] as [number, number, number],
          scale: [0.2 + rnd(n + 3) * 0.14, 0.07 + rnd(n + 4) * 0.04, 0.11 + rnd(n + 5) * 0.06] as [number, number, number],
          color: (cloud + lobe) % 2 ? V6C.paper : V6C.sky,
        })
      }
    }
    return instances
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
      {includeLights ? <ClayLightRig intensity={1.12} /> : null}
      <ClayPlatform radius={5.35} color={V6C.moss} seed={91}>
        <MergedGroundScatter radius={5.1} seed={91} density={lod.density * densityScale} ground={V6C.moss} avoid={[[0, 1.2, 1.1]]} />

        {/* path to the edge of what is known */}
        <PathStones count={quality === 'low' ? 9 : 15} length={6.0} position={[0, 0.02, 1.45]} rotation={[0, 0.04, 0]} />
        <ClayPlaque lines={['what next?']} small="the path stays open" size={[0.92, 0.34]} position={[-1.82, 0.84, -0.9]} rotation={[0, 0.48, 0]} />

        {/* open clay gate, not a finish line */}
        <group position={[0, 0.02, -2.25]}>
          {[-1, 1].map((side) => (
            <ClayBox key={side} size={[0.24, 2.55, 0.28]} color={V6C.wood} radius={0.06} position={[side * 1.05, 1.27, 0]} />
          ))}
          <ClayBox size={[2.45, 0.22, 0.32]} color={V6C.woodLight} radius={0.06} position={[0, 2.42, 0]} />
          {[-1, 1].map((side) => (
            <ClayBox key={side} size={[0.46, 1.12, 0.08]} color={V6C.terracotta} radius={0.055} position={[side * 0.82, 0.66, 0.1]} rotation={[0, side * 1.15, 0]} />
          ))}
        </group>

        {/* unfinished stepping stones beyond the gate: possibility without a promised outcome */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ClayBox key={i} size={[0.62 - i * 0.055, 0.08, 0.38]} color={i % 2 ? V6C.stoneLight : V6C.stone} radius={0.06} position={[horizonStepX[i] ?? 0, 0.16 + i * 0.1, -2.9 - i * 0.55]} rotation={[0, (i - 1) * 0.14, 0]} />
        ))}

        {/* small beyond-gate silhouettes keep the horizon inhabited instead of empty */}
        <ClayTree position={[-1.55, 0.02, -3.85]} height={0.72} color={V6C.leafDark} />
        <ClayTree position={[1.72, 0.02, -4.15]} height={0.82} color={V6C.moss} />
        <ClayTree position={[0.95, 0.02, -3.55]} height={0.52} color={V6C.leaf} />

        {/* sunrise rings on the horizon, matte paper/clay rather than neon */}
        <group position={[0, 1.25, -7.2]}>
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
        {includeCharacters ? <ClayCharacter archetype="student" pose="walking" position={[0.15, 0.05, -0.6]} rotation={[0, Math.PI, 0]} scale={0.78} skin={CHARACTER_SKINS[0]} reducedMotion={reducedMotion} /> : null}
      </ClayPlatform>
    </group>
  )
}
