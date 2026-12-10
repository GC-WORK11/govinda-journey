import { useMemo } from 'react'
import * as THREE from 'three'
import { ChapterDef, ZONE_RX, ZONE_RZ } from '../story/chapters'
import { useGame } from '../state'
import HomeOriginScene from '../art/environments/HomeOrigin'
import IitPatnaCampusScene from '../art/environments/IitPatnaCampus'
import DelhiAliveStreetsScene from '../art/environments/DelhiAliveStreets'
import WeekendBuilderDeskScene from '../art/environments/WeekendBuilderDesk'
import SignFlowLabScene from '../art/environments/SignFlowLab'
import EntComputeRoomScene from '../art/environments/EntComputeRoom'
import CoAgentStudioScene from '../art/environments/CoAgentStudio'
import HackathonClassroomScene from '../art/environments/HackathonClassroom'
import FutureHorizonScene from '../art/environments/FutureHorizon'
import { BookStack, HazeVeil, NoticeBoard, PathStones } from '../art/props'
import { AutoMerge } from '../../v5/world/AutoMerge'
import { curveTube } from '../art/geometry'
import {
  C, DustPoints, InstancedBoxes, InstancedCylinders, InteractionNode, CharacterNode, Label,
  Trees, ZoneGround, scatterRing, treePositions, V6Mat, InstancedCones, InstancedSpheres, meadowTufts, pathStones, petalScatter, LifePulses,
} from './primitives'


function insideInteriorFootprint(chapterIndex: number, x: number, z: number) {
  if (chapterIndex === 2 || chapterIndex === 4) return Math.abs(x) < 4.85 && z < 1.75 && z > -6.35
  if (chapterIndex === 5) return Math.abs(x) < 5.05 && z < 1.85 && z > -6.85
  if (chapterIndex === 6) return Math.abs(x) < 5.22 && z < 1.85 && z > -7.0
  if (chapterIndex === 7) return Math.abs(x) < 4.5 && z < 2.1 && z > -5.1
  return false
}

export function ZoneEnvironment({ chapter }: { chapter: ChapterDef }) {
  const currentChapter = useGame((state) => state.currentChapter)
  const visible = Math.abs(chapter.index - currentChapter) <= 1
  const tufts = useMemo(() => {
    const urban = chapter.index >= 3
    return meadowTufts(urban ? 36 : 68, chapter.index * 91 + 17).filter((item) => {
      if (insideInteriorFootprint(chapter.index, item.position[0], item.position[2])) return false
      if (insideInteriorFootprint(chapter.index, item.position[0], item.position[2])) return false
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
      <LifePulses seed={chapter.index * 37 + 11} accent={chapter.accent} urban={chapter.index >= 3} />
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
      <group position={[-4.6, 0, 0.2]} scale={1.55}>
        <AutoMerge>
          <HomeOriginScene quality="high" reducedMotion includeCharacters={false} includeLights={false} includePlatform={false} />
        </AutoMerge>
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
      <BookStack count={5} position={[6.55, 0.66, -4.2]} rotation={[0, -0.18, 0]} />
      <NoticeBoard title="first notes" notes={['small', 'working', 'online']} position={[-8.3, 1.34, -3.08]} />
      <PathStones count={13} length={7.0} seed={17} position={[0.25, 0.02, 6.1]} rotation={[0, -0.18, 0]} />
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
      <group position={[-4.7, 0, 0.3]} scale={1.6}>
        <AutoMerge>
          <IitPatnaCampusScene quality="high" reducedMotion includeCharacters={false} includeLights={false} includePlatform={false} />
        </AutoMerge>
      </group>
      <group position={[2.8, 0, -5.5]}>
        <mesh position={[0, 0.55, 0]} castShadow><boxGeometry args={[1.6, 0.16, 0.8]} /><V6Mat color={C.woodLight} roughness={0.88} /></mesh>
        <mesh position={[0, 0.27, 0]} castShadow><boxGeometry args={[1.22, 0.5, 0.56]} /><V6Mat color={C.wood} roughness={0.9} /></mesh>
        {[-0.68, 0.68].map((x) => [-0.31, 0.31].map((z) => <mesh key={`${x}:${z}`} position={[x, 0.24, z]} castShadow><boxGeometry args={[0.1, 0.48, 0.1]} /><V6Mat color={C.wood} roughness={0.9} /></mesh>))}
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
      <BookStack count={4} position={[3.02, 0.67, -5.58]} rotation={[0, 0.28, 0]} />
      <PathStones count={12} length={6.4} seed={28} position={[0.2, 0.02, 4.8]} rotation={[0, 0.08, 0]} />
      <DustPoints count={70} seed={8} color="#eff7df" opacity={0.28} />
    </group>
  )
}

function WeekendDetails() {
  const trees = useMemo(() => treePositions(5, 39), [])
  return (
    <group>
      <Trees items={trees} leaf="#8aa856" />
      <group position={[0, 0, -2.3]} scale={1.65}>
        <AutoMerge>
          <WeekendBuilderDeskScene quality="high" reducedMotion includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <Label text="weekend desk" position={[0, 2.45, -4.0]} width={2.1} />
      <ScreenTotem position={[-6.9, 0, -1.8]} title="Doorway" color="#e7eef0" />
      <ScreenTotem position={[6.6, 0, -1.9]} title="Chalk" color="#f1dfc2" />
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
  const routeGeometry = useMemo(() => curveTube([[-0.25, 0.13, 6.4], [-0.42, 0.15, 4.1], [0.3, 0.17, 1.6], [0.1, 0.15, -1.6], [0.42, 0.13, -6.4]], 0.07, '#78a9ad', 56), [])
  return (
    <group>
      <group scale={1.8}>
        <AutoMerge>
          <DelhiAliveStreetsScene quality="high" reducedMotion includeLights={false} includePlatform={false} includeRoute={false} />
        </AutoMerge>
        <mesh geometry={routeGeometry} renderOrder={2}>
          <meshBasicMaterial vertexColors transparent opacity={placed / 3 * 0.95} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <HazeVeil width={10.5} height={1.9} opacity={0.16} position={[0, 1.15, -8.2]} />
      <HazeVeil width={9.0} height={1.45} opacity={0.11} position={[0, 1.05, 4.2]} />
      <Label text="street by street" position={[0, 2.35, -5.3]} width={2.35} />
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
      <group position={[0, 0, -2.3]} scale={1.65}>
        <AutoMerge>
          <SignFlowLabScene quality="high" reducedMotion includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <ScreenTotem position={[-6.8, 0, 0.8]} title="camera" color="#e6eef0" />
      <ScreenTotem position={[6.8, 0, 0.6]} title="output" color="#f0dfc8" />
      <Label text="we sign with you" position={[0, 2.6, -6.8]} width={3.0} />
      <DustPoints count={65} seed={33} color="#fff1dc" opacity={0.28} />
    </group>
  )
}

function EntDetails() {
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[15.5, 15.5]} />
        <V6Mat color="#d4cfbd" roughness={0.94} />
      </mesh>
      <group position={[0, 0, -2.55]} scale={1.7}>
        <AutoMerge>
          <EntComputeRoomScene quality="high" reducedMotion includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <ScreenTotem position={[-7.1, 0, 0.2]} title="router" color="#e5e0ef" />
      <ScreenTotem position={[7.0, 0, 0.4]} title="120 / 120" color="#dfe9ee" />
      <Label text="shared across machines" position={[0, 2.5, -5.0]} width={3.3} />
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
      <group position={[0, 0, -2.65]} scale={1.7}>
        <AutoMerge>
          <CoAgentStudioScene quality="high" reducedMotion includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <ScreenTotem position={[-6.7, 0, 0.6]} title="voice" color="#eee5d5" />
      <ScreenTotem position={[6.9, 0, 0.4]} title="private" color="#e5e0ef" />
      <Label text="evidence before noise" position={[0, 2.55, -5.6]} width={3.1} />
      <DustPoints count={75} seed={55} color="#eee1f4" opacity={0.3} />
    </group>
  )
}

function WorkshopDetails() {
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16.5, 16]} />
        <V6Mat color="#dbc9aa" roughness={0.94} />
      </mesh>
      <group position={[0, 0, -1.43]} scale={1.4}>
        <AutoMerge>
          <HackathonClassroomScene quality="high" reducedMotion includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <group position={[0, 0, -10.5]} scale={0.9}>
        <AutoMerge>
          <FutureHorizonScene quality="high" reducedMotion includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <Label text="the open classroom" position={[0, 2.75, -6.1]} width={2.9} />
      <DustPoints count={85} seed={72} color="#fff0ce" opacity={0.34} />
    </group>
  )
}
