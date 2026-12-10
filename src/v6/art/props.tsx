import { useMemo } from 'react'
import * as THREE from 'three'
import { V6C } from './palette'
import { clayMaterial } from './materials'
import { mergedPrimitiveGeometry, seeded, topY } from './geometry'
import { clayVertexMaterial } from './materials'
import { ClayBox, ClayCable, ClayCylinder, ClayPlaque, ClaySphere, Laptop, PaperSheet, type TransformProps } from './primitives'
import { InstancedBoxes, InstancedCylinders, InstancedSpheres, type InstanceTransform } from './instancing'

type Vec3 = [number, number, number]

/** Vertex-merged ground dressing: pebbles, grass tufts, tiny blossoms. One draw call per environment. */
export function MergedGroundScatter({
  radius = 5,
  seed = 1,
  density = 1,
  ground = V6C.leaf,
  avoid = [] as [number, number, number][],
}: {
  radius?: number
  seed?: number
  density?: number
  ground?: string
  avoid?: [number, number, number][]
}) {
  const geometry = useMemo(() => {
    const rnd = seeded(seed)
    const specs = [] as Parameters<typeof mergedPrimitiveGeometry>[0]
    const total = Math.round(54 * density)
    for (let i = 0; i < total; i++) {
      const a = rnd(i * 4 + 1) * Math.PI * 2
      const d = (0.35 + rnd(i * 4 + 2) * 0.58) * radius
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      if (avoid.some(([ax, az, ar]) => (x - ax) ** 2 + (z - az) ** 2 < ar * ar)) continue
      const y = topY(d, radius) + 0.02
      const kind = rnd(i * 7) > 0.72 ? 'sphere' : 'cone'
      const green = rnd(i * 9) > 0.5 ? ground : V6C.leafDark
      specs.push({
        kind,
        position: [x, y + (kind === 'cone' ? 0.045 : 0.018), z],
        rotation: [(rnd(i + 4) - 0.5) * 0.3, rnd(i + 5) * Math.PI, (rnd(i + 6) - 0.5) * 0.3],
        scale: kind === 'cone' ? [0.035 + rnd(i) * 0.035, 0.12 + rnd(i + 2) * 0.12, 0.035 + rnd(i) * 0.035] : [0.035, 0.018, 0.035],
        color: kind === 'cone' ? green : rnd(i + 8) > 0.5 ? V6C.stoneLight : V6C.marigold,
        jitter: 0.05,
      })
    }
    return mergedPrimitiveGeometry(specs)
  }, [radius, seed, density, ground, JSON.stringify(avoid)])
  if (!geometry) return null
  return <mesh geometry={geometry} material={clayVertexMaterial()} castShadow receiveShadow />
}

export function BookStack({ count = 4, ...transform }: TransformProps & { count?: number }) {
  const colors = [V6C.terracotta, V6C.signBlue, V6C.moss, V6C.marigold, V6C.rose]
  return (
    <group {...transform}>
      {Array.from({ length: count }, (_, i) => (
        <ClayBox
          key={i}
          size={[0.34 - i * 0.012, 0.045, 0.24]}
          color={colors[i % colors.length]}
          radius={0.015}
          position={[0, i * 0.05, 0]}
          rotation={[0, (i % 2 ? -1 : 1) * 0.05, 0]}
        />
      ))}
    </group>
  )
}

export function NoticeBoard({
  title,
  notes,
  ...transform
}: TransformProps & { title: string; notes: string[] }) {
  return (
    <group {...transform}>
      <ClayBox size={[1.25, 0.82, 0.07]} color={V6C.woodLight} radius={0.045} />
      <ClayPlaque lines={title} size={[0.74, 0.24]} position={[0, 0.22, 0.045]} />
      {notes.slice(0, 4).map((note, i) => (
        <PaperSheet
          key={note}
          lines={note}
          position={[(i % 2 ? 0.28 : -0.28), -0.13 - Math.floor(i / 2) * 0.2, 0.047]}
          rotation={[0, 0, (i % 2 ? -1 : 1) * 0.05]}
          scale={0.55}
        />
      ))}
    </group>
  )
}

export function SensorPost({ height = 1.1, active = true, ...transform }: TransformProps & { height?: number; active?: boolean }) {
  return (
    <group {...transform}>
      <ClayCylinder radius={0.04} height={height} color={V6C.charcoal} position={[0, height / 2, 0]} />
      <ClayBox size={[0.22, 0.16, 0.14]} color={V6C.aliveBlue} radius={0.035} position={[0, height + 0.03, 0]} />
      <ClaySphere radius={0.035} color={active ? V6C.marigold : V6C.stoneLight} position={[0.08, height + 0.06, 0.08]} castShadow={false} />
    </group>
  )
}

let hazeAlphaTexture: THREE.DataTexture | null = null

function handmadeHazeAlphaTexture() {
  if (hazeAlphaTexture) return hazeAlphaTexture
  const width = 64
  const height = 24
  const data = new Uint8Array(width * height * 4)
  const smooth = (edge0: number, edge1: number, value: number) => {
    const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1)
      const v = y / (height - 1)
      const horizontal = smooth(0, 0.16, u) * (1 - smooth(0.84, 1, u))
      const vertical = smooth(0, 0.2, v) * (1 - smooth(0.8, 1, v))
      const grain = 0.86 + 0.14 * (Math.sin(x * 12.9898 + y * 78.233) * 0.5 + 0.5)
      const alpha = Math.round(255 * horizontal * vertical * grain)
      const offset = (y * width + x) * 4
      data[offset] = alpha
      data[offset + 1] = alpha
      data[offset + 2] = alpha
      data[offset + 3] = 255
    }
  }
  hazeAlphaTexture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat)
  hazeAlphaTexture.magFilter = THREE.LinearFilter
  hazeAlphaTexture.minFilter = THREE.LinearFilter
  hazeAlphaTexture.needsUpdate = true
  return hazeAlphaTexture
}

export function HazeVeil({ width = 7, height = 1.8, opacity = 0.18, ...transform }: TransformProps & { width?: number; height?: number; opacity?: number }) {
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: V6C.airHaze, transparent: true, opacity, alphaMap: handmadeHazeAlphaTexture(), depthWrite: false, side: THREE.DoubleSide }),
    [opacity],
  )
  return (
    <mesh material={material} {...transform}>
      <planeGeometry args={[width, height, 8, 2]} />
    </mesh>
  )
}

export function LaptopCluster({ count = 4, radius = 0.9, ...transform }: TransformProps & { count?: number; radius?: number }) {
  return (
    <group {...transform}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2
        return <Laptop key={i} position={[Math.cos(a) * radius, 0.44, Math.sin(a) * radius]} rotation={[0, -a + Math.PI / 2, 0]} scale={0.86} />
      })}
    </group>
  )
}

export function CableWeb({ radius = 0.9, count = 4, y = 0.42 }: { radius?: number; count?: number; y?: number }) {
  const cables = useMemo(() => {
    const out: Vec3[][] = []
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const b = ((i + 1) / count) * Math.PI * 2
      out.push([
        [Math.cos(a) * radius, y, Math.sin(a) * radius],
        [Math.cos((a + b) / 2) * radius * 0.56, y + 0.09, Math.sin((a + b) / 2) * radius * 0.56],
        [Math.cos(b) * radius, y, Math.sin(b) * radius],
      ])
    }
    return out
  }, [radius, count, y])
  return (
    <group>
      {cables.map((points, i) => (
        <ClayCable key={i} points={points} color={i % 2 ? V6C.entCopper : V6C.brass} radius={0.018} />
      ))}
    </group>
  )
}

export function StickyNotes({
  count = 10,
  width = 1.1,
  height = 0.65,
  seed = 2,
  colors = [V6C.marigold, V6C.rose, V6C.moss, V6C.waterLight],
  ...transform
}: TransformProps & { count?: number; width?: number; height?: number; seed?: number; colors?: string[] }) {
  const instances = useMemo(() => {
    const rnd = seeded(seed)
    return Array.from({ length: count }, (_, i): InstanceTransform => ({
      position: [(rnd(i * 3) - 0.5) * width, (rnd(i * 3 + 1) - 0.5) * height, 0],
      rotation: [0, 0, (rnd(i * 3 + 2) - 0.5) * 0.18],
      scale: [0.13, 0.1, 0.012],
      color: colors[Math.floor(rnd(i * 7) * colors.length)],
    }))
  }, [count, width, height, seed, JSON.stringify(colors)])
  return (
    <group {...transform}>
      <InstancedBoxes instances={instances} color={V6C.marigold} castShadow={false} receiveShadow={false} />
    </group>
  )
}

export function TileFloor({ width = 5, depth = 4, tile = 0.5, colorA = V6C.paperDim, colorB = V6C.sand }: { width?: number; depth?: number; tile?: number; colorA?: string; colorB?: string }) {
  const instances = useMemo(() => {
    const out: InstanceTransform[] = []
    const nx = Math.floor(width / tile)
    const nz = Math.floor(depth / tile)
    for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) {
      out.push({
        position: [(x - nx / 2 + 0.5) * tile, 0.012, (z - nz / 2 + 0.5) * tile],
        scale: [tile * 0.96, 0.018, tile * 0.96],
        color: (x + z) % 2 ? colorA : colorB,
      })
    }
    return out
  }, [width, depth, tile, colorA, colorB])
  return <InstancedBoxes instances={instances} color={colorA} receiveShadow castShadow={false} />
}

export function PathStones({ count = 12, length = 5, seed = 5, ...transform }: TransformProps & { count?: number; length?: number; seed?: number }) {
  const instances = useMemo(() => {
    const rnd = seeded(seed)
    return Array.from({ length: count }, (_, i): InstanceTransform => ({
      position: [(rnd(i * 2) - 0.5) * 0.44, 0.035, -length / 2 + (i / Math.max(1, count - 1)) * length],
      rotation: [0, rnd(i * 5) * Math.PI, 0],
      scale: [0.22 + rnd(i) * 0.07, 0.045, 0.17 + rnd(i + 1) * 0.06],
      color: rnd(i * 3) > 0.5 ? V6C.stoneLight : V6C.stone,
    }))
  }, [count, length, seed])
  return (
    <group {...transform}>
      <InstancedBoxes instances={instances} color={V6C.stone} />
    </group>
  )
}
