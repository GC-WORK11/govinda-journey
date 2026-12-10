import { useMemo } from 'react'
import { V6C } from '../palette'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayPlatform, ClayPlaque, ClayTree, StreetLamp } from '../primitives'
import { MergedGroundScatter, PathStones } from '../props'
import { ClayCharacter, CHARACTER_SKINS } from '../characters'
import { InstancedBoxes, useScatterInstances } from '../instancing'
import { lodFor, type EnvironmentSceneProps } from '../../world/types'

/** IIT Patna campus court: brick academic edge, tree walk, lamps and students as archetypes. */
export default function IitPatnaCampus({ quality, densityScale = 1, reducedMotion = false, includeCharacters = true, includeLights = true, includePlatform = true }: EnvironmentSceneProps) {
  const lod = lodFor(quality)
  const windows = useMemo(() => {
    const out = []
    const columns = [-1.65, -1.1, -0.55, 0.55, 1.1, 1.65]
    for (let row = 0; row < 2; row++) for (const x of columns) {
      out.push({ position: [x, 0.82 + row * 0.48, 0.185] as [number, number, number], scale: [0.28, 0.3, 0.025] as [number, number, number], color: row ? V6C.waterLight : V6C.screenPaper })
    }
    return out
  }, [])
  const tuftCount = Math.min(lod.maxScatterInstances, Math.round(64 * lod.density * densityScale))
  const tufts = useScatterInstances({ count: tuftCount, radius: 5.1, seed: 21, scale: [0.035, 0.12, 0.035], band: [0.35, 0.9], y: 0.06, avoid: [[0, -2.55, 2.35], [0, 0, 0.85], [0, 1.3, 0.85], [0, 2.6, 0.85], [-1.45, 0.2, 0.75], [1.5, 0.75, 0.75]] })
      const sceneContent = (
        <>
        <MergedGroundScatter radius={5.05} seed={21} density={lod.density * densityScale} ground={V6C.moss} avoid={[[0, 0, 1.5], [0, -2.1, 2.0]]} />
        <InstancedBoxes instances={tufts} color={V6C.leafDark} castShadow={false} />

        {/* long brick academic edge */}
        <group position={[0, 0.02, -2.55]}>
          <ClayBox size={[4.35, 1.55, 0.32]} color={V6C.brick} radius={0.045} position={[0, 0.78, 0]} />
          <ClayBox size={[4.55, 0.22, 0.5]} color={V6C.terracotta} radius={0.06} position={[0, 1.66, 0]} />
          <ClayBox size={[0.72, 0.92, 0.08]} color={V6C.woodDark} radius={0.04} position={[0, 0.47, 0.19]} />
          <InstancedBoxes instances={windows} color={V6C.waterLight} castShadow={false} />
          {[-1.7, -0.85, 0.85, 1.7].map((x) => (
            <ClayBox key={x} size={[0.12, 1.44, 0.16]} color={V6C.sand} radius={0.025} position={[x, 0.74, 0.2]} />
          ))}
        </group>

        <ClayPlaque lines={['IIT Patna']} small="campus chapter" size={[1.2, 0.42]} position={[0, 1.52, -2.31]} />

        {/* brick entrance gate on the spawn path, high enough for a first-person camera */}
        <group position={[0, 0.02, 3.35]}>
          {[-0.82, 0.82].map((x) => (
            <ClayBox key={x} size={[0.2, 1.65, 0.24]} color={V6C.brick} radius={0.035} position={[x, 0.825, 0]} />
          ))}
          <ClayBox size={[1.9, 0.16, 0.26]} color={V6C.terracotta} radius={0.045} position={[0, 1.72, 0]} />
          <ClayBox size={[1.05, 0.14, 0.035]} color={V6C.paper} radius={0.03} position={[0, 1.72, 0.145]} />
          <ClayBox size={[0.74, 0.03, 0.018]} color={V6C.leafDark} radius={0.01} position={[0, 1.72, 0.17]} castShadow={false} />
        </group>

        {/* central walk and court */}
        <PathStones count={quality === 'low' ? 9 : 14} length={5.7} position={[0, 0.02, 1.6]} rotation={[0, 0.02, 0]} />
        <ClayBox size={[1.15, 0.16, 0.62]} color={V6C.stoneLight} radius={0.06} position={[-1.45, 0.11, 0.2]} rotation={[0, 0.35, 0]} />
        <ClayBox size={[1.15, 0.16, 0.62]} color={V6C.stoneLight} radius={0.06} position={[1.5, 0.11, 0.75]} rotation={[0, -0.35, 0]} />

        {/* tree-lined edge */}
        <ClayTree position={[-2.7, 0.02, -0.75]} height={1.75} color={V6C.leafDark} />
        <ClayTree position={[2.65, 0.02, -0.65]} height={1.55} color={V6C.leaf} />
        <ClayTree position={[-2.35, 0.02, 2.1]} height={1.28} color={V6C.moss} />
        {[-1.55, 1.55].map((x, i) => (
          <AmbientMotion key={x} spec={{ id: `campus-lamp-${i}`, type: 'flicker', targetHint: 'campus lamp', amplitude: 0.018, speed: 1.7 + i * 0.25, phase: i }} reducedMotion={reducedMotion}>
            <StreetLamp position={[x * 0.62, 0.02, 1.95]} height={1.08} />
          </AmbientMotion>
        ))}

        {/* archetype students; not portraits */}
        {includeCharacters ? <ClayCharacter archetype="student" pose="walking" position={[-0.72, 0.05, 0.7]} rotation={[0, -2.65, 0]} scale={0.78} skin={CHARACTER_SKINS[1]} reducedMotion={reducedMotion} /> : null}
        {includeCharacters && quality !== 'low' ? (
          <ClayCharacter archetype="student" pose="seated" position={[1.42, 0.22, 0.72]} rotation={[0, -1.7, 0]} scale={0.72} skin={CHARACTER_SKINS[2]} reducedMotion={reducedMotion} />
        ) : null}
        </>
      )

  return (
    <group>
      {includeLights ? <ClayLightRig intensity={1.05} /> : null}
      {includePlatform ? (
        <ClayPlatform radius={5.25} color={V6C.moss} seed={21}>
          {sceneContent}
        </ClayPlatform>
      ) : sceneContent}

    </group>
  )
}
