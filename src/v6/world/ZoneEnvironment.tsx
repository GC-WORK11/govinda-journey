import { useMemo } from 'react'
import * as THREE from 'three'
import { ChapterDef, ZONE_RX, ZONE_RZ } from '../story/chapters'
import { useGame } from '../state'
import { AutoMerge } from '../../v5/world/AutoMerge'
import {
  C, DustPoints, InstancedBoxes, InstancedCylinders, InteractionNode, CharacterNode, Label, Transform,
  Trees, ZoneGround, scatterRing, treePositions, V6Mat, InstancedCones, InstancedSpheres, meadowTufts, pathStones, petalScatter,
} from './primitives'

export function ZoneEnvironment({ chapter }: { chapter: ChapterDef }) {
  const currentChapter = useGame((state) => state.currentChapter)
  const visible = Math.abs(chapter.index - currentChapter) <= 1
  const tufts = useMemo(() => {
    const urban = chapter.index >= 3
    return meadowTufts(urban ? 36 : 68, chapter.index * 91 + 17).filter((item) => {
      if (!urban) return true
      const nx = item.position[0] / ZONE_RX
      const nz = item.position[2] / ZONE_RZ
      return nx * nx + nz * nz > 0.48
    })
  }, [chapter.index])
  const petals = useMemo(() => {
    const urban = chapter.index >= 3
    return petalScatter(urban ? 14 : 30, chapter.index * 47 + 23, chapter.accent).filter((item) => {
      if (!urban) return true
      const nx = item.position[0] / ZONE_RX
      const nz = item.position[2] / ZONE_RZ
      return nx * nx + nz * nz > 0.55
    })
  }, [chapter.index, chapter.accent])
  const stones = useMemo(() => pathStones(chapter.index * 19 + 5), [chapter.index])
  if (!visible) return null
  return (
    <group>
      <AutoMerge>
        <ZoneGround chapter={chapter} />
        <InstancedBoxes items={scatterRing(22, chapter.index * 31 + 8)} size={[0.34, 0.11, 0.24]} color={C.stone} />
        <ChapterDetails chapter={chapter} />
      </AutoMerge>
      <InstancedCylinders items={stones} radius={0.42} height={0.055} color={C.stoneLight} segments={12} />
      <InstancedCones items={tufts} radius={0.07} height={0.34} color={C.leaf} segments={5} />
      <InstancedSpheres items={petals} radius={0.07} color={C.paper} segments={8} />
      {chapter.interactions.map((interaction) => <InteractionNode key={interaction.id} chapter={chapter} interaction={interaction} />)}
      {chapter.characters.map((character) => <CharacterNode key={character.id} chapter={chapter} character={character} />)}
    </group>
  )
}

function ChapterDetails({ chapter }: { chapter: ChapterDef }) {
  switch (chapter.id) {
    case 'origin': return <OriginDetails />
    case 'iit': return <IitDetails />
    case 'weekend': return <WeekendDetails />
    case 'alive': return <AliveDetails />
    case 'signflow': return <SignFlowDetails />
    case 'ent': return <EntDetails />
    case 'coagent': return <CoAgentDetails />
    case 'workshop': return <WorkshopDetails />
  }
}

function OriginDetails() {
  const trees = useMemo(() => treePositions(8, 11), [])
  return (
    <group>
      <Trees items={trees} leaf="#7da95e" />
      <group position={[-8.3, 0, -5.0]}>
        <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 2.0, 3.7]} />
          <V6Mat color="#dfc7a5" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[3.8, 1.8, 4]} />
          <V6Mat color={C.brick} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.82, 1.88]} castShadow>
          <boxGeometry args={[1.0, 1.55, 0.08]} />
          <V6Mat color={C.wood} roughness={0.88} />
        </mesh>
        {[-1.55, 1.55].map((x) => (
          <mesh key={x} position={[x, 1.25, 1.9]}>
            <boxGeometry args={[0.82, 0.72, 0.06]} />
            <V6Mat color="#f7e7bd" emissive="#f1c879" emissiveIntensity={0.12} roughness={0.8} />
          </mesh>
        ))}
      </group>
      <group position={[6.8, 0, -4.15]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[2.1, 0.18, 1.0]} />
          <V6Mat color={C.woodLight} roughness={0.88} />
        </mesh>
        {[-0.75, 0.75].map((x) => <mesh key={x} position={[x, 0.25, 0]} castShadow><boxGeometry args={[0.12, 0.55, 0.12]} /><V6Mat color={C.wood} roughness={0.9} /></mesh>)}
        <mesh position={[0.15, 1.0, -0.18]} rotation={[-0.08, 0, 0]} castShadow>
          <boxGeometry args={[1.2, 0.74, 0.08]} />
          <V6Mat color="#e9eef0" emissive="#cfe3e8" emissiveIntensity={0.22} roughness={0.75} />
        </mesh>
      </group>
      <Label text="begin small" position={[-4.8, 2.55, 8.2]} rotation={[0, Math.PI * 0.88, 0]} width={2.4} />
      <DustPoints count={90} seed={3} color="#fff2c9" opacity={0.42} />
    </group>
  )
}

function IitDetails() {
  const trees = useMemo(() => treePositions(7, 27), [])
  const columns = useMemo(() => [-8.9, -7.1, -5.3, -3.5, 3.8, 5.6, 7.4, 9.2].map((x) => ({
    position: [x, 1.1, -6.35] as [number, number, number], scale: 1,
  })), [])
  return (
    <group>
      <Trees items={trees} leaf="#6f9a55" />
      {[-6.5, 6.5].map((x, i) => (
        <group key={x} position={[x, 0, -8.2]}>
          <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[i ? 7.4 : 8.2, 2.4, 2.7]} />
            <V6Mat color={i ? '#d9c3a3' : '#e5d1b5'} roughness={0.91} />
          </mesh>
          <mesh position={[0, 2.55, 0.15]} castShadow>
            <boxGeometry args={[i ? 7.8 : 8.6, 0.34, 3.0]} />
            <V6Mat color={C.brick} roughness={0.9} />
          </mesh>
          {[-2.4, 0, 2.4].map((wx) => (
            <mesh key={wx} position={[wx, 1.35, 1.39]}>
              <boxGeometry args={[0.9, 0.74, 0.06]} />
              <V6Mat color="#d9e5e7" emissive="#bcd4da" emissiveIntensity={0.08} roughness={0.82} />
            </mesh>
          ))}
        </group>
      ))}
      <InstancedCylinders items={columns} radius={0.13} height={2.2} color={C.stoneLight} segments={10} />
      <group position={[0.2, 0, -5.5]}>
        <mesh position={[0, 0.55, 0]} castShadow><boxGeometry args={[1.6, 0.16, 0.8]} /><V6Mat color={C.woodLight} roughness={0.88} /></mesh>
        <mesh position={[0, 0.92, -0.1]} rotation={[-0.08, 0, 0]} castShadow><boxGeometry args={[1.05, 0.56, 0.07]} /><V6Mat color="#263238" emissive="#9cc7c9" emissiveIntensity={0.22} roughness={0.78} /></mesh>
      </group>
      <group position={[7.3, 0, 3.8]}>
        <mesh position={[0, 0.42, 0]} castShadow><boxGeometry args={[3.0, 0.18, 0.72]} /><V6Mat color={C.woodLight} roughness={0.9} /></mesh>
        {[-1.1, 1.1].map((x) => <mesh key={x} position={[x, 0.2, 0]} castShadow><boxGeometry args={[0.13, 0.4, 0.13]} /><V6Mat color={C.wood} roughness={0.9} /></mesh>)}
      </group>
      <group position={[-3.8, 0.52, 2.0]} rotation={[0, 0.45, 0]}>
        {[0, 0.72].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.28, 0.025, 8, 20]} /><V6Mat color={C.ink} roughness={0.82} /></mesh>)}
        <mesh position={[0.36, 0.05, 0]} rotation={[0, 0, -0.2]}><boxGeometry args={[0.7, 0.05, 0.05]} /><V6Mat color="#64736f" roughness={0.82} /></mesh>
      </group>
      <Label text="IIT Patna" position={[0, 2.65, -5.7]} width={3.2} />
      <DustPoints count={70} seed={8} color="#eff7df" opacity={0.28} />
    </group>
  )
}

function WeekendDetails() {
  const trees = useMemo(() => treePositions(5, 39), [])
  return (
    <group>
      <Trees items={trees} leaf="#8aa856" />
      <group position={[0, 0, -4.15]}>
        <mesh position={[0, 0.58, 0]} castShadow receiveShadow><boxGeometry args={[6.0, 0.22, 1.55]} /><V6Mat color={C.woodLight} roughness={0.88} /></mesh>
        {[-2.55, 2.55].map((x) => <mesh key={x} position={[x, 0.28, 0]} castShadow><boxGeometry args={[0.18, 0.58, 0.18]} /><V6Mat color={C.wood} roughness={0.9} /></mesh>)}
        {[-1.75, 0, 1.75].map((x, i) => (
          <group key={x} position={[x, 1.17, -0.18]} rotation={[-0.06, 0, 0]}>
            <mesh castShadow><boxGeometry args={[1.34, 0.78, 0.08]} /><V6Mat color={i === 0 ? '#e7eef0' : i === 1 ? '#efe4c8' : '#e9e0ef'} emissive={i === 1 ? '#e0a458' : '#8fc1c9'} emissiveIntensity={0.12} roughness={0.78} /></mesh>
            <mesh position={[0, -0.49, 0.04]}><boxGeometry args={[0.12, 0.32, 0.08]} /><V6Mat color={C.ink} roughness={0.8} /></mesh>
          </group>
        ))}
      </group>
      <Label text="weekend desk" position={[0, 2.45, -4.0]} width={2.8} />
      <ScreenTotem position={[-6.9, 0, -1.8]} title="Doorway" color="#e7eef0" />
      <ScreenTotem position={[6.6, 0, -1.9]} title="Chalk" color="#f1dfc2" />
      <group position={[0, 0, 6.9]}>
        {[-2.8, 0, 2.8].map((x, i) => (
          <mesh key={x} position={[x, 0.6, 0]} castShadow>
            <boxGeometry args={[1.2, 1.2, 0.9]} />
            <V6Mat color={i === 1 ? '#dfc7a5' : '#d6c3a7'} roughness={0.9} />
          </mesh>
        ))}
      </group>
      <DustPoints count={70} seed={15} color="#ffe0a8" opacity={0.3} />
    </group>
  )
}

function ScreenTotem({ position, title, color }: { position: [number, number, number]; title: string; color: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow><cylinderGeometry args={[0.09, 0.12, 1.5, 8]} /><V6Mat color={C.wood} roughness={0.88} /></mesh>
      <mesh position={[0, 1.45, 0]} castShadow><boxGeometry args={[1.5, 0.9, 0.1]} /><V6Mat color={color} emissive={color} emissiveIntensity={0.12} roughness={0.78} /></mesh>
      <Label text={title} position={[0, 1.45, -0.06]} width={1.25} />
    </group>
  )
}

function AliveDetails() {
  const flags = useGame((state) => state.flags)
  const placed = ['alive-sensor-0', 'alive-sensor-1', 'alive-sensor-2'].filter((flag) => flags[flag]).length
  const smokeOpacity = Math.max(0.12, 0.52 - placed * 0.13)
  return (
    <group>
      <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.6, 25]} />
        <V6Mat color="#b7aa91" roughness={0.94} />
      </mesh>
      {[-8.7, 8.7].map((x, side) => (
        <group key={x} position={[x, 0, -5.1]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[side ? -0.2 * i : 0.2 * i, 0.75 + i * 0.45, i * 1.05]} castShadow receiveShadow>
              <boxGeometry args={[4.6 - i * 0.45, 1.5, 1.8]} />
              <V6Mat color={i % 2 ? '#c9b294' : '#d7c3a6'} roughness={0.92} />
            </mesh>
          ))}
        </group>
      ))}
      {[-4.4, 4.4].map((x) => (
        <group key={x} position={[x, 0, 0.8]}>
          <mesh position={[0, 0.9, 0]} castShadow><cylinderGeometry args={[0.08, 0.1, 1.8, 8]} /><V6Mat color={C.ink} roughness={0.82} /></mesh>
          <mesh position={[0, 1.82, 0]}><sphereGeometry args={[0.18, 12, 8]} /><V6Mat color="#f4d79b" emissive="#f4c86c" emissiveIntensity={0.5} roughness={0.8} /></mesh>
          <pointLight position={[0, 1.8, 0]} color="#f4c86c" intensity={0.45} distance={5} />
        </group>
      ))}
      <mesh position={[0, 0.035, 8.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.5, 5.5]} />
        <meshBasicMaterial color="#8fc1c9" transparent opacity={placed / 3 * 0.48} />
      </mesh>
      <Label text="street by street" position={[0, 2.35, -5.3]} width={3.0} />
      <DustPoints count={170} seed={24} color="#b8b2a0" opacity={smokeOpacity} smoke />
    </group>
  )
}

function SignFlowDetails() {
  return (
    <group>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[8.3, 48]} />
        <V6Mat color="#d9c7a8" roughness={0.94} />
      </mesh>
      <group position={[0.2, 0, -3.65]}>
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow><cylinderGeometry args={[2.0, 2.2, 0.22, 32]} /><V6Mat color={C.woodLight} roughness={0.88} /></mesh>
        <mesh position={[0, 0.24, 0]} castShadow><cylinderGeometry args={[0.28, 0.34, 0.48, 12]} /><V6Mat color={C.wood} roughness={0.9} /></mesh>
      </group>
      {[-4.8, 0, 4.8].map((x, i) => (
        <group key={x} position={[x, 0, -7.0]} rotation={[0, x * -0.05, 0]}>
          <mesh position={[0, 1.35, 0]} castShadow><boxGeometry args={[1.45, 1.45, 0.12]} /><V6Mat color={i === 0 ? '#efe0c9' : i === 1 ? '#e6d4c2' : '#e8d6b8'} roughness={0.88} /></mesh>
          <HandGlyph x={0} y={1.36} z={-0.09} accent="#d07a5a" variant={i} />
        </group>
      ))}
      <ScreenTotem position={[-6.8, 0, 0.8]} title="camera" color="#e6eef0" />
      <ScreenTotem position={[6.8, 0, 0.6]} title="output" color="#f0dfc8" />
      <Label text="we sign with you" position={[0, 2.6, -6.8]} width={3.8} />
      <DustPoints count={65} seed={33} color="#fff1dc" opacity={0.28} />
    </group>
  )
}

function HandGlyph({ x, y, z, accent, variant }: { x: number; y: number; z: number; accent: string; variant: number }) {
  const fingerRot = [-0.36, -0.15, 0, 0.15, 0.36]
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, -0.14, 0]} scale={[0.8, 1.05, 0.24]}>
        <sphereGeometry args={[0.24, 14, 10]} />
        <V6Mat color={accent} roughness={0.86} />
      </mesh>
      {fingerRot.map((rot, i) => {
        const visible = variant === 0 ? i !== 0 : variant === 1 ? i < 3 : i % 2 === 0
        if (!visible) return null
        return (
          <mesh key={i} position={[(i - 2) * 0.09, 0.12 + (i === 2 ? 0.06 : 0), 0]} rotation={[0, 0, rot]}>
            <capsuleGeometry args={[0.032, 0.28 - Math.abs(i - 2) * 0.025, 4, 8]} />
            <V6Mat color={accent} roughness={0.86} />
          </mesh>
        )
      })}
    </group>
  )
}

function EntDetails() {
  const stations = useMemo(() => [
    [-7.8, 4.8, '#5f86a8'], [7.8, 4.8, '#8fc1c9'], [-7.8, -5.6, '#c99c6e'], [7.8, -5.6, '#8fb36b'],
  ] as const, [])
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[15.5, 15.5]} />
        <V6Mat color="#d4cfbd" roughness={0.94} />
      </mesh>
      <group position={[0.1, 0, -3.9]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow><boxGeometry args={[6.2, 0.22, 1.6]} /><V6Mat color={C.woodLight} roughness={0.88} /></mesh>
        {[-2.5, 0, 2.5].map((x, i) => (
          <mesh key={x} position={[x, 1.06, -0.2]} rotation={[-0.08, 0, 0]} castShadow>
            <boxGeometry args={[1.35, 0.72, 0.08]} />
            <V6Mat color={i === 0 ? '#dfe9ee' : i === 1 ? '#e9efe1' : '#e9e0ef'} emissive="#7caec2" emissiveIntensity={0.13} roughness={0.78} />
          </mesh>
        ))}
      </group>
      {stations.map(([x, z, color], i) => (
        <group key={`${x}:${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.42, 0]} castShadow><boxGeometry args={[1.55, 0.18, 1.0]} /><V6Mat color={C.woodLight} roughness={0.9} /></mesh>
          <mesh position={[0, 0.78, 0]} rotation={[-0.16, i % 2 ? -0.24 : 0.24, 0]} castShadow><boxGeometry args={[1.05, 0.62, 0.12]} /><V6Mat color={color} emissive={color} emissiveIntensity={0.12} roughness={0.82} /></mesh>
          <mesh position={[0, 0.55, 0.34]}><boxGeometry args={[0.9, 0.06, 0.52]} /><V6Mat color={C.ink} roughness={0.82} /></mesh>
        </group>
      ))}
      {[
        [-3.95, -1.7, 8.0, 0.02, 0.16, 0.0], [3.95, -1.7, 8.0, 0.02, 0.16, 0.0],
        [-3.95, 1.1, 0.14, 0.02, 7.2, 0.0], [3.95, 1.1, 0.14, 0.02, 7.2, 0.0],
      ].map(([x, z, sx, sy, sz], i) => (
        <mesh key={i} position={[x, 0.04, z]} receiveShadow>
          <boxGeometry args={[sx, 0.035, sz]} />
          <V6Mat color="#5f86a8" emissive="#5f86a8" emissiveIntensity={0.18} roughness={0.82} />
        </mesh>
      ))}
      <ScreenTotem position={[-7.1, 0, 0.2]} title="router" color="#e5e0ef" />
      <ScreenTotem position={[7.0, 0, 0.4]} title="120 / 120" color="#dfe9ee" />
      <Label text="shared across machines" position={[0, 2.5, -5.0]} width={4.2} />
      <DustPoints count={80} seed={42} color="#d8eef2" opacity={0.3} />
    </group>
  )
}

function CoAgentDetails() {
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16.5, 15]} />
        <V6Mat color="#d6c8b4" roughness={0.94} />
      </mesh>
      <group position={[0.1, 0, -4.0]}>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow><cylinderGeometry args={[2.9, 3.1, 0.22, 32]} /><V6Mat color={C.woodLight} roughness={0.88} /></mesh>
        <mesh position={[0, 0.25, 0]} castShadow><cylinderGeometry args={[0.42, 0.52, 0.5, 14]} /><V6Mat color={C.wood} roughness={0.9} /></mesh>
        {[-1.55, 0, 1.55].map((x, i) => (
          <mesh key={x} position={[x, 1.02, -0.2]} rotation={[-0.16, x * -0.06, 0]} castShadow>
            <boxGeometry args={[1.05, 0.66, 0.06]} />
            <V6Mat color={i === 0 ? '#eee5d5' : i === 1 ? '#e5e0ef' : '#dfe9ee'} emissive="#8a6fb0" emissiveIntensity={0.1} roughness={0.82} />
          </mesh>
        ))}
      </group>
      {[-9.4, 9.4].map((x, side) => (
        <group key={x} position={[x, 0, -6.2]} rotation={[0, side ? -0.35 : 0.35, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 0.8 + i * 0.62, i * 0.08]} castShadow>
              <boxGeometry args={[3.4 - i * 0.2, 0.48, 0.1]} />
              <V6Mat color={i === 0 ? '#f1e8d7' : i === 1 ? '#e5e0ef' : '#dfe9ee'} emissive={i === 1 ? '#8a6fb0' : '#d9825b'} emissiveIntensity={0.08} roughness={0.84} />
            </mesh>
          ))}
        </group>
      ))}
      <ScreenTotem position={[-6.7, 0, 0.6]} title="voice" color="#eee5d5" />
      <ScreenTotem position={[6.9, 0, 0.4]} title="private" color="#e5e0ef" />
      <Label text="evidence before noise" position={[0, 2.55, -5.6]} width={4.0} />
      <DustPoints count={75} seed={55} color="#eee1f4" opacity={0.3} />
    </group>
  )
}

function WorkshopDetails() {
  const desks = useMemo<Transform[]>(() => {
    const items: Transform[] = []
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        items.push({ position: [-3.2 + col * 3.2, 0.42, 1.2 + row * 2.0], scale: 1, color: row ? '#c99c6e' : '#d5aa78' })
      }
    }
    return items
  }, [])
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16.5, 16]} />
        <V6Mat color="#dbc9aa" roughness={0.94} />
      </mesh>
      <group position={[0, 0, -6.2]}>
        <mesh position={[0, 1.55, 0]} castShadow><boxGeometry args={[5.5, 2.1, 0.14]} /><V6Mat color="#536356" roughness={0.9} /></mesh>
        <mesh position={[0, 1.55, -0.08]}><boxGeometry args={[5.15, 1.75, 0.05]} /><V6Mat color="#e8dfc8" roughness={0.86} /></mesh>
        <Label text="plain words first" position={[0, 1.58, -0.12]} width={3.2} />
      </group>
      <InstancedBoxes items={desks} size={[1.55, 0.16, 0.85]} color={C.woodLight} />
      {[-3.2, 0, 3.2].flatMap((x) => [1.2, 3.2].map((z) => ({ x, z }))).map(({ x, z }) => (
        <group key={`${x}:${z}`} position={[x, 0.16, z + 0.55]}>
          <mesh castShadow><boxGeometry args={[0.42, 0.32, 0.38]} /><V6Mat color={C.wood} roughness={0.9} /></mesh>
        </group>
      ))}
      <group position={[0, 0, 8.5]}>
        <mesh position={[0, 1.5, 0]} castShadow><boxGeometry args={[5.8, 3.0, 0.16]} /><V6Mat color="#e9d5b6" roughness={0.9} /></mesh>
        <mesh position={[0, 1.55, -0.09]}><boxGeometry args={[4.6, 2.15, 0.06]} /><V6Mat color="#cfe3e8" emissive="#cfe3e8" emissiveIntensity={0.24} roughness={0.8} /></mesh>
      </group>
      <Label text="the open classroom" position={[0, 2.75, -6.1]} width={3.8} />
      <DustPoints count={85} seed={72} color="#fff0ce" opacity={0.34} />
    </group>
  )
}
