import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ChapterDef, ZONE_RX, ZONE_RZ } from '../story/chapters'
import { useGame } from '../state'
import { AutoMerge } from '../../v5/world/AutoMerge'
import { CharacterKitAsset } from './StoryKit'

export const C = {
  cream: '#f3e9da', paper: '#fbf6ee', sand: '#e8d6b8', terracotta: '#d9825b', brick: '#b5654a',
  leaf: '#8fb36b', leafDark: '#6f9a55', moss: '#a7bd80', earth: '#b48a63', earthDark: '#8a6748',
  stone: '#c9bfb0', stoneLight: '#ddd5c6', wood: '#a87a52', woodLight: '#c99c6e', water: '#8fc1c9', ink: '#3b3330',
}

const matCache = new Map<string, THREE.MeshStandardMaterial>()
export function clay(color: string, emissive = 0) {
  const key = `${color}:${emissive}`
  let material = matCache.get(key)
  if (!material) {
    material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
      metalness: 0,
      emissive: emissive ? color : '#000000',
      emissiveIntensity: emissive,
    })
    matCache.set(key, material)
  }
  return material
}

const jsxMatCache = new Map<string, THREE.MeshStandardMaterial>()
/** Shared JSX material: identical props reuse one material so static baking can merge them. */
export function V6Mat(props: THREE.MeshStandardMaterialParameters) {
  const key = JSON.stringify(props)
  let material = jsxMatCache.get(key)
  if (!material) {
    material = new THREE.MeshStandardMaterial(props)
    jsxMatCache.set(key, material)
  }
  return <primitive object={material} attach="material" />
}

export type Transform = {
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
  color?: string
}

function applyInstance(mesh: THREE.InstancedMesh, index: number, item: Transform) {
  const object = new THREE.Object3D()
  object.position.set(...item.position)
  if (item.rotation) object.rotation.set(...item.rotation)
  if (Array.isArray(item.scale)) object.scale.set(...item.scale)
  else object.scale.setScalar(item.scale ?? 1)
  object.updateMatrix()
  mesh.setMatrixAt(index, object.matrix)
  if (item.color) mesh.setColorAt(index, new THREE.Color(item.color))
}

export function InstancedBoxes({ items, size = [1, 1, 1], color = C.stone, radius = 0.04 }: {
  items: Transform[]
  size?: [number, number, number]
  color?: string
  radius?: number
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    items.forEach((item, index) => applyInstance(ref.current, index, item))
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [items])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow>
      <boxGeometry args={[size[0], size[1], size[2], 2, 2, 2]} />
      <V6Mat color={color} roughness={0.9} metalness={0} />
    </instancedMesh>
  )
}

export function InstancedCylinders({ items, radius = 0.5, height = 1, color = C.stone, segments = 10 }: {
  items: Transform[]
  radius?: number
  height?: number
  color?: string
  segments?: number
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    items.forEach((item, index) => applyInstance(ref.current, index, item))
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [items])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius * 0.9, height, segments]} />
      <V6Mat color={color} roughness={0.9} metalness={0} />
    </instancedMesh>
  )
}

export function InstancedSpheres({ items, radius = 0.5, color = C.paper, segments = 12, castShadow = true, receiveShadow = true, basic = false }: {
  items: Transform[]
  radius?: number
  color?: string
  segments?: number
  castShadow?: boolean
  receiveShadow?: boolean
  basic?: boolean
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    items.forEach((item, index) => applyInstance(ref.current, index, item))
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [items])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow={castShadow} receiveShadow={receiveShadow}>
      <sphereGeometry args={[radius, segments, Math.max(8, Math.floor(segments * 0.66))]} />
      {basic ? <meshBasicMaterial color={color} toneMapped={false} /> : <V6Mat color={color} roughness={0.92} metalness={0} />}
    </instancedMesh>
  )
}

export function InstancedCones({ items, radius = 0.5, height = 1, color = C.leafDark, segments = 8 }: {
  items: Transform[]
  radius?: number
  height?: number
  color?: string
  segments?: number
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    items.forEach((item, index) => applyInstance(ref.current, index, item))
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [items])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow>
      <coneGeometry args={[radius, height, segments]} />
      <V6Mat color={color} roughness={0.92} metalness={0} />
    </instancedMesh>
  )
}

function seeded(seed: number) {
  let t = seed + 0x6d2b79f5
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function scatterRing(count: number, seed: number, radiusX = ZONE_RX * 0.86, radiusZ = ZONE_RZ * 0.86): Transform[] {
  const rnd = seeded(seed)
  const items: Transform[] = []
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rnd() * 0.2
    const r = 0.88 + rnd() * 0.08
    items.push({
      position: [Math.cos(a) * radiusX * r, 0.04, Math.sin(a) * radiusZ * r],
      rotation: [0, rnd() * Math.PI * 2, 0],
      scale: 0.7 + rnd() * 0.65,
      color: rnd() > 0.45 ? C.stone : '#d8c9ae',
    })
  }
  return items
}

export function pathStones(seed: number): Transform[] {
  const rnd = seeded(seed)
  const items: Transform[] = []
  for (let i = 0; i < 15; i++) {
    const z = 13.2 - i * 1.88
    items.push({
      position: [Math.sin(i * 0.72 + seed) * 0.34 + (rnd() - 0.5) * 0.16, 0.035, z],
      rotation: [0, rnd() * Math.PI, 0],
      scale: [1 + rnd() * 0.28, 1, 0.72 + rnd() * 0.25],
      color: rnd() > 0.42 ? '#d8c9ae' : C.stoneLight,
    })
  }
  return items
}

export function meadowTufts(count: number, seed: number): Transform[] {
  const rnd = seeded(seed)
  const items: Transform[] = []
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(rnd()) * 0.86
    const x = Math.cos(a) * ZONE_RX * r
    const z = Math.sin(a) * ZONE_RZ * r
    if (Math.abs(x) < 1.25 && Math.abs(z) < 13.8) continue
    items.push({
      position: [x, 0.16, z],
      rotation: [(rnd() - 0.5) * 0.28, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.28],
      scale: [0.55 + rnd() * 0.6, 0.72 + rnd() * 0.82, 0.55 + rnd() * 0.6],
      color: rnd() > 0.55 ? '#7da95e' : rnd() > 0.28 ? C.leaf : C.moss,
    })
  }
  return items
}

export function petalScatter(count: number, seed: number, accent: string): Transform[] {
  const rnd = seeded(seed)
  const items: Transform[] = []
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(rnd()) * 0.78
    const x = Math.cos(a) * ZONE_RX * r
    const z = Math.sin(a) * ZONE_RZ * r
    if (Math.abs(x) < 1.45 && Math.abs(z) < 13.5) continue
    items.push({
      position: [x, 0.105, z],
      scale: [0.55 + rnd() * 0.45, 0.34 + rnd() * 0.22, 0.55 + rnd() * 0.45],
      color: rnd() > 0.7 ? accent : rnd() > 0.42 ? '#f3e9da' : '#e9c986',
    })
  }
  return items
}

export function treePositions(count: number, seed: number, avoidCenter = 7): Transform[] {
  const rnd = seeded(seed)
  const items: Transform[] = []
  for (let i = 0; i < count * 3 && items.length < count; i++) {
    const x = (rnd() * 2 - 1) * ZONE_RX * 0.78
    const z = (rnd() * 2 - 1) * ZONE_RZ * 0.78
    if (Math.hypot(x, z) < avoidCenter || Math.abs(x) < 3.2) continue
    items.push({ position: [x, 0, z], rotation: [0, rnd() * Math.PI * 2, 0], scale: 0.85 + rnd() * 0.5 })
  }
  return items
}

export function Trees({ items, leaf = C.leafDark }: { items: Transform[]; leaf?: string }) {
  return (
    <group>
      <InstancedCylinders items={items.map((item) => ({ ...item, position: [item.position[0], 0.65 * (Array.isArray(item.scale) ? item.scale[1] : item.scale ?? 1), item.position[2]], scale: item.scale }))} radius={0.13} height={1.3} color={C.wood} segments={7} />
      <InstancedCones items={items.map((item) => ({ ...item, position: [item.position[0], 1.55 * (Array.isArray(item.scale) ? item.scale[1] : item.scale ?? 1), item.position[2]], scale: item.scale }))} radius={0.9} height={1.65} color={leaf} segments={9} />
    </group>
  )
}

export function ZoneGround({ chapter }: { chapter: ChapterDef }) {
  return (
    <group>
      <mesh position={[0, -0.22, 0]} scale={[ZONE_RX, 0.42, ZONE_RZ]} receiveShadow castShadow>
        <cylinderGeometry args={[1, 0.92, 1, 56]} />
        <V6Mat color={chapter.ground} roughness={0.94} metalness={0} />
      </mesh>
      <mesh position={[0, -0.78, 0]} scale={[ZONE_RX * 1.025, 1.42, ZONE_RZ * 1.025]} receiveShadow>
        <cylinderGeometry args={[1, 0.74, 1, 48, 1, true]} />
        <V6Mat color={C.earth} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.015, 0]} scale={[ZONE_RX * 0.55, 1, ZONE_RZ * 0.66]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 48]} />
        <V6Mat color="#d8c9ae" roughness={0.95} metalness={0} transparent opacity={0.26} />
      </mesh>
    </group>
  )
}

export function Bridge({ z, accent }: { z: number; accent: string }) {
  const planks = useMemo(() => {
    const items: Transform[] = []
    for (let i = 0; i < 13; i++) {
      items.push({ position: [0, -0.02, -5.4 + i * 0.9], scale: [1, 1, 1], color: i % 2 ? '#b99067' : '#c99c6e' })
    }
    return items
  }, [])
  const posts = useMemo(() => {
    const items: Transform[] = []
    for (const x of [-2.25, 2.25]) {
      for (const postZ of [-4.7, -2.35, 0, 2.35, 4.7]) {
        items.push({ position: [x, 0.38, postZ], scale: [1, 1, 1], color: C.wood })
      }
    }
    return items
  }, [])
  const postCaps = useMemo(() => posts.map((post, index) => ({
    position: [post.position[0], 0.79, post.position[2]] as [number, number, number],
    scale: 0.9 + (index % 3) * 0.08,
    color: index % 2 ? accent : '#e4c990',
  })), [accent, posts])
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[4.7, 0.22, 11.6]} />
        <V6Mat color={C.earthDark} roughness={0.92} />
      </mesh>
      <InstancedBoxes items={planks} size={[4.35, 0.13, 0.72]} color={C.woodLight} />
      <InstancedCylinders items={posts} radius={0.07} height={0.76} color={C.wood} segments={8} />
      <InstancedSpheres items={postCaps} radius={0.095} color={accent} segments={10} />
      {[-2.25, 2.25].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.73, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 11.2, 10]} />
            <V6Mat color={accent} roughness={0.85} />
          </mesh>
          <mesh position={[x, 0.43, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 11.0, 8]} />
            <V6Mat color={C.wood} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

const labelWorldPos = new THREE.Vector3()
export function Label({ text, position, rotation = [0, 0, 0], width = 2.4, color = C.paper, ink = C.ink }: {
  text: string
  position: [number, number, number]
  rotation?: [number, number, number]
  width?: number
  color?: string
  ink?: string
}) {
  const meshRef = useRef<THREE.Mesh>(null!)
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 160
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = color
    roundRect(ctx, 18, 18, canvas.width - 36, canvas.height - 36, 28)
    ctx.fill()
    ctx.strokeStyle = 'rgba(59,51,48,0.18)'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.fillStyle = ink
    ctx.font = '500 42px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 72)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }, [text, color, ink])
  const height = width * 0.3125
  useFrame(({ camera }) => {
    const mesh = meshRef.current
    if (!mesh) return
    mesh.getWorldPosition(labelWorldPos)
    const distance = camera.position.distanceTo(labelWorldPos)
    const material = mesh.material as THREE.MeshBasicMaterial
    material.opacity = Math.max(0, Math.min(1, (distance - 3.8) / 2.8))
  })
  return (
    <mesh ref={meshRef} position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  )
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const characterWorldPos = new THREE.Vector3()

export function ClayFigure({ color, accent, scale = 1, role, speaking = false }: {
  color: string
  accent: string
  scale?: number
  role?: string
  speaking?: boolean
}) {
  const group = useRef<THREE.Group>(null!)
  const { camera } = useThree()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    group.current.position.y = Math.sin(t * 1.7 + color.length) * (speaking ? 0.032 : 0.018)
    group.current.rotation.z = speaking ? Math.sin(t * 5.2) * 0.018 : Math.sin(t * 0.9 + color.length) * 0.006
    group.current.getWorldPosition(characterWorldPos)
    const dx = camera.position.x - characterWorldPos.x
    const dz = camera.position.z - characterWorldPos.z
    group.current.rotation.y = Math.atan2(dx, dz) + Math.PI
  })
  const skin = '#c99468'
  const pants = '#344048'
  const roleText = role?.toLowerCase() ?? ''
  const studentLike = roleText.includes('student')
  const researcherLike = roleText.includes('technical reflection') || roleText.includes('research archetype')
  const guideLike = roleText.includes('guide') || roleText.includes('teacher')
  const judgeLike = roleText.includes('judge')
  const machineLike = roleText.includes('machine')
  const customerLike = roleText.includes('customer') || roleText.includes('user archetype')
  return (
    <group ref={group} scale={scale}>
      <AutoMerge>
      {[-0.11, 0.11].map((x) => (
        <mesh key={`leg-${x}`} position={[x, 0.31, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.42, 4, 8]} />
          <V6Mat color={pants} roughness={0.9} />
        </mesh>
      ))}
      {[-0.13, 0.13].map((x) => (
        <mesh key={`foot-${x}`} position={[x, 0.065, -0.055]} castShadow>
          <boxGeometry args={[0.17, 0.09, 0.28]} />
          <V6Mat color={C.ink} roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, 0.83, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.47, 6, 14]} />
        <V6Mat color={accent} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.02, -0.18]} castShadow>
        <boxGeometry args={[0.22, 0.18, 0.06]} />
        <V6Mat color={color} roughness={0.88} />
      </mesh>
      {[-0.3, 0.3].map((x) => (
        <group key={`arm-${x}`} position={[x, 0.86, 0]} rotation={[0.08, 0, x > 0 ? -0.16 : 0.16]}>
          <mesh position={[0, -0.02, 0]} castShadow>
            <capsuleGeometry args={[0.066, 0.22, 4, 8]} />
            <V6Mat color={accent} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.22, 4, 8]} />
            <V6Mat color={skin} roughness={0.86} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.24, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.09, 0.14, 10]} />
        <V6Mat color={skin} roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.46, 0]} castShadow>
        <sphereGeometry args={[0.255, 20, 14]} />
        <V6Mat color={skin} roughness={0.86} />
      </mesh>
      {!machineLike && (
        <group>
          <mesh position={[0, 1.59, 0.02]} scale={[1.02, 0.53, 0.98]} castShadow>
            <sphereGeometry args={[0.26, 18, 10]} />
            <V6Mat color={color} roughness={0.88} />
          </mesh>
          <mesh position={[0, 1.53, -0.205]} scale={[0.82, 0.22, 0.32]} castShadow>
            <sphereGeometry args={[0.18, 14, 8]} />
            <V6Mat color={color} roughness={0.88} />
          </mesh>
        </group>
      )}
      {[-0.088, 0.088].map((x) => (
        <mesh key={`eye-${x}`} position={[x, 1.47, -0.232]}>
          <sphereGeometry args={[0.023, 8, 6]} />
          <meshBasicMaterial color={C.ink} />
        </mesh>
      ))}
      <mesh position={[0, 1.42, -0.25]} castShadow>
        <sphereGeometry args={[0.028, 8, 6]} />
        <V6Mat color="#b87e55" roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.35, -0.238]}>
        <boxGeometry args={[0.09, 0.012, 0.012]} />
        <meshBasicMaterial color="#6f4638" />
      </mesh>

      {studentLike && (
        <>
          <CharacterKitAsset name="Asset_StudentBackpack" position={[0, 0.42, 0.24]} scale={0.68} />
          {[-0.13, 0.13].map((x) => (
            <mesh key={`backpack-strap-${x}`} position={[x, 0.98, -0.238]} rotation={[0.04, 0, x > 0 ? -0.1 : 0.1]} castShadow>
              <boxGeometry args={[0.052, 0.43, 0.026]} />
              <V6Mat color="#536a50" roughness={0.9} />
            </mesh>
          ))}
        </>
      )}
      {researcherLike && (
          <CharacterKitAsset name="Asset_ResearcherSpectacles" position={[0, 1.29, -0.235]} scale={0.62} />
      )}
      {guideLike && (
        <>
          <CharacterKitAsset name="Asset_MentorShawl" position={[0, 0.76, 0]} rotation={[0, Math.PI, 0]} scale={1} />
          <CharacterKitAsset name="Asset_WorkshopPointerStick" position={[0.31, 0.76, -0.14]} rotation={[0.2, 0, -0.32]} scale={0.52} />
        </>
      )}
      {judgeLike && (
        <group position={[0.31, 0.82, -0.16]} rotation={[0.18, -0.18, -0.12]}>
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.28, 0.025]} />
            <V6Mat color={C.paper} roughness={0.9} />
          </mesh>
          {[0.06, 0, -0.06].map((y) => (
            <mesh key={y} position={[0, y, -0.016]}>
              <boxGeometry args={[0.13, 0.009, 0.006]} />
              <meshBasicMaterial color={C.ink} />
            </mesh>
          ))}
        </group>
      )}
      {machineLike && (
        <>
          <CharacterKitAsset name="Asset_EngineerCap" position={[0, 1.57, 0]} rotation={[0, Math.PI, 0]} scale={0.78} />
          <CharacterKitAsset name="Asset_TinyGpuServerToken" position={[0.29, 0.66, -0.2]} rotation={[0.15, Math.PI - 0.18, 0.12]} scale={0.5} />
        </>
      )}
      {customerLike && (
          <CharacterKitAsset name="Asset_FounderHeadphones" position={[0, 1.18, 0]} scale={1.22} />
      )}
      </AutoMerge>
    </group>
  )
}

export function CharacterNode({ chapter, character }: { chapter: ChapterDef; character: ChapterDef['characters'][number] }) {
  const speaking = useGame((state) => state.dialogue?.speaker === character.name)
  return (
    <group position={[character.position[0], 0, chapterZLocal(chapter, character.position[2])]}>
      <ClayFigure color={character.color} accent={character.accent} role={character.role} scale={character.scale} speaking={speaking} />
    </group>
  )
}

function chapterZLocal(_chapter: ChapterDef, z: number) {
  return z
}

export function InteractionNode({ chapter, interaction }: { chapter: ChapterDef; interaction: ChapterDef['interactions'][number] }) {
  const flags = useGame((state) => state.flags)
  const mechanicComplete = useGame((state) => !!state.chapters[chapter.id])
  const interactionActive = !!flags[interaction.flag ?? `seen-${interaction.id}`]
  const active = interaction.kind === 'mechanic' ? mechanicComplete : interactionActive
  const ref = useRef<THREE.Group>(null!)
  const wasActive = useRef(active)
  const [burstNonce, setBurstNonce] = useState(0)
  useEffect(() => {
    if (active && !wasActive.current) setBurstNonce((nonce) => nonce + 1)
    wasActive.current = active
  }, [active])
  useEffect(() => {
    if (!burstNonce) return
    const timer = window.setTimeout(() => setBurstNonce(0), 1450)
    return () => window.clearTimeout(timer)
  }, [burstNonce])
  useFrame(({ clock }) => {
    if (interaction.kind === 'memory' || interaction.kind === 'mechanic') {
      ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.75 + interaction.position[0]) * 0.08
      ref.current.position.y = interaction.position[1] + Math.sin(clock.elapsedTime * 1.35 + interaction.position[2]) * 0.035
    }
  })
  return (
    <group ref={ref} position={interaction.position}>
      {interaction.kind === 'lamp' && <LampVisual active={active} accent={chapter.accent} />}
      {interaction.kind === 'sensor' && <SensorVisual active={active} accent={chapter.accent} />}
      {interaction.kind === 'artifact' && <ArtifactVisual active={active} accent={chapter.accent} />}
      {interaction.kind === 'memory' && <MemoryVisual active={active} accent={chapter.accent} />}
      {interaction.kind === 'mechanic' && <MechanicVisual active={mechanicComplete} accent={chapter.accent} />}
      {burstNonce > 0 && <ActivationBurst key={burstNonce} accent={chapter.accent} />}
    </group>
  )
}


function ActivationBurst({ accent }: { accent: string }) {
  const group = useRef<THREE.Group>(null!)
  const ringMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }), [accent])
  const particleMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: C.paper, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), [])
  const particleRefs = useRef<(THREE.Mesh | null)[]>([])
  const seeds = useMemo(() => Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * Math.PI * 2 + (index % 3) * 0.18
    return {
      x: Math.cos(angle),
      z: Math.sin(angle),
      y: 0.45 + (index % 4) * 0.18,
      size: 0.024 + (index % 3) * 0.007,
      speed: 0.46 + (index % 5) * 0.08,
    }
  }), [])
  const started = useRef<number | null>(null)
  useFrame(({ clock }) => {
    if (started.current === null) started.current = clock.elapsedTime
    const age = clock.elapsedTime - started.current
    const t = Math.min(1, age / 1.05)
    const ease = 1 - Math.pow(1 - t, 2.4)
    group.current.scale.setScalar(0.65 + ease * 1.45)
    group.current.rotation.y = ease * 0.8
    ringMaterial.opacity = (1 - t) * 0.5
    particleMaterial.opacity = (1 - t) * 0.86
    seeds.forEach((seed, index) => {
      const mesh = particleRefs.current[index]
      if (!mesh) return
      mesh.position.set(seed.x * seed.speed * ease, seed.y * ease - t * t * 0.28, seed.z * seed.speed * ease)
      mesh.scale.setScalar(seed.size * (1 - t * 0.35))
    })
  })
  useEffect(() => () => {
    ringMaterial.dispose()
    particleMaterial.dispose()
  }, [ringMaterial, particleMaterial])
  return (
    <group ref={group} userData={{ noMerge: true }}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={ringMaterial}>
        <torusGeometry args={[0.32, 0.014, 8, 36]} />
      </mesh>
      {seeds.map((seed, index) => (
        <mesh key={index} ref={(node) => { particleRefs.current[index] = node }} material={particleMaterial}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
      ))}
    </group>
  )
}

function LampVisual({ active, accent }: { active: boolean; accent: string }) {
  return (
    <group>
      <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.026, 8, 30]} />
        <meshBasicMaterial color={active ? accent : C.stoneLight} transparent opacity={active ? 0.9 : 0.42} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh castShadow>
        <sphereGeometry args={[0.085, 12, 8]} />
        <V6Mat color={active ? accent : C.stoneLight} emissive={active ? accent : '#000000'} emissiveIntensity={active ? 0.9 : 0} roughness={0.75} />
      </mesh>
      {active && <pointLight color={accent} intensity={0.7} distance={4.2} />}
    </group>
  )
}

function SensorVisual({ active, accent }: { active: boolean; accent: string }) {
  return (
    <group>
      <mesh position={[0, -0.45, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.9, 8]} />
        <V6Mat color={C.ink} roughness={0.8} />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[0.26, 0.18, 0.18]} />
        <V6Mat color={active ? accent : C.stone} emissive={active ? accent : '#000000'} emissiveIntensity={active ? 0.5 : 0} roughness={0.82} />
      </mesh>
      <mesh position={[0.17, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 0.22, 8]} />
        <V6Mat color={active ? accent : C.stoneLight} roughness={0.82} />
      </mesh>
      {[-0.096, 0.096].map((z) => [-0.055, 0, 0.055].map((x) => (
        <mesh key={`${x}:${z}`} position={[x, 0.025, z]}>
          <sphereGeometry args={[0.016, 8, 6]} />
          <meshBasicMaterial color={active ? accent : '#e7eee2'} transparent opacity={active ? 0.95 : 0.62} toneMapped={false} />
        </mesh>
      )))}
    </group>
  )
}

function ArtifactVisual({ active, accent }: { active: boolean; accent: string }) {
  return (
    <group>
      <mesh rotation={[-0.18, 0.35, 0]} castShadow>
        <boxGeometry args={[0.46, 0.1, 0.34]} />
        <V6Mat color={active ? accent : C.paper} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.065, 0]} rotation={[-0.18, 0.35, 0]}>
        <boxGeometry args={[0.34, 0.012, 0.2]} />
        <V6Mat color={active ? C.paper : accent} roughness={0.86} />
      </mesh>
    </group>
  )
}

function MemoryVisual({ active, accent }: { active: boolean; accent: string }) {
  return (
    <group>
      <mesh rotation={[-0.35, 0.2, 0.08]} castShadow>
        <boxGeometry args={[0.42, 0.025, 0.3]} />
        <V6Mat color={active ? accent : C.paper} roughness={0.88} />
      </mesh>
      {[-0.07, 0, 0.07].map((z, index) => (
        <mesh key={z} position={[0.015, 0.026, z]} rotation={[-0.35, 0.2, 0.08]}>
          <boxGeometry args={[0.22 - index * 0.035, 0.005, 0.008]} />
          <meshBasicMaterial color={active ? C.paper : accent} transparent opacity={active ? 0.82 : 0.34} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.31, 0.012, 8, 32]} />
        <meshBasicMaterial color={accent} transparent opacity={active ? 0.58 : 0.32} />
      </mesh>
    </group>
  )
}

function MechanicVisual({ active, accent }: { active: boolean; accent: string }) {
  return (
    <group>
      <mesh position={[0, -0.25, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.5, 0.18, 20]} />
        <V6Mat color={active ? accent : C.woodLight} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.34, 0.022, 8, 36]} />
        <V6Mat color={active ? accent : C.paper} emissive={active ? accent : '#000000'} emissiveIntensity={active ? 0.5 : 0} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.16, 0]} castShadow>
        <icosahedronGeometry args={[0.13, 0]} />
        <V6Mat color={active ? accent : C.paper} emissive={active ? accent : '#000000'} emissiveIntensity={active ? 0.65 : 0.08} roughness={0.8} />
      </mesh>
    </group>
  )
}


function GateBars({ open }: { open: boolean }) {
  const group = useRef<THREE.Group>(null!)
  const openedAt = useRef<number | null>(null)
  const seenClosed = useRef(!open)
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: C.paper, roughness: 0.9, metalness: 0, transparent: true, opacity: 1 }), [])
  useFrame(({ clock }) => {
    const now = clock.elapsedTime
    if (!open) {
      openedAt.current = null
      seenClosed.current = true
    }
    if (open && seenClosed.current && openedAt.current === null) openedAt.current = now
    const start = openedAt.current ?? now
    const t = open ? (seenClosed.current ? Math.min(1, (now - start) / 0.9) : 1) : 0
    const ease = 1 - Math.pow(1 - t, 3)
    group.current.position.y = ease * 2.15
    group.current.scale.y = 1 - ease * 0.22
    material.opacity = 1 - ease
    group.current.visible = ease < 0.995
  })
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const items = useMemo(() => [-1.28, -0.43, 0.43, 1.28].map((x) => ({ position: [x, 1.12, 0] as [number, number, number] })), [])
  useLayoutEffect(() => {
    items.forEach((item, index) => applyInstance(mesh.current, index, item))
    mesh.current.instanceMatrix.needsUpdate = true
  }, [items])
  return (
    <group ref={group} userData={{ noMerge: true }}>
      <instancedMesh ref={mesh} args={[undefined, undefined, items.length]} castShadow receiveShadow material={material}>
        <boxGeometry args={[0.12, 1.9, 0.08, 2, 2, 2]} />
      </instancedMesh>
    </group>
  )
}

export function Gate({ chapter, z }: { chapter: ChapterDef; z: number }) {
  const open = useGame((state) => !!state.chapters[chapter.id])
  return (
    <group position={[0, 0, z]}>
      {[-2.15, 2.15].map((x) => (
        <mesh key={x} position={[x, 1.18, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.2, 2.35, 10]} />
          <V6Mat color={chapter.accent} roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, 2.35, 0]} castShadow>
        <boxGeometry args={[4.7, 0.28, 0.28]} />
        <V6Mat color={chapter.accent} roughness={0.88} />
      </mesh>
      <GateBars open={open} />
      {open && (
        <mesh position={[0, 1.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.55, 0.018, 8, 56]} />
          <meshBasicMaterial color={chapter.accent} transparent opacity={0.28} />
        </mesh>
      )}
    </group>
  )
}

const pulseObject = new THREE.Object3D()
export function LifePulses({ seed, accent, count = 9, urban = false }: { seed: number; accent: string; count?: number; urban?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const seeds = useMemo(() => {
    const rnd = seeded(seed)
    return Array.from({ length: count }, (_, i) => ({
      phase: rnd() * Math.PI * 2,
      radiusX: (urban ? 4.5 : 6.5) + rnd() * (urban ? 3.5 : 5.2),
      radiusZ: (urban ? 4.8 : 6.8) + rnd() * (urban ? 3.8 : 5.3),
      height: 0.7 + rnd() * 2.4,
      speed: 0.12 + rnd() * 0.22 + i * 0.004,
      scale: 0.45 + rnd() * 0.55,
    }))
  }, [count, seed, urban])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    for (let i = 0; i < seeds.length; i++) {
      const p = seeds[i]
      const a = p.phase + t * p.speed
      pulseObject.position.set(Math.cos(a) * p.radiusX, p.height + Math.sin(t * 0.9 + p.phase) * 0.12, Math.sin(a) * p.radiusZ)
      pulseObject.scale.setScalar(p.scale)
      pulseObject.updateMatrix()
      ref.current.setMatrixAt(i, pulseObject.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, seeds.length]}>
      <sphereGeometry args={[0.045, 8, 6]} />
      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} roughness={0.8} transparent opacity={0.72} />
    </instancedMesh>
  )
}



let softPointTexture: THREE.CanvasTexture | null = null

function getSoftPointTexture() {
  if (softPointTexture || typeof document === 'undefined') return softPointTexture
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const gradient = ctx.createRadialGradient(32, 32, 4, 32, 32, 30)
  gradient.addColorStop(0, 'rgba(255,255,255,0.92)')
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.42)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  softPointTexture = new THREE.CanvasTexture(canvas)
  softPointTexture.needsUpdate = true
  return softPointTexture
}

export function DustPoints({ count = 90, seed = 1, color = '#fbf6ee', opacity = 0.36, smoke = false }: {
  count?: number
  seed?: number
  color?: string
  opacity?: number
  smoke?: boolean
}) {
  const geometry = useMemo(() => {
    const rnd = seeded(seed)
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rnd() * 2 - 1) * ZONE_RX * 0.86
      positions[i * 3 + 1] = smoke ? 0.3 + rnd() * 3.8 : 0.35 + rnd() * 2.8
      positions[i * 3 + 2] = (rnd() * 2 - 1) * ZONE_RZ * 0.86
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [count, seed, smoke])
  const ref = useRef<THREE.Points>(null!)
  useFrame(({ clock }) => {
    ref.current.rotation.y = Math.sin(clock.elapsedTime * (smoke ? 0.025 : 0.05) + seed) * (smoke ? 0.025 : 0.06)
  })
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color={color} size={smoke ? 0.18 : 0.055} transparent opacity={opacity} depthWrite={false} sizeAttenuation map={getSoftPointTexture()} alphaTest={0.01} />
    </points>
  )
}
