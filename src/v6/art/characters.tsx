import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { V6C } from './palette'
import { ClayBox, ClayCylinder, ClaySphere, Laptop } from './primitives'

type Vec3 = [number, number, number]

export type CharacterArchetype = 'student' | 'teacher' | 'teammate' | 'hackathon-judge' | 'client-team-member' | 'workshop-student'
export type CharacterPose = 'idle' | 'walking' | 'seated' | 'presenting' | 'typing'

const SKINS = ['#c99578', '#a96f52', '#8f5d43', '#d4a586']
const SHIRTS: Record<CharacterArchetype, string> = {
  student: V6C.signBlue,
  teacher: V6C.moss,
  teammate: V6C.terracotta,
  'hackathon-judge': V6C.brass,
  'client-team-member': V6C.studioGreen,
  'workshop-student': V6C.rose,
}

/**
 * Stylized clay mannequin. These are archetypes only — deliberately faceless,
 * non-photographic, and never a representation of a real private person.
 */
export function ClayCharacter({
  archetype,
  pose = 'idle',
  position,
  rotation,
  scale = 1,
  skin = SKINS[0],
  accessoryColor = V6C.paper,
  animate = true,
  reducedMotion = false,
}: {
  archetype: CharacterArchetype
  pose?: CharacterPose
  position?: Vec3
  rotation?: Vec3
  scale?: number
  skin?: string
  accessoryColor?: string
  animate?: boolean
  reducedMotion?: boolean
}) {
  const root = useRef<THREE.Group>(null)
  const baseY = useRef(position?.[1] ?? 0)
  useFrame(({ clock }) => {
    if (!root.current || !animate) return
    const amount = reducedMotion ? 0.004 : 0.012
    root.current.position.y = baseY.current + Math.sin(clock.elapsedTime * 1.4 + (position?.[0] ?? 0) * 0.7) * amount
    root.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + (position?.[2] ?? 0)) * amount
  })
  const shirt = SHIRTS[archetype]
  const seated = pose === 'seated' || pose === 'typing'
  const presenting = pose === 'presenting'
  const walking = pose === 'walking'
  const legY = seated ? 0.24 : 0.34
  const bodyY = seated ? 0.58 : 0.78
  return (
    <group ref={root} position={position} rotation={rotation} scale={scale}>
      {/* legs: simple rounded clay limbs, no realistic anatomy */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.105, legY, seated ? 0.11 : 0]} rotation={[seated ? -0.95 : walking ? side * 0.18 : 0, 0, side * 0.03]}>
          <ClayCylinder radius={0.065} height={seated ? 0.42 : 0.58} color={V6C.charcoal} position={[0, seated ? 0 : -0.03, 0]} />
          <ClaySphere radius={0.075} color={V6C.woodDark} position={[0, seated ? 0.22 : -0.31, seated ? 0.04 : 0.02]} scale={[1, 0.55, 1.35]} />
        </group>
      ))}
      {/* torso */}
      <ClaySphere radius={0.25} color={shirt} position={[0, bodyY, 0]} scale={[0.86, 1.25, 0.68]} />
      {/* head and simple hair cap */}
      <ClaySphere radius={0.17} color={skin} position={[0, bodyY + 0.43, 0.01]} />
      <ClaySphere radius={0.145} color={V6C.ink} position={[0, bodyY + 0.51, -0.015]} scale={[1.05, 0.52, 1]} />
      {/* arms */}
      {[-1, 1].map((side) => {
        const raised = presenting && side === 1
        const typing = pose === 'typing'
        return (
          <group
            key={side}
            position={[side * 0.23, bodyY + 0.16, 0.01]}
            rotation={[raised ? -1.15 : typing ? -0.7 : walking ? side * -0.32 : -0.16, 0, side * (raised ? -0.42 : 0.28)]}
          >
            <ClayCylinder radius={0.052} height={0.46} color={shirt} position={[0, -0.18, 0]} />
            <ClaySphere radius={0.062} color={skin} position={[0, -0.43, 0]} />
          </group>
        )
      })}
      {archetype === 'student' || archetype === 'workshop-student' ? (
        <ClayBox size={[0.27, 0.36, 0.1]} color={accessoryColor} radius={0.06} position={[0, bodyY + 0.02, -0.22]} />
      ) : null}
      {archetype === 'teacher' ? (
        <group>
          <ClayBox size={[0.23, 0.03, 0.16]} color={V6C.paper} radius={0.015} position={[-0.23, bodyY + 0.04, 0.19]} rotation={[0.15, 0.25, 0.1]} />
          <ClayCylinder radius={0.012} height={0.58} color={V6C.woodDark} position={[0.34, bodyY + 0.18, 0.12]} rotation={[0.7, 0, -0.5]} />
        </group>
      ) : null}
      {archetype === 'teammate' || archetype === 'client-team-member' ? (
        <Laptop position={[0, bodyY - 0.05, 0.28]} scale={0.55} rotation={[0.2, 0, 0]} />
      ) : null}
      {archetype === 'hackathon-judge' ? (
        <group>
          <ClayBox size={[0.09, 0.12, 0.018]} color={V6C.paper} radius={0.012} position={[0.09, bodyY + 0.16, 0.19]} />
          <ClayCylinder radius={0.055} height={0.1} color={V6C.marigold} position={[-0.22, bodyY - 0.02, 0.2]} />
        </group>
      ) : null}
    </group>
  )
}

export const CHARACTER_SKINS = SKINS
