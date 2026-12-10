import { useMemo, type ReactNode } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { V6C } from './palette'
import { clayMaterial, clayVertexMaterial, labelMaterial, useLabelTexture } from './materials'
import { curveTube, geometries, platformGeometry } from './geometry'

type Vec3 = [number, number, number]

export interface TransformProps {
  position?: Vec3
  rotation?: Vec3
  scale?: number | Vec3
}

function transformProps({ position, rotation, scale }: TransformProps) {
  return { position, rotation, scale } as const
}

function compositeScale(base: Vec3, scale?: number | Vec3): Vec3 {
  if (scale === undefined) return base
  if (typeof scale === 'number') return [base[0] * scale, base[1] * scale, base[2] * scale]
  return [base[0] * scale[0], base[1] * scale[1], base[2] * scale[2]]
}

export function ClayBox({
  size = [1, 1, 1],
  color = V6C.cream,
  radius = 0.04,
  castShadow = true,
  receiveShadow = true,
  material,
  children,
  ...transform
}: TransformProps & {
  size?: Vec3
  color?: string
  radius?: number
  castShadow?: boolean
  receiveShadow?: boolean
  material?: THREE.Material
  children?: ReactNode
}) {
  return (
    <RoundedBox
      args={size}
      radius={radius}
      smoothness={3}
      material={material ?? clayMaterial(color)}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      {...transformProps(transform)}
    >
      {children}
    </RoundedBox>
  )
}

export function RearDoorwayWall({
  width,
  height,
  thickness = 0.16,
  doorWidth = 1.75,
  doorHeight = 1.65,
  color = V6C.cream,
  trimColor = V6C.woodDark,
  ...transform
}: TransformProps & {
  width: number
  height: number
  thickness?: number
  doorWidth?: number
  doorHeight?: number
  color?: string
  trimColor?: string
}) {
  const sideWidth = (width - doorWidth) / 2
  const sideX = doorWidth / 2 + sideWidth / 2
  const lintelHeight = height - doorHeight
  const frontZ = thickness / 2 + 0.018
  return (
    <group {...transformProps(transform)}>
      <ClayBox size={[sideWidth, height, thickness]} color={color} radius={0.03} position={[-sideX, height / 2, 0]} receiveShadow />
      <ClayBox size={[sideWidth, height, thickness]} color={color} radius={0.03} position={[sideX, height / 2, 0]} receiveShadow />
      <ClayBox size={[doorWidth, lintelHeight, thickness]} color={color} radius={0.03} position={[0, doorHeight + lintelHeight / 2, 0]} receiveShadow />
      {[-1, 1].map((side) => (
        <ClayBox key={side} size={[0.095, doorHeight, 0.06]} color={trimColor} radius={0.018} position={[side * (doorWidth * 0.5 + 0.0475), doorHeight / 2, frontZ]} />
      ))}
      <ClayBox size={[doorWidth + 0.14, 0.105, 0.06]} color={trimColor} radius={0.018} position={[0, doorHeight + 0.052, frontZ]} />
      <ClayBox size={[doorWidth + 0.18, 0.035, thickness + 0.14]} color={V6C.stoneDark} radius={0.018} position={[0, 0.018, 0.02]} receiveShadow />
      <ClayBox size={[doorWidth * 0.72, 0.014, 1.58]} color={trimColor} radius={0.018} position={[0, 0.012, 0.9]} castShadow={false} receiveShadow />
    </group>
  )
}

export function ClayCylinder({
  radius = 0.5,
  height = 1,
  color = V6C.cream,
  segments = 16,
  castShadow = true,
  receiveShadow = true,
  ...transform
}: TransformProps & {
  radius?: number
  height?: number
  color?: string
  segments?: number
  castShadow?: boolean
  receiveShadow?: boolean
}) {
  return (
    <mesh
      geometry={geometries().cylinder}
      material={clayMaterial(color)}
      scale={compositeScale([radius, height, radius], transform.scale)}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      position={transform.position}
      rotation={transform.rotation}
    />
  )
}

export function ClaySphere({
  radius = 0.5,
  color = V6C.cream,
  castShadow = true,
  receiveShadow = true,
  ...transform
}: TransformProps & { radius?: number; color?: string; castShadow?: boolean; receiveShadow?: boolean }) {
  return (
    <mesh
      geometry={geometries().sphere}
      material={clayMaterial(color)}
      scale={compositeScale([radius, radius, radius], transform.scale)}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      position={transform.position}
      rotation={transform.rotation}
    />
  )
}

export function ClayCone({
  radius = 0.5,
  height = 1,
  color = V6C.cream,
  castShadow = true,
  receiveShadow = true,
  ...transform
}: TransformProps & { radius?: number; height?: number; color?: string; castShadow?: boolean; receiveShadow?: boolean }) {
  return (
    <mesh
      geometry={geometries().cone}
      material={clayMaterial(color)}
      scale={compositeScale([radius, height, radius], transform.scale)}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      position={transform.position}
      rotation={transform.rotation}
    />
  )
}

/** Rounded floating floor/platform with a softly irregular lip. */
export function ClayPlatform({
  radius = 5,
  color = V6C.leaf,
  seed = 1,
  children,
  ...transform
}: TransformProps & { radius?: number; color?: string; seed?: number; children?: ReactNode }) {
  const geometry = useMemo(() => platformGeometry(radius, color, seed), [radius, color, seed])
  return (
    <group {...transformProps(transform)}>
      <mesh geometry={geometry} material={clayVertexMaterial()} castShadow receiveShadow />
      {children}
    </group>
  )
}

/** Paper label plane backed by a thin clay board. */
export function ClayPlaque({
  lines,
  size = [1.5, 0.68],
  color = V6C.paper,
  accent = V6C.terracotta,
  small,
  ...transform
}: TransformProps & { lines: string | string[]; size?: [number, number]; color?: string; accent?: string; small?: string }) {
  const texture = useLabelTexture(lines, { background: color, accent, small })
  return (
    <group {...transformProps(transform)}>
      <ClayBox size={[size[0] + 0.08, size[1] + 0.08, 0.055]} color={V6C.woodLight} radius={0.06} />
      <mesh position={[0, 0, 0.031]} material={labelMaterial(texture)}>
        <planeGeometry args={size} />
      </mesh>
    </group>
  )
}

export function ClayCable({
  points,
  color = V6C.woodDark,
  radius = 0.025,
}: {
  points: Vec3[]
  color?: string
  radius?: number
}) {
  const geometry = useMemo(() => curveTube(points, radius, color), [JSON.stringify(points), radius, color])
  return <mesh geometry={geometry} material={clayVertexMaterial()} castShadow />
}

export function ClayTree({ height = 1.5, color = V6C.leafDark, ...transform }: TransformProps & { height?: number; color?: string }) {
  return (
    <group {...transformProps(transform)}>
      <ClayCylinder radius={0.065 * height} height={0.5 * height} color={V6C.wood} position={[0, 0.25 * height, 0]} />
      <ClaySphere radius={0.34 * height} color={color} position={[0, 0.72 * height, 0]} scale={[1, 0.88, 1]} />
      <ClaySphere radius={0.22 * height} color={color} position={[0.18 * height, 0.56 * height, 0.08 * height]} />
    </group>
  )
}

export function StreetLamp({ height = 1.7, lit = true, ...transform }: TransformProps & { height?: number; lit?: boolean }) {
  return (
    <group {...transformProps(transform)}>
      <ClayCylinder radius={0.045} height={height} color={V6C.charcoal} position={[0, height / 2, 0]} />
      <ClayCable points={[[0, height, 0], [0.2, height + 0.12, 0], [0.42, height + 0.04, 0]]} radius={0.025} />
      <ClaySphere radius={0.12} color={lit ? V6C.marigold : V6C.stoneLight} position={[0.46, height, 0]} />
    </group>
  )
}

export function Laptop({ open = true, screenColor = V6C.screen, ...transform }: TransformProps & { open?: boolean; screenColor?: string }) {
  return (
    <group {...transformProps(transform)}>
      <ClayBox size={[0.54, 0.045, 0.36]} color={V6C.charcoal} radius={0.025} />
      <group position={[0, 0.02, -0.18]} rotation={[open ? -0.32 : -1.35, 0, 0]}>
        <ClayBox size={[0.54, 0.36, 0.035]} color={V6C.charcoal} radius={0.025} position={[0, 0.18, 0]} />
        <ClayBox size={[0.46, 0.27, 0.012]} color={screenColor} radius={0.018} position={[0, 0.18, 0.023]} castShadow={false} />
      </group>
      <ClayBox size={[0.18, 0.012, 0.1]} color={V6C.stoneDark} radius={0.01} position={[0, 0.03, 0.05]} castShadow={false} />
    </group>
  )
}

export function Desk({ width = 1.7, depth = 0.82, height = 0.72, ...transform }: TransformProps & { width?: number; depth?: number; height?: number }) {
  return (
    <group {...transformProps(transform)}>
      <ClayBox size={[width, 0.09, depth]} color={V6C.woodLight} radius={0.045} position={[0, height, 0]} />
      {[-1, 1].map((x) =>
        [-1, 1].map((z) => (
          <ClayCylinder key={`${x}${z}`} radius={0.045} height={height} color={V6C.wood} position={[x * (width / 2 - 0.1), height / 2, z * (depth / 2 - 0.1)]} />
        )),
      )}
    </group>
  )
}

export function Chair({ ...transform }: TransformProps) {
  return (
    <group {...transformProps(transform)}>
      <ClayBox size={[0.48, 0.09, 0.46]} color={V6C.terracotta} radius={0.06} position={[0, 0.42, 0]} />
      <ClayBox size={[0.48, 0.56, 0.09]} color={V6C.terracotta} radius={0.06} position={[0, 0.72, -0.22]} rotation={[-0.12, 0, 0]} />
      {[-1, 1].map((x) =>
        [-1, 1].map((z) => <ClayCylinder key={`${x}${z}`} radius={0.028} height={0.42} color={V6C.woodDark} position={[x * 0.18, 0.21, z * 0.17]} />),
      )}
    </group>
  )
}

export function WindowWall({
  width = 2.4,
  height = 1.5,
  color = V6C.cream,
  windows = 4,
  ...transform
}: TransformProps & { width?: number; height?: number; color?: string; windows?: number }) {
  const slots = useMemo(
    () =>
      Array.from({ length: windows }, (_, i) => ({
        position: [(i - (windows - 1) / 2) * (width / Math.max(1, windows)), height * 0.54, 0.031] as Vec3,
        scale: [0.28, 0.34, 0.018] as Vec3,
      })),
    [width, height, windows],
  )
  return (
    <group {...transformProps(transform)}>
      <ClayBox size={[width, height, 0.12]} color={color} radius={0.035} position={[0, height / 2, 0]} />
      {slots.map((slot, i) => (
        <ClayBox key={i} size={[0.28, 0.34, 0.018]} color={V6C.waterLight} radius={0.02} position={slot.position} castShadow={false} />
      ))}
    </group>
  )
}

export function RouteRibbon({ points, color = V6C.aliveBlue }: { points: Vec3[]; color?: string }) {
  return <ClayCable points={points} color={color} radius={0.035} />
}

export function PaperSheet({ lines, ...transform }: TransformProps & { lines: string | string[] }) {
  const texture = useLabelTexture(lines, { width: 384, height: 256, serif: false, accent: undefined })
  return (
    <mesh rotation={transform.rotation ?? [-Math.PI / 2, 0, 0]} material={labelMaterial(texture)} position={transform.position} scale={transform.scale}>
      <planeGeometry args={[0.48, 0.32]} />
    </mesh>
  )
}
