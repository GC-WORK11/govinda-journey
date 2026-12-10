import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS, ZONE_RZ, chapterZ } from './story/chapters'
import { FirstPersonPlayer } from './engine/FirstPersonPlayer'
import { useGame } from './state'
import { ZoneEnvironment } from './world/ZoneEnvironment'
import { Bridge, C, Gate, InstancedSpheres, Transform } from './world/primitives'
import { gatePosition } from './engine/collision'
import { setAudioChapter } from './engine/audio'

export function World6() {
  const quality = useGame((state) => state.quality)
  const initialDpr = useMemo(() => {
    if (typeof window === 'undefined') return 1
    if (quality === 'high') return Math.min(window.devicePixelRatio || 1, 2)
    if (quality === 'lite') return 1
    return Math.min(window.devicePixelRatio || 1, 1.5)
  }, [quality])

  return (
    <Canvas
      className="v6-canvas"
      shadows={quality === 'high'}
      dpr={initialDpr}
      camera={{ fov: 68, near: 0.08, far: 130, position: [0, 1.62, 10.5] }}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.04
        gl.outputColorSpace = THREE.SRGBColorSpace
      }}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  )
}

function Scene() {
  return (
    <group>
      <Atmosphere />
      <Lights />
      <Backdrop />
      {CHAPTERS.map((chapter) => (
        <group key={chapter.id} position={[0, 0, chapterZ(chapter.index)]}>
          <ZoneEnvironment chapter={chapter} />
        </group>
      ))}
      {CHAPTERS.slice(0, -1).map((chapter, index) => {
        const front = chapterZ(index) - ZONE_RZ
        const rear = chapterZ(index + 1) + ZONE_RZ
        const mid = (front + rear) / 2
        return <CulledBridge key={`bridge-${chapter.id}`} index={index} z={mid} accent={chapter.accent} />
      })}
      {CHAPTERS.slice(0, -1).map((chapter, index) => {
        const [x, y, z] = gatePosition(index)
        return <CulledGate key={`gate-${chapter.id}`} chapter={chapter} index={index} z={z} />
      })}
      <FirstPersonPlayer />
      <PerfGovernor />
    </group>
  )
}

function CulledBridge({ index, z, accent }: { index: number; z: number; accent: string }) {
  const current = useGame((state) => state.currentChapter)
  if (Math.abs(index - current) > 1 && Math.abs(index + 1 - current) > 1) return null
  return <Bridge z={z} accent={accent} />
}

function CulledGate({ chapter, index, z }: { chapter: (typeof CHAPTERS)[number]; index: number; z: number }) {
  const current = useGame((state) => state.currentChapter)
  if (Math.abs(index - current) > 1 && Math.abs(index + 1 - current) > 1) return null
  return <Gate chapter={chapter} z={z} />
}

function Atmosphere() {
  const current = useGame((state) => state.currentChapter)
  const { scene } = useThree()
  const target = useRef(new THREE.Color(CHAPTERS[0].sky))
  const fogColor = useRef(new THREE.Color(CHAPTERS[0].fog))
  useMemo(() => {
    scene.fog = new THREE.Fog(CHAPTERS[0].fog, 24, 82)
    scene.background = new THREE.Color(CHAPTERS[0].sky)
  }, [scene])
  useFrame((_, dt) => {
    const chapter = CHAPTERS[current]
    setAudioChapter(current)
    target.current.set(chapter.sky)
    fogColor.current.set(chapter.fog)
    const bg = scene.background as THREE.Color
    const fog = scene.fog as THREE.Fog
    bg.lerp(target.current, 1 - Math.exp(-dt * 1.4))
    fog.color.lerp(fogColor.current, 1 - Math.exp(-dt * 1.4))
  })
  return null
}

function Lights() {
  const quality = useGame((state) => state.quality)
  return (
    <group>
      <hemisphereLight args={[C.paper, '#8a6748', 1.9]} />
      <directionalLight
        position={[12, 18, 8]}
        intensity={quality === 'lite' ? 1.25 : 1.55}
        castShadow={quality === 'high'}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-near={2}
        shadow-camera-far={55}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
      />
      <ambientLight intensity={0.45} />
    </group>
  )
}

function Backdrop() {
  const clouds = useMemo<Transform[]>(() => {
    const items: Transform[] = []
    for (let i = 0; i < 28; i++) {
      const z = -i * 12 - 4
      const side = i % 2 ? 1 : -1
      items.push({
        position: [side * (18 + (i % 5) * 3), 7 + (i % 4) * 1.7, z],
        scale: [2.8 + (i % 3) * 0.8, 0.55 + (i % 2) * 0.2, 1.0 + (i % 4) * 0.28],
        rotation: [0, i * 0.3, 0],
        color: i % 3 ? '#fbf6ee' : '#f3e9da',
      })
    }
    return items
  }, [])
  const hills = useMemo<Transform[]>(() => {
    const items: Transform[] = []
    for (let i = 0; i < 20; i++) {
      const z = -i * 17 - 8
      const side = i % 2 ? 1 : -1
      items.push({
        position: [side * (21 + (i % 4) * 4), -1.0, z],
        scale: [5 + (i % 3), 2.1 + (i % 2) * 0.8, 4.5],
        rotation: [0, i * 0.21, 0],
        color: i % 2 ? '#a7bd80' : '#b8c98f',
      })
    }
    return items
  }, [])
  return (
    <group>
      <InstancedSpheres items={clouds} radius={1} color={C.paper} segments={12} />
      <InstancedSpheres items={hills} radius={1} color={C.moss} segments={10} />
      <mesh position={[0, -4.2, -170]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[150, 48]} />
        <meshBasicMaterial color="#d7c6aa" transparent opacity={0.32} />
      </mesh>
    </group>
  )
}

type PerfSample = {
  frames: number
  elapsed: number
  worst: number
  lastAdjust: number
  level: number
}

function PerfGovernor() {
  const { gl, setDpr, scene } = useThree()
  const quality = useGame((state) => state.quality)
  const sample = useRef<PerfSample>({ frames: 0, elapsed: 0, worst: 0, lastAdjust: 0, level: 0 })

  useFrame(({ gl: renderer }, dt) => {
    const s = sample.current
    s.frames++
    s.elapsed += dt
    s.worst = Math.max(s.worst, dt)
    if (s.elapsed < 1.5) return

    const fps = s.frames / s.elapsed
    const info = renderer.info
    ;(window as unknown as { __v6Scene?: unknown }).__v6Scene = scene
    let visibleMeshes = 0
    let mergedMeshes = 0
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (mesh.isMesh && mesh.visible) {
        visibleMeshes++
        if (mesh.userData.autoMerged) mergedMeshes++
      }
    })
    ;(window as unknown as { __v6SceneStats?: unknown }).__v6SceneStats = { visibleMeshes, mergedMeshes }
    ;(window as unknown as { __v6Perf?: unknown }).__v6Perf = {
      fps: Math.round(fps * 10) / 10,
      frameMs: Math.round((s.elapsed / s.frames) * 1000 * 100) / 100,
      worstMs: Math.round(s.worst * 1000 * 100) / 100,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      quality,
    }

    if (quality === 'auto' || quality === 'balanced') {
      const now = performance.now()
      if (now - s.lastAdjust > 2500) {
        const base = Math.min(window.devicePixelRatio || 1, quality === 'balanced' ? 1.25 : 1.65)
        if (fps < 92 && s.level < 2) {
          s.level++
          s.lastAdjust = now
          setDpr(Math.max(0.85, base - s.level * 0.25))
        } else if (fps > 112 && s.level > 0) {
          s.level--
          s.lastAdjust = now
          setDpr(Math.max(0.85, base - s.level * 0.25))
        }
      }
    }

    s.frames = 0
    s.elapsed = 0
    s.worst = 0
  })
  return null
}
