import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ChapterDef, ZONE_RX, ZONE_RZ } from '../story/chapters'
import { useGame } from '../state'
import HomeOriginScene from '../art/environments/HomeOrigin'
import IitPatnaCampusScene from '../art/environments/IitPatnaCampus'
import DelhiAliveStreetsScene from '../art/environments/DelhiAliveStreets'
import WeekendBuilderDeskScene from '../art/environments/WeekendBuilderDesk'
import SignFlowLabScene from '../art/environments/SignFlowLab'
import EntComputeRoomScene from '../art/environments/EntComputeRoom'
import AetherLabScene from '../art/environments/AetherLab'
import CoAgentStudioScene from '../art/environments/CoAgentStudio'
import HackathonClassroomScene from '../art/environments/HackathonClassroom'
import FutureHorizonScene from '../art/environments/FutureHorizon'
import { BookStack, HazeVeil, NoticeBoard, PathStones } from '../art/props'
import { AutoMerge } from '../../v5/world/AutoMerge'
import { useReducedMotionPreference } from '../art/ambient'
import type { QualityLevel } from './types'
import { curveTube } from '../art/geometry'
import { StoryKitAsset } from './StoryKit'
import {
  C, DustPoints, InstancedBoxes, InstancedCylinders, InteractionNode, CharacterNode, Label,
  Trees, ZoneGround, scatterRing, treePositions, V6Mat, InstancedCones, InstancedSpheres, meadowTufts, pathStones, petalScatter, LifePulses,
} from './primitives'


function insideInteriorFootprint(chapterIndex: number, x: number, z: number) {
  if (chapterIndex === 2 || chapterIndex === 4) return Math.abs(x) < 4.85 && z < 1.75 && z > -6.35
  if (chapterIndex === 5) return Math.abs(x) < 5.05 && z < 1.85 && z > -6.85
  if (chapterIndex === 6) return Math.abs(x) < 4.95 && z < 1.75 && z > -6.4
  if (chapterIndex === 7) return Math.abs(x) < 5.22 && z < 1.85 && z > -7.0
  if (chapterIndex === 8) return Math.abs(x) < 4.5 && z < 2.1 && z > -5.1
  return false
}

export function ZoneEnvironment({ chapter }: { chapter: ChapterDef }) {
  const currentChapter = useGame((state) => state.currentChapter)
  const qualityMode = useGame((state) => state.quality)
  const reducedMotion = useReducedMotionPreference()
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])
  const sceneQuality: QualityLevel = qualityMode === 'lite' ? 'low' : qualityMode === 'balanced' || (qualityMode === 'auto' && coarsePointer) ? 'medium' : 'high'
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
        <ChapterDetails chapter={chapter} quality={sceneQuality} reducedMotion={reducedMotion || sceneQuality === 'low'} />
      </AutoMerge>
      <InstancedCylinders items={stones} radius={0.42} height={0.055} color={C.stoneLight} segments={12} />
      <InstancedCones items={tufts} radius={0.07} height={0.34} color={C.leaf} segments={5} />
      <InstancedSpheres items={petals} radius={0.07} color={C.paper} segments={8} />
      <LifePulses seed={chapter.index * 37 + 11} accent={chapter.accent} urban={chapter.index >= 3} />
      {chapter.interactions.map((interaction) => <InteractionNode key={interaction.id} chapter={chapter} interaction={interaction} />)}
      {chapter.characters.map((character) => <CharacterNode key={character.id} chapter={chapter} character={character} />)}
      <ObjectiveBeacon chapter={chapter} />
    </group>
  )
}


function objectiveTargetFor(chapter: ChapterDef, flags: Record<string, true>, chapters: Record<string, true>) {
  if (chapters[chapter.id]) return null
  const missingInteraction = chapter.interactions.find((interaction) => interaction.flag && chapter.requiredFlags.includes(interaction.flag) && !flags[interaction.flag])
  if (missingInteraction) return missingInteraction.position
  if (chapter.id === 'origin') {
    const lampsReady = ['origin-lamp-0', 'origin-lamp-1', 'origin-lamp-2'].every((flag) => flags[flag])
    if (lampsReady && !flags['origin-echo-heard']) return [-2.3, 1.2, 5.1] as [number, number, number]
  }
  const mechanic = chapter.interactions.find((interaction) => interaction.kind === 'mechanic')
  if (mechanic) return mechanic.position
  return null
}

function ObjectiveBeacon({ chapter }: { chapter: ChapterDef }) {
  const flags = useGame((state) => state.flags)
  const chapters = useGame((state) => state.chapters)
  const target = objectiveTargetFor(chapter, flags, chapters)
  const diamond = useRef<THREE.Mesh>(null!)
  const ring = useRef<THREE.Mesh>(null!)
  const beam = useRef<THREE.Mesh>(null!)
  useFrame(({ clock }) => {
    if (!target || !diamond.current || !ring.current || !beam.current) return
    const t = clock.elapsedTime
    const pulse = 1 + Math.sin(t * 2.2 + chapter.index) * 0.08
    diamond.current.rotation.y = t * 1.1
    diamond.current.rotation.x = Math.sin(t * 0.8) * 0.12
    diamond.current.scale.setScalar(pulse)
    ring.current.rotation.z = t * 0.45
    ring.current.scale.setScalar(1 + Math.sin(t * 2.2 + 1) * 0.06)
    beam.current.scale.y = 0.9 + Math.sin(t * 1.8) * 0.08
  })
  if (!target) return null
  return (
    <group position={[target[0], 0.03, target[2]]} userData={{ noMerge: true }}>
      <mesh ref={ring} position={[0, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.48, 0.014, 8, 44]} />
        <meshBasicMaterial color={chapter.accent} transparent opacity={0.42} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={beam} position={[0, 1.02, 0]}>
        <cylinderGeometry args={[0.022, 0.09, 1.95, 10, 1, true]} />
        <meshBasicMaterial color={C.paper} transparent opacity={0.12} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={diamond} position={[0, Math.max(1.52, target[1] + 1.02), 0]}>
        <octahedronGeometry args={[0.105, 0]} />
        <meshBasicMaterial color={chapter.accent} transparent opacity={0.68} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

function ChapterDetails({ chapter, quality, reducedMotion }: { chapter: ChapterDef; quality: QualityLevel; reducedMotion: boolean }) {
  switch (chapter.id) {
    case 'origin': return <OriginDetails quality={quality} reducedMotion={reducedMotion} />
    case 'iit': return <IitDetails quality={quality} reducedMotion={reducedMotion} />
    case 'weekend': return <WeekendDetails quality={quality} reducedMotion={reducedMotion} />
    case 'alive': return <AliveDetails quality={quality} reducedMotion={reducedMotion} />
    case 'signflow': return <SignFlowDetails quality={quality} reducedMotion={reducedMotion} />
    case 'ent': return <EntDetails quality={quality} reducedMotion={reducedMotion} />
    case 'aether': return <AetherDetails quality={quality} reducedMotion={reducedMotion} />
    case 'coagent': return <CoAgentDetails quality={quality} reducedMotion={reducedMotion} />
    case 'workshop': return <WorkshopDetails quality={quality} reducedMotion={reducedMotion} />
  }
}

function OriginDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const flags = useGame((state) => state.flags)
  const trees = useMemo(() => treePositions(8, 11), [])
  return (
    <group>
      <Trees items={trees} leaf="#7da95e" />
      <group position={[-4.6, 0, 0.2]} scale={1.55}>
        <AutoMerge>
          <HomeOriginScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} includePlatform={false} lampLit={[!!flags['origin-lamp-0'], !!flags['origin-lamp-1'], !!flags['origin-lamp-2']]} />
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

function IitDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const trees = useMemo(() => treePositions(7, 27), [])
  const columns = useMemo(() => [-8.9, -7.1, -5.3, -3.5, 3.8, 5.6, 7.4, 9.2].map((x) => ({
    position: [x, 1.1, -6.35] as [number, number, number], scale: 1,
  })), [])
  return (
    <group>
      <Trees items={trees} leaf="#6f9a55" />
      <group position={[-4.7, 0, 0.3]} scale={1.6}>
        <AutoMerge>
          <IitPatnaCampusScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} includePlatform={false} />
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
      <ClayBicycle position={[-3.8, 0, 2.0]} rotation={[0, 0.45, -0.03]} />
      <BookStack count={4} position={[3.02, 0.67, -5.58]} rotation={[0, 0.28, 0]} />
      <group position={[5.6, 0, 2.35]} rotation={[0, -0.42, 0]}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[1.05, 0.055, 0.055]} />
          <V6Mat color={C.ink} roughness={0.84} />
        </mesh>
        {[-0.42, 0.42].map((x) => <mesh key={x} position={[x, 0.17, 0]} castShadow><boxGeometry args={[0.055, 0.34, 0.055]} /><V6Mat color={C.ink} roughness={0.84} /></mesh>)}
      </group>
      <ClayBicycle position={[5.58, 0, 2.58]} rotation={[0, -0.42, -0.03]} />
      <PathStones count={12} length={6.4} seed={28} position={[0.2, 0.02, 4.8]} rotation={[0, 0.08, 0]} />
      <DustPoints count={70} seed={8} color="#eff7df" opacity={0.28} />
    </group>
  )
}

function CompletionWisps({ chapterId, color, points, dotOpacity = 0.72 }: { chapterId: ChapterDef['id']; color: string; points: [number, number, number][]; dotOpacity?: number }) {
  const done = useGame((state) => !!state.chapters[chapterId])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    points.forEach((point, index) => {
      const item = refs.current[index]
      if (!item) return
      item.position.y = point[1] + Math.sin(t * 1.25 + index * 1.7) * 0.075
      item.rotation.y = t * (0.28 + index * 0.04) + index
      item.rotation.z = Math.sin(t * 0.8 + index) * 0.12
    })
  })
  return (
    <group userData={{ noMerge: true }} visible={done}>
      {points.map((point, index) => (
        <group key={index} ref={(node) => { refs.current[index] = node }} position={point}>
          <mesh rotation={[0.18, 0.35, 0.08]}>
            <boxGeometry args={[0.42, 0.028, 0.22]} />
            <meshBasicMaterial color="#fbf6ee" transparent opacity={0.82} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh position={[0.03, -0.035, 0.01]}>
            <sphereGeometry args={[0.045, 10, 8]} />
            <meshBasicMaterial color={color} transparent opacity={dotOpacity} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <pointLight color={color} intensity={0.32} distance={4.4} position={[0, 1.55, points[0]?.[2] ?? 0]} />
    </group>
  )
}


function OrbitingPapers({ active, center, color, count = 7, radius = 1.35, seed = 1 }: {
  active: boolean
  center: [number, number, number]
  color: string
  count?: number
  radius?: number
  seed?: number
}) {
  const group = useRef<THREE.Group>(null!)
  const papers = useMemo(() => Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + seed * 0.19
    return {
      position: [Math.cos(angle) * radius, Math.sin(index * 1.7 + seed) * 0.12, Math.sin(angle) * radius] as [number, number, number],
      rotation: [0.08 + (index % 3) * 0.04, -angle + Math.PI / 2, (index % 2 ? 1 : -1) * 0.06] as [number, number, number],
      scale: 0.82 + (index % 4) * 0.08,
    }
  }), [count, radius, seed])
  useFrame(({ clock }) => {
    const speed = active ? 0.32 : 0.08
    group.current.rotation.y = seed + clock.elapsedTime * speed
    group.current.position.y = center[1] + Math.sin(clock.elapsedTime * 0.9 + seed) * 0.035
  })
  return (
    <group ref={group} position={center} userData={{ noMerge: true }}>
      {papers.map((paper, index) => (
        <group key={index} position={paper.position} rotation={paper.rotation} scale={paper.scale}>
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.014, 0.16]} />
            <meshStandardMaterial color={C.paper} roughness={0.88} transparent opacity={active ? 0.96 : 0.62} />
          </mesh>
          {[0.035, 0, -0.035].map((z, line) => (
            <mesh key={z} position={[0.01, 0.012, z]}>
              <boxGeometry args={[0.13 - line * 0.02, 0.004, 0.006]} />
              <meshBasicMaterial color={active ? color : C.ink} transparent opacity={active ? 0.62 : 0.26} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function DataPulseCable({ points, color, active, seed = 1 }: { points: [number, number, number][]; color: string; active: boolean; seed?: number }) {
  const cableGeometry = useMemo(() => curveTube(points, 0.018, color, 42), [points, color])
  const cableMaterial = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), [])
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), false, 'centripetal'), [points])
  const pulses = useRef<(THREE.Mesh | null)[]>([])
  const pulseMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: C.paper, transparent: true, opacity: active ? 0.88 : 0.28, depthWrite: false, toneMapped: false }), [active])
  useFrame(({ clock }) => {
    pulses.current.forEach((mesh, index) => {
      if (!mesh) return
      const t = active ? (clock.elapsedTime * (0.18 + index * 0.035) + seed * 0.23 + index * 0.31) % 1 : (seed * 0.23 + index * 0.31) % 1
      const point = curve.getPoint(t)
      mesh.position.copy(point)
      mesh.scale.setScalar(active ? 0.045 + Math.sin(clock.elapsedTime * 5 + index) * 0.006 : 0.032)
    })
  })
  return (
    <group userData={{ noMerge: true }}>
      <mesh geometry={cableGeometry} material={cableMaterial} castShadow={false} receiveShadow />
      {[0, 1, 2].map((index) => (
        <mesh key={index} ref={(node) => { pulses.current[index] = node }} material={pulseMaterial}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
      ))}
    </group>
  )
}

function SignHandMobile({ active }: { active: boolean }) {
  const group = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => {
    group.current.rotation.y = clock.elapsedTime * (active ? 0.34 : 0.08)
    group.current.position.y = 1.82 + Math.sin(clock.elapsedTime * 1.1) * 0.045
  })
  return (
    <group ref={group} position={[0, 1.82, -3.65]} userData={{ noMerge: true }}>
      {[0, 1, 2].map((index) => {
        const angle = index / 3 * Math.PI * 2
        return (
          <group key={index} position={[Math.cos(angle) * 1.05, 0, Math.sin(angle) * 1.05]} rotation={[0, -angle + Math.PI, 0]} scale={0.62}>
            <mesh castShadow>
              <sphereGeometry args={[0.16, 14, 10]} />
              <meshStandardMaterial color={active ? '#d07a5a' : C.paper} roughness={0.86} />
            </mesh>
            {[-0.09, -0.03, 0.03, 0.09].map((x, finger) => (
              <mesh key={x} position={[x, 0.18 + (finger === 1 || finger === 2 ? 0.025 : 0), 0]} rotation={[0, 0, x * -1.6]} castShadow>
                <capsuleGeometry args={[0.025, 0.19 - Math.abs(finger - 1.5) * 0.035, 4, 8]} />
                <meshStandardMaterial color={active ? '#d07a5a' : C.paper} roughness={0.86} />
              </mesh>
            ))}
          </group>
        )
      })}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.05, 0.012, 8, 48]} />
        <meshBasicMaterial color={active ? '#d07a5a' : C.ink} transparent opacity={active ? 0.42 : 0.18} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

function HorizonSunrise({ active }: { active: boolean }) {
  const group = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => {
    group.current.rotation.z = Math.sin(clock.elapsedTime * 0.18) * 0.035
  })
  return (
    <group ref={group} position={[0, 2.2, -11.65]} userData={{ noMerge: true }} visible={active}>
      <mesh>
        <sphereGeometry args={[0.42, 24, 16]} />
        <meshBasicMaterial color="#eec978" transparent opacity={0.82} depthWrite={false} toneMapped={false} />
      </mesh>
      {[-0.8, -0.4, 0, 0.4, 0.8].map((x) => (
        <mesh key={x} position={[x, -0.22, 0.04]} rotation={[0, 0, x * 0.18]}>
          <boxGeometry args={[0.045, 0.74, 0.018]} />
          <meshBasicMaterial color="#fbf6ee" transparent opacity={0.3} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}


function InteriorArchitecture({ accent }: { accent: string }) {
  return (
    <group position={[0, 0, -2.3]}>
      <AutoMerge>
      {[-4.42, 4.42].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.3, 7.42]} />
            <V6Mat color={C.woodLight} roughness={0.9} />
          </mesh>
          <mesh position={[x, 3.82, 0]} castShadow>
            <boxGeometry args={[0.13, 0.16, 7.42]} />
            <V6Mat color={C.woodLight} roughness={0.9} />
          </mesh>
          {[-3.55, -1.05, 1.45].map((z) => (
            <mesh key={z} position={[x, 1.95, z]} castShadow>
              <boxGeometry args={[0.16, 3.45, 0.13]} />
              <V6Mat color={C.paper} roughness={0.92} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 0.16, -3.66]} receiveShadow>
        <boxGeometry args={[8.9, 0.3, 0.14]} />
        <V6Mat color={C.woodLight} roughness={0.9} />
      </mesh>
      {[-3.45, -1.75, -0.05, 1.65].map((z, index) => (
        <mesh key={z} position={[0, 3.92, z]} castShadow>
          <boxGeometry args={[9.05, 0.15, index === 1 ? 0.2 : 0.16]} />
          <V6Mat color={C.woodLight} roughness={0.9} />
        </mesh>
      ))}
      </AutoMerge>
    </group>
  )
}

function WeekendDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const completed = useGame((state) => !!state.chapters.weekend)
  const trees = useMemo(() => treePositions(5, 39), [])
  return (
    <group>
      <Trees items={trees} leaf="#8aa856" />
      <group position={[0, 0, -2.3]} scale={1.65}>
        <AutoMerge>
          <WeekendBuilderDeskScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <InteriorArchitecture accent="#c98c52" />
      <Label text="weekend desk" position={[-3.15, 2.42, -4.0]} width={1.75} />
      <ScreenTotem position={[-6.9, 0, -1.8]} title="Doorway" color="#e7eef0" active={completed} />
      <ScreenTotem position={[6.6, 0, -1.9]} title="Chalk" color="#f1dfc2" active={completed} />
      <CompletionWisps chapterId="weekend" color="#e0a458" points={[[-2.25, 1.78, -3.2], [0, 2.05, -3.75], [2.25, 1.78, -3.2]]} />
      <OrbitingPapers active={completed} center={[0, 1.72, -3.7]} color="#e0a458" count={7} radius={1.25} seed={5} />
      <DustPoints count={70} seed={15} color="#ffe0a8" opacity={0.3} />
    </group>
  )
}

function ScreenTotem({ position, title, color, active = false }: { position: [number, number, number]; title: string; color: string; active?: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow><cylinderGeometry args={[0.09, 0.12, 1.5, 8]} /><V6Mat color={C.wood} roughness={0.88} /></mesh>
      <mesh position={[0, 1.45, 0]} castShadow><boxGeometry args={[1.5, 0.9, 0.1]} /><V6Mat color={color} emissive={color} emissiveIntensity={0.12} roughness={0.78} /></mesh>
      <mesh position={[0, 1.45, 0.065]}>
        <planeGeometry args={[1.72, 1.08]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 0.26 : 0.035} depthWrite={false} toneMapped={false} />
      </mesh>
      {active ? <pointLight color={color} intensity={0.45} distance={3.8} position={[0, 1.45, 0.45]} /> : null}
      <Label text={title} position={[0, 1.45, -0.06]} width={1.25} />
    </group>
  )
}

function TeaStall({ position, rotation = [0, 0, 0] }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <AutoMerge>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[1.28, 0.2, 0.72]} />
          <V6Mat color={C.woodLight} roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[1.12, 0.38, 0.58]} />
          <V6Mat color={C.wood} roughness={0.9} />
        </mesh>
        {[-0.52, 0.52].map((x) => [-0.25, 0.25].map((z) => (
          <mesh key={`${x}:${z}`} position={[x, 0.17, z]} castShadow>
            <boxGeometry args={[0.09, 0.34, 0.09]} />
            <V6Mat color={C.wood} roughness={0.9} />
          </mesh>
        )))}
        {[-0.52, 0.52].map((x) => (
          <mesh key={x} position={[x, 0.95, -0.22]} castShadow>
            <cylinderGeometry args={[0.025, 0.035, 1.15, 7]} />
            <V6Mat color={C.wood} roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[0, 1.48, 0.02]} rotation={[0.08, 0, 0]} castShadow>
          <boxGeometry args={[1.52, 0.09, 0.92]} />
          <V6Mat color={C.terracotta} roughness={0.88} />
        </mesh>
        {[-0.48, 0, 0.48].map((x) => (
          <mesh key={x} position={[x, 1.535, 0.03]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.16, 0.022, 0.9]} />
            <V6Mat color={C.paper} roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[-0.32, 0.6, 0.02]} castShadow>
          <cylinderGeometry args={[0.12, 0.1, 0.16, 12]} />
          <V6Mat color={C.ink} roughness={0.72} metalness={0.08} />
        </mesh>
        {[0.03, 0.22, 0.41].map((x, index) => (
          <mesh key={x} position={[x, 0.59, -0.12 + (index % 2) * 0.18]} castShadow>
            <cylinderGeometry args={[0.055, 0.045, 0.1, 10]} />
            <V6Mat color={C.paper} roughness={0.86} />
          </mesh>
        ))}
      </AutoMerge>
    </group>
  )
}

function StaticClayTube({ points, radius = 0.018, color = C.ink }: { points: [number, number, number][]; radius?: number; color?: string }) {
  const geometry = useMemo(() => curveTube(points, radius, color, 36), [points, radius, color])
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial vertexColors roughness={0.9} metalness={0} />
    </mesh>
  )
}

function ClayBicycle({ position, rotation = [0, 0, 0] }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, 0.3, 0]} castShadow>
          <torusGeometry args={[0.22, 0.025, 8, 24]} />
          <V6Mat color={C.ink} roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, 0.46, 0]} rotation={[0, 0, -0.34]} castShadow>
        <boxGeometry args={[0.66, 0.04, 0.04]} />
        <V6Mat color="#64736f" roughness={0.82} />
      </mesh>
      <mesh position={[-0.08, 0.45, 0]} rotation={[0, 0, 0.48]} castShadow>
        <boxGeometry args={[0.52, 0.035, 0.035]} />
        <V6Mat color="#64736f" roughness={0.82} />
      </mesh>
      <mesh position={[-0.12, 0.67, 0]} castShadow>
        <boxGeometry args={[0.22, 0.055, 0.12]} />
        <V6Mat color={C.ink} roughness={0.86} />
      </mesh>
      <mesh position={[0.37, 0.64, 0]} rotation={[0, 0, -0.18]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.32, 7]} />
        <V6Mat color="#64736f" roughness={0.82} />
      </mesh>
      <mesh position={[0.43, 0.77, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.32, 7]} />
        <V6Mat color={C.ink} roughness={0.82} />
      </mesh>
    </group>
  )
}

function OverheadStreetWires() {
  const crossWires = useMemo(() => [-5.4, -1.6, 2.6].map((z) => [
    [-4.25, 3.02, z], [-2.1, 2.76, z], [0, 2.62, z], [2.1, 2.76, z], [4.25, 3.02, z],
  ] as [number, number, number][]), [])
  return (
    <group>
      {crossWires.map((points, index) => <StaticClayTube key={index} points={points} radius={0.007} color="#6a5644" />)}
      {crossWires.flatMap((points) => [points[0], points[4]]).map((point, index) => (
        <mesh key={index} position={point} castShadow>
          <sphereGeometry args={[0.055, 8, 6]} />
          <V6Mat color={C.paper} roughness={0.86} />
        </mesh>
      ))}
    </group>
  )
}

function AliveStreetDressing() {
  const curbStones = useMemo(() => {
    const items = []
    for (let i = 0; i < 15; i++) {
      const z = -7.7 + i * 1.1
      for (const x of [-1.28, 1.28]) {
        items.push({
          position: [x * 0.94, 0.045, z] as [number, number, number],
          rotation: [0, (i % 3 - 1) * 0.025, 0] as [number, number, number],
          scale: [0.72 + (i % 4) * 0.04, 0.72, 0.48 + (i % 2) * 0.08] as [number, number, number],
          color: i % 2 ? '#d8c9ae' : C.stoneLight,
        })
      }
    }
    return items
  }, [])
  return (
    <group>
      <InstancedBoxes items={curbStones} size={[0.18, 0.055, 0.72]} color={C.stoneLight} />
      <OverheadStreetWires />
      {[-1, 1].map((side) => [-1.35, 0.15, 1.55].map((z, index) => (
        <group key={`${side}:${z}`} position={[side * 3.88, 1.34 + index * 0.03, z]} rotation={[0, 0, side * -0.1]}>
          <mesh castShadow>
            <boxGeometry args={[0.62, 0.075, 1.08]} />
            <V6Mat color={index % 2 ? C.paper : C.terracotta} roughness={0.88} />
          </mesh>
          <mesh position={[side * -0.26, -0.08, 0]} castShadow>
            <boxGeometry args={[0.055, 0.18, 1.0]} />
            <V6Mat color={C.wood} roughness={0.9} />
          </mesh>
        </group>
      )))}
      <ClayBicycle position={[3.52, 0, 0.86]} rotation={[0, Math.PI / 2, -0.04]} />
    </group>
  )
}

function AliveDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const flags = useGame((state) => state.flags)
  const placed = ['alive-sensor-0', 'alive-sensor-1', 'alive-sensor-2'].filter((flag) => flags[flag]).length
  const smokeOpacity = Math.max(0.12, 0.52 - placed * 0.13)
  const hazeScale = Math.max(0.25, 1 - placed * 0.25)
  const routeGeometry = useMemo(() => curveTube([[-0.25, 0.13, 6.4], [-0.42, 0.15, 4.1], [0.3, 0.17, 1.6], [0.1, 0.15, -1.6], [0.42, 0.13, -6.4]], 0.07, '#78a9ad', 56), [])
  return (
    <group>
      <group scale={1.8}>
        <AutoMerge>
          <DelhiAliveStreetsScene quality={quality} reducedMotion={reducedMotion} includeLights={false} includePlatform={false} includeRoute={false} />
        </AutoMerge>
        <mesh geometry={routeGeometry} renderOrder={2}>
          <meshBasicMaterial vertexColors transparent opacity={placed / 3 * 0.95} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <TeaStall position={[-3.15, 0, -4.65]} rotation={[0, 0.22, 0]} />
      <AliveStreetDressing />
      <StoryKitAsset name="Asset_AirSensor" position={[-1.65, 0, -3.05]} rotation={[0, -0.28, 0]} scale={0.64} />
      <HazeVeil width={10.5} height={1.9} opacity={0.24 * hazeScale} position={[0, 1.15, -8.2]} />
      <HazeVeil width={9.0} height={1.45} opacity={0.17 * hazeScale} position={[0, 1.05, 4.2]} />
      <Label text="street by street" position={[0, 3.15, -5.6]} width={2.35} />
      <DustPoints count={170} seed={24} color="#b8b2a0" opacity={smokeOpacity} smoke />
    </group>
  )
}

function SignFlowDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const completed = useGame((state) => !!state.chapters.signflow)
  return (
    <group>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[8.3, 48]} />
        <V6Mat color="#d9c7a8" roughness={0.94} />
      </mesh>
      <group position={[0, 0, -2.3]} scale={1.65}>
        <AutoMerge>
          <SignFlowLabScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <InteriorArchitecture accent="#8aa9bd" />
      <StoryKitAsset name="Asset_HandSign" position={[2.45, 0, -2.25]} rotation={[0, -0.22, 0]} scale={0.58} />
      <ScreenTotem position={[-6.8, 0, 0.8]} title="camera" color="#e6eef0" active={completed} />
      <ScreenTotem position={[6.8, 0, 0.6]} title="output" color="#f0dfc8" active={completed} />
      <CompletionWisps chapterId="signflow" color="#8aa9bd" points={[[-1.8, 1.78, -3.2], [0, 2.05, -3.8], [1.8, 1.78, -3.2]]} />
      <Label text="we sign with you" position={[-3.0, 2.56, -6.8]} width={2.35} />
      <DustPoints count={65} seed={33} color="#fff1dc" opacity={0.28} />
    </group>
  )
}

function EntDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const completed = useGame((state) => !!state.chapters.ent)
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[15.5, 15.5]} />
        <V6Mat color="#d4cfbd" roughness={0.94} />
      </mesh>
      <group position={[0, 0, -2.55]} scale={1.7}>
        <AutoMerge>
          <EntComputeRoomScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <InteriorArchitecture accent="#c47d55" />
      <StoryKitAsset name="Asset_ComputeRack" position={[-2.9, 0, -2.25]} rotation={[0, 0.28, 0]} scale={0.78} />
      <ScreenTotem position={[-7.1, 0, 0.2]} title="router" color="#e5e0ef" active={completed} />
      <ScreenTotem position={[7.0, 0, 0.4]} title="120 / 120" color="#dfe9ee" active={completed} />
      <CompletionWisps chapterId="ent" color="#5f86a8" points={[[-2.0, 1.72, -3.55], [0, 2.0, -4.15], [2.0, 1.72, -3.55]]} />
      <DataPulseCable active={completed} seed={1} color="#c47d55" points={[[-0.8, 0.88, -3.45], [-2.9, 0.48, -2.15], [-6.9, 1.18, 0.2]]} />
      <DataPulseCable active={completed} seed={2} color="#5f86a8" points={[[0.8, 0.88, -3.45], [2.9, 0.48, -2.1], [6.85, 1.18, 0.4]]} />
      <Label text="shared across machines" position={[-3.25, 2.48, -5.0]} width={2.55} />
      <DustPoints count={80} seed={42} color="#d8eef2" opacity={0.3} />
    </group>
  )
}

function AetherDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const completed = useGame((state) => !!state.chapters.aether)
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16.2, 15]} />
        <V6Mat color="#d9cdb9" roughness={0.94} />
      </mesh>
      <group position={[0, 0, -2.5]} scale={1.65}>
        <AutoMerge>
          <AetherLabScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <InteriorArchitecture accent="#c98b4b" />
      <ScreenTotem position={[-6.8, 0, 0.4]} title="no markers" color="#f2e6d3" active={completed} />
      <ScreenTotem position={[6.8, 0, 0.4]} title="1.4% best" color="#e4ecf0" active={completed} />
      <CompletionWisps chapterId="aether" color="#c98b4b" points={[[-1.8, 1.78, -3.5], [0, 2.04, -3.9], [1.8, 1.78, -3.5]]} />
      <DataPulseCable active={completed} seed={5} color="#5f86a8" points={[[-2.8, 1.45, -2.75], [-1.3, 1.18, -3.4], [0, 1.5, -3.45]]} />
      <DataPulseCable active={completed} seed={6} color="#c98b4b" points={[[0, 1.5, -3.45], [1.5, 1.18, -3.4], [2.9, 1.32, -3.35]]} />
      <Label text="video to simulation" position={[-3.05, 2.48, -5.0]} width={2.35} />
      <DustPoints count={70} seed={61} color="#f5e6cc" opacity={0.3} />
    </group>
  )
}

function CoAgentDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const completed = useGame((state) => !!state.chapters.coagent)
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16.5, 15]} />
        <V6Mat color="#d6c8b4" roughness={0.94} />
      </mesh>
      <group position={[0, 0, -2.65]} scale={1.7}>
        <AutoMerge>
          <CoAgentStudioScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <InteriorArchitecture accent="#8a6fb0" />
      <StoryKitAsset name="Asset_EvidenceDesk" position={[-2.9, 0, -2.25]} rotation={[0, 0.32, 0]} scale={0.64} />
      <ScreenTotem position={[-6.7, 0, 0.6]} title="voice" color="#eee5d5" active={completed} />
      <ScreenTotem position={[6.9, 0, 0.4]} title="private" color="#e5e0ef" active={completed} />
      <CompletionWisps chapterId="coagent" color="#8a6fb0" points={[[-1.8, 1.82, -5.05], [0, 2.08, -5.45], [1.8, 1.82, -5.05]]} dotOpacity={0.22} />
      <OrbitingPapers active={completed} center={[0, 1.66, -4.55]} color="#8a6fb0" count={8} radius={1.38} seed={12} />
      <Label text="evidence before noise" position={[3.05, 2.5, -5.6]} width={2.4} />
      <DustPoints count={75} seed={55} color="#eee1f4" opacity={0.3} />
    </group>
  )
}

function WorkshopDetails({ quality, reducedMotion }: { quality: QualityLevel; reducedMotion: boolean }) {
  const completed = useGame((state) => !!state.chapters.workshop)
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16.5, 16]} />
        <V6Mat color="#dbc9aa" roughness={0.94} />
      </mesh>
      <group position={[0, 0, -1.43]} scale={1.4}>
        <AutoMerge>
          <HackathonClassroomScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <group position={[0, 0, -10.5]} scale={0.9}>
        <AutoMerge>
          <FutureHorizonScene quality={quality} reducedMotion={reducedMotion} includeCharacters={false} includeLights={false} />
        </AutoMerge>
      </group>
      <CompletionWisps chapterId="workshop" color="#d9825b" points={[[-1.25, 1.45, -10.25], [0, 1.86, -10.75], [1.25, 1.45, -10.25]]} />
      <StoryKitAsset name="Asset_ClassroomHorizon" position={[2.62, 0, -2.35]} rotation={[0, -0.34, 0]} scale={0.7} />
      <HorizonSunrise active={completed} />
      <Label text="the open classroom" position={[-3.25, 2.72, -6.1]} width={2.25} />
      <DustPoints count={85} seed={72} color="#fff0ce" opacity={0.34} />
    </group>
  )
}
