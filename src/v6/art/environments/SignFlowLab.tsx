import { V6C } from '../palette'
import { ClayLightRig } from '../ambient'
import { ClayBox, ClayCable, ClayPlaque, ClaySphere, Desk, Laptop, PaperSheet, RearDoorwayWall } from '../primitives'
import { StickyNotes, TileFloor } from '../props'
import { ClayCharacter, CHARACTER_SKINS } from '../characters'
import type { EnvironmentSceneProps } from '../../world/types'

/** Sign-Flow accessibility lab: camera, clay hand landmark model and laptop control loop. */
export default function SignFlowLab({ quality, reducedMotion = false, includeCharacters = true, includeLights = true }: EnvironmentSceneProps) {
  return (
    <group>
      {includeLights ? <ClayLightRig indoor intensity={1} /> : null}
      <TileFloor width={5.7} depth={4.5} tile={0.5} colorA={V6C.paperDim} colorB={V6C.sand} />
      <RearDoorwayWall width={5.7} height={2.35} doorWidth={1.75} doorHeight={1.65} color={V6C.cream} position={[0, 0, -2.18]} />
      <ClayBox size={[0.16, 2.35, 4.5]} color={V6C.paperDim} radius={0.03} position={[-2.78, 1.17, 0]} receiveShadow />
      <ClayBox size={[0.16, 2.35, 4.5]} color={V6C.paperDim} radius={0.03} position={[2.78, 1.17, 0]} receiveShadow />

      {/* bench with laptop and phone-camera rig */}
      <group position={[0, 0, -0.75]}>
        <Desk width={2.35} depth={0.88} height={0.72} />
        <Laptop position={[-0.55, 0.78, -0.05]} scale={0.95} />
        <group position={[0.62, 0.77, -0.02]}>
          <ClayBox size={[0.2, 0.34, 0.035]} color={V6C.charcoal} radius={0.04} rotation={[-0.18, 0, 0]} />
          <ClaySphere radius={0.035} color={V6C.signBlue} position={[0, 0.09, 0.025]} castShadow={false} />
          <ClayCable points={[[0, -0.02, 0], [0.08, -0.28, 0.02], [0.28, -0.62, 0.1]]} color={V6C.charcoal} radius={0.012} />
        </group>
        <PaperSheet lines={['gesture', 'samples']} position={[0.15, 0.782, 0.15]} />
      </group>

      {/* gesture cards and mode key */}
      <group position={[-1.6, 1.28, -2.08]}>
        <ClayPlaque lines={['Sign-Flow']} small="teach your own signs" size={[1.15, 0.42]} />
      </group>
      <group position={[1.75, 1.24, -2.08]}>
        {['type', 'control', 'your sign'].map((label, i) => (
          <ClayPlaque key={label} lines={label} size={[0.48, 0.22]} position={[(i - 1) * 0.58, 0, 0]} />
        ))}
      </group>
      <group position={[-2.72, 1.15, -0.3]} rotation={[0, Math.PI / 2, 0]}>
        <StickyNotes count={quality === 'low' ? 7 : 12} width={1.0} height={1.0} seed={61} colors={[V6C.signBlue, V6C.marigold, V6C.paper, V6C.moss]} />
      </group>

      {includeCharacters ? <ClayCharacter archetype="workshop-student" pose="presenting" position={[-1.15, 0.02, 0.55]} rotation={[0, 0.65, 0]} scale={0.78} skin={CHARACTER_SKINS[1]} reducedMotion={reducedMotion} /> : null}
    </group>
  )
}
