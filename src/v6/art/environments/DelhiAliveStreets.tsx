import { useMemo } from 'react'
import { V6C } from '../palette'
import { ClayLightRig, AmbientMotion } from '../ambient'
import { ClayBox, ClayPlatform, ClayPlaque, ClayTree, RouteRibbon, StreetLamp } from '../primitives'
import { HazeVeil, MergedGroundScatter, SensorPost } from '../props'
import { InstancedBoxes, InstancedSpheres, type InstanceTransform } from '../instancing'
import { lodFor, type EnvironmentSceneProps } from '../../world/types'

const facadeWindows: InstanceTransform[] = []
for (let house = 0; house < 3; house++) {
  for (let floor = 0; floor < 2; floor++) {
    for (const offset of [-0.18, 0.18]) {
      facadeWindows.push({
        position: [-1.1 + house * 1.1 + offset, 0.75 + floor * 0.52, 0.185],
        scale: [0.22, 0.24, 0.025],
        color: floor ? V6C.waterLight : V6C.screenPaper,
      })
    }
  }
}

/** Delhi air / ALive streets: a warm street miniature crossed by sensors, haze and a lower-smoke walking route. */
export default function DelhiAliveStreets({ quality, densityScale = 1, reducedMotion = false, includeLights = true, includePlatform = true, includeRoute = true }: EnvironmentSceneProps) {
  const lod = lodFor(quality)
  const streetLength = includePlatform ? 5.25 : 17.8
  const motes = useMemo(() => {
    const count = Math.min(lod.maxScatterInstances, Math.round(42 * lod.density * densityScale))
    return Array.from({ length: count }, (_, i) => {
      const a = i * 2.399
      const r = 0.6 + ((i * 37) % 100) / 100 * 2.2
      return {
        position: [Math.cos(a) * r, 0.65 + ((i * 19) % 100) / 100 * 1.2, Math.sin(a) * r] as [number, number, number],
        scale: 0.018 + ((i * 13) % 10) * 0.002,
        color: i % 3 ? V6C.airHaze : V6C.stoneLight,
      }
    })
  }, [lod.maxScatterInstances, lod.density, densityScale])
      const sceneContent = (
        <>
        <MergedGroundScatter radius={5.1} seed={41} density={0.45 * lod.density} ground={V6C.stone} avoid={[[0, 0, 1.3]]} />

        {/* street bed: warm stone, not a traffic simulation */}
        <ClayBox size={[1.35, 0.035, streetLength]} color={V6C.stoneDark} radius={0.08} position={[0, 0.045, 0]} />
        {[-0.42, 0.42].map((x) => <ClayBox key={x} size={[0.055, 0.045, streetLength - 0.25]} color={V6C.stoneLight} radius={0.02} position={[x, 0.07, 0]} />)}

        {/* dense small Delhi facades on both sides, built from repeated clay pieces */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 2.35, 0.03, 0]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
            {[0, 1, 2].map((house) => (
              <group key={house} position={[-1.1 + house * 1.1, 0, 0]}>
                <ClayBox size={[0.94, 1.32 + house * 0.08, 0.36]} color={house % 2 ? V6C.cream : V6C.sand} radius={0.04} position={[0, 0.66, 0]} />
                <ClayBox size={[1.02, 0.16, 0.44]} color={house % 2 ? V6C.terracotta : V6C.brick} radius={0.035} position={[0, 1.4 + house * 0.08, 0]} />
                <ClayBox size={[0.28, 0.5, 0.06]} color={V6C.wood} radius={0.03} position={[0, 0.26, 0.2]} />
              </group>
            ))}
            <InstancedBoxes instances={facadeWindows} color={V6C.waterLight} castShadow={false} />
          </group>
        ))}

        {/* standalone sensor layer; embedded continuous mode uses the real interactive sensors instead */}
        {includePlatform ? [[-0.9, -1.45], [0.95, -0.25], [-0.95, 1.1]].map(([x, z], i) => (
          <AmbientMotion key={i} spec={{ id: `alive-sensor-${i}`, type: 'pulse', targetHint: 'sensor head', amplitude: 0.018, speed: 1.35 + i * 0.2, phase: i * 0.8 }} reducedMotion={reducedMotion}>
            <SensorPost position={[x, 0.04, z]} height={0.95 + i * 0.08} />
          </AmbientMotion>
        )) : null}
        {includeRoute ? <RouteRibbon points={[[-0.25, 0.14, 2.2], [-0.42, 0.16, 1.15], [0.3, 0.18, 0.2], [0.1, 0.16, -1.2], [0.42, 0.14, -2.2]]} color={V6C.aliveBlue} /> : null}
        <ClayPlaque lines={['ALive']} small="street-level air" size={[0.82, 0.34]} position={[-1.35, 1.48, -2.35]} rotation={[0, 0.18, 0]} />

        {/* haze is translucent warm gray, layered rather than black/neon */}
        {quality !== 'low' ? (
          <group>
            <HazeVeil width={5.8} height={1.25} opacity={0.13} position={[0, 1.0, -1.3]} rotation={[0, 0.16, 0]} />
            <HazeVeil width={5.6} height={1.1} opacity={0.1} position={[0, 0.82, 0.75]} rotation={[0, -0.12, 0]} />
          </group>
        ) : null}
        {includePlatform ? (
          <AmbientMotion spec={{ id: 'alive-air-motes', type: 'drift', targetHint: 'air particulate field', amplitude: 0.12, speed: 0.18 }} reducedMotion={reducedMotion}>
            <InstancedSpheres instances={motes} color={V6C.airHaze} castShadow={false} receiveShadow={false} />
          </AmbientMotion>
        ) : null}

        {/* small signs of street life kept archetypal */}
        <ClayTree position={[-2.35, 0.02, 2.25]} height={0.88} color={V6C.leafDark} />
        <ClayTree position={[2.05, 0.02, 1.05]} height={0.78} color={V6C.moss} />
        <StreetLamp position={[1.2, 0.03, -1.6]} height={1.45} lit={quality !== 'low'} />

        {/* embedded mode: flat handmade footpaths explain why the outer sensors stand away from the road */}
        {!includePlatform ? (
          <group>
            {[[-1.05, 1.55], [-1.78, 1.52], [-2.52, 1.58], [-3.25, 1.55], [-3.9, 1.57]].map(([x, z], i) => (
              <ClayBox key={`crossing-left-${i}`} size={[0.42, 0.025, 0.22]} color={i % 2 ? V6C.sand : V6C.clay} radius={0.035} position={[x, 0.035, z]} rotation={[0, (i - 1.5) * 0.07, 0]} />
            ))}
            {[[1.05, 1.86], [1.82, 1.88], [2.58, 1.84], [3.35, 1.9], [3.95, 1.87]].map(([x, z], i) => (
              <ClayBox key={`crossing-right-${i}`} size={[0.42, 0.025, 0.22]} color={i % 2 ? V6C.clay : V6C.sand} radius={0.035} position={[x, 0.035, z]} rotation={[0, (1.5 - i) * 0.07, 0]} />
            ))}
            <ClayTree position={[-4.15, 0.02, 2.15]} height={0.58} color={V6C.leafDark} />
            <ClayTree position={[4.2, 0.02, 2.45]} height={0.62} color={V6C.moss} />
          </group>
        ) : null}
        </>
      )

  return (
    <group>
      {includeLights ? <ClayLightRig intensity={0.86} /> : null}
      {includePlatform ? (
        <ClayPlatform radius={5.35} color={V6C.stone} seed={41}>
          {sceneContent}
        </ClayPlatform>
      ) : sceneContent}

    </group>
  )
}
