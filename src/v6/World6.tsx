import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO, SMAA, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { CHAPTERS, ZONE_RZ, chapterZ } from './story/chapters'
import { FirstPersonPlayer } from './engine/FirstPersonPlayer'
import { useGame } from './state'
import { ZoneEnvironment } from './world/ZoneEnvironment'
import { Bridge, C, Gate, InstancedSpheres, Transform, V6Mat } from './world/primitives'
import { gatePosition } from './engine/collision'
import { setAudioChapter } from './engine/audio'

export function World6() {
  const quality = useGame((state) => state.quality)
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])
  const shadows = quality === 'high' || (quality === 'auto' && !coarsePointer)
  const initialDpr = useMemo(() => {
    if (typeof window === 'undefined') return 1
    if (quality === 'high') return Math.min(window.devicePixelRatio || 1, 2)
    if (quality === 'lite') return 1
    return Math.min(window.devicePixelRatio || 1, 1.5)
  }, [quality])

  return (
    <Canvas
      className="v6-canvas"
      shadows={shadows ? 'soft' : false}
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
      <SkyBirds />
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
      <QualityEffects />
    </group>
  )
}

function QualityEffects() {
  const quality = useGame((state) => state.quality)
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])
  const enabled = quality === 'high' || (quality === 'auto' && !coarsePointer)
  if (!enabled) return null
  return (
    <EffectComposer multisampling={0}>
      <N8AO halfRes quality="performance" intensity={1.35} aoRadius={1.15} distanceFalloff={0.9} color="#4a3a2a" />
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.18} intensity={0.3} />
      <Vignette eskil={false} offset={0.2} darkness={0.16} />
      <SMAA />
    </EffectComposer>
  )
}


function SkyBirds() {
  const reducedMotion = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const currentChapter = useGame((state) => state.currentChapter)
  const birds = useMemo(() => Array.from({ length: 6 }, (_, index) => ({
    z: -18 - index * 49,
    y: 5.8 + (index % 3) * 0.9,
    phase: 0.12 + index * 0.173,
    speed: 0.034 + (index % 3) * 0.005,
    direction: index % 2 ? -1 : 1,
    scale: 1.35 + (index % 4) * 0.18,
  })), [])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(({ clock }) => {
    if (reducedMotion) return
    const time = clock.elapsedTime
    const centerZ = chapterZ(currentChapter)
    birds.forEach((bird, index) => {
      const birdGroup = refs.current[index]
      if (!birdGroup) return
      const cycle = (time * bird.speed + bird.phase) % 1
      const travel = -25 + cycle * 50
      const x = bird.direction > 0 ? travel : -travel
      birdGroup.visible = Math.abs(bird.z - centerZ) < 78
      birdGroup.position.set(
        x,
        bird.y + Math.sin(time * 0.74 + bird.phase * 19) * 0.16,
        bird.z + Math.sin(time * 0.09 + bird.phase * 11) * 2.6,
      )
      birdGroup.rotation.y = bird.direction > 0 ? Math.PI / 2 : -Math.PI / 2
      const flap = Math.sin(time * 5.2 + bird.phase * 31) * 0.18
      const leftWing = birdGroup.children[1]
      const rightWing = birdGroup.children[2]
      if (leftWing) leftWing.rotation.z = 0.46 + flap
      if (rightWing) rightWing.rotation.z = -0.46 - flap
    })
  })
  if (reducedMotion) return null
  return (
    <group>
      {birds.map((bird, index) => (
        <group
          key={index}
          ref={(node) => { refs.current[index] = node }}
          position={[0, bird.y, bird.z]}
          scale={bird.scale}
        >
          <mesh>
            <sphereGeometry args={[0.045, 7, 5]} />
            <V6Mat color="#5a4738" roughness={0.9} />
          </mesh>
          <mesh position={[-0.16, 0, 0]} rotation={[0, 0, 0.46]}>
            <boxGeometry args={[0.32, 0.022, 0.065]} />
            <V6Mat color="#5a4738" roughness={0.9} />
          </mesh>
          <mesh position={[0.16, 0, 0]} rotation={[0, 0, -0.46]}>
            <boxGeometry args={[0.32, 0.022, 0.065]} />
            <V6Mat color="#5a4738" roughness={0.9} />
          </mesh>
        </group>
      ))}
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
  const audioChapter = useRef(-1)
  useEffect(() => {
    scene.fog = new THREE.Fog(CHAPTERS[0].fog, 24, 82)
    scene.background = new THREE.Color(CHAPTERS[0].sky)
  }, [scene])
  useFrame((_, dt) => {
    const chapter = CHAPTERS[current]
    if (audioChapter.current !== current) {
      audioChapter.current = current
      setAudioChapter(current)
    }
    target.current.set(chapter.sky)
    fogColor.current.set(chapter.fog)
    if (!scene.background) scene.background = new THREE.Color(chapter.sky)
    if (!scene.fog) scene.fog = new THREE.Fog(chapter.fog, 24, 82)
    const bg = scene.background as THREE.Color
    const fog = scene.fog as THREE.Fog
    bg.lerp(target.current, 1 - Math.exp(-dt * 1.4))
    fog.color.lerp(fogColor.current, 1 - Math.exp(-dt * 1.4))
  })
  return null
}

function Lights() {
  const quality = useGame((state) => state.quality)
  const current = useGame((state) => state.currentChapter)
  const coarsePointer = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])
  const light = useRef<THREE.DirectionalLight>(null)
  const target = useRef<THREE.Group>(null)
  const z = chapterZ(current)
  const shadows = quality === 'high' || (quality === 'auto' && !coarsePointer)

  useEffect(() => {
    if (!light.current || !target.current) return
    light.current.target = target.current
    light.current.position.set(12, 18, z + 8)
    target.current.position.set(0, 0, z - 3)
    target.current.updateMatrixWorld()
  }, [z])

  return (
    <group>
      <hemisphereLight args={[C.paper, '#8a6748', 1.48]} />
      <directionalLight
        ref={light}
        position={[12, 18, z + 8]}
        color="#ffe2c2"
        intensity={quality === 'lite' ? 1.25 : 1.72}
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={55}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-normalBias={0.025}
      />
      <group ref={target} position={[0, 0, z - 3]} />
      <ambientLight intensity={0.26} />
    </group>
  )
}

function Backdrop() {
  const clouds = useMemo<Transform[]>(() => {
    const items: Transform[] = []
    const addCloud = (x: number, y: number, z: number, scale: number, rotationY: number, warm: boolean) => {
      const shades = warm ? ['#fffaf0', '#fbf6ee', '#f6eddf'] : ['#fbf6ee', '#f8f0e4', '#f3e9da']
      const lobes: Array<[number, number, number, number, number, number]> = [
        [0, 0, 0, 1.7, 0.7, 0.95],
        [-0.95, 0.04, 0.12, 0.95, 0.58, 0.72],
        [1.02, 0.03, -0.06, 1.05, 0.6, 0.82],
        [0.28, 0.32, 0.04, 0.9, 0.62, 0.68],
      ]
      lobes.forEach(([ox, oy, oz, sx, sy, sz], lobeIndex) => {
        items.push({
          position: [x + ox * scale, y + oy * scale, z + oz * scale],
          scale: [sx * scale, sy * scale, sz * scale],
          rotation: [0, rotationY + lobeIndex * 0.08, 0],
          color: shades[lobeIndex % shades.length],
        })
      })
    }
    for (let i = 0; i < 28; i++) {
      const z = -i * 12 - 4
      const side = i % 2 ? 1 : -1
      addCloud(side * (23 + (i % 5) * 3.5), 10.5 + (i % 4) * 1.8, z, 0.78 + (i % 3) * 0.08, i * 0.3, i % 3 !== 0)
      if (i % 2 === 0) {
        addCloud(side * (8.5 + (i % 4) * 2.4), 13.2 + (i % 3) * 1.25, z - 5, 0.48 + (i % 3) * 0.06, -i * 0.22, i % 4 !== 0)
      }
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
      <InstancedSpheres items={clouds} radius={1} color="#ffffff" segments={12} castShadow={false} receiveShadow={false} basic />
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
  dts: number[]
  minDt: number
  highHzFrames: number
  worst: number
  lastAdjust: number
  level: number
}

const KNOWN_REFRESH_HZ = [60, 75, 90, 120, 144, 165, 240]

function refreshCapHz(dt: number) {
  if (!Number.isFinite(dt) || dt <= 0) return 0
  const hz = 1 / dt
  return KNOWN_REFRESH_HZ.find((rate) => Math.abs(hz - rate) / rate < 0.12) ?? 0
}

function lowerQuartileHz(dts: number[]) {
  const sorted = [...dts].sort((a, b) => a - b)
  return refreshCapHz(sorted[Math.floor((sorted.length - 1) * 0.25)] ?? 0)
}

function PerfGovernor() {
  const { gl, setDpr, scene } = useThree()
  const quality = useGame((state) => state.quality)
  const sample = useRef<PerfSample>({ frames: 0, elapsed: 0, dts: [], minDt: Number.POSITIVE_INFINITY, highHzFrames: 0, worst: 0, lastAdjust: 0, level: 0 })

  useFrame(({ gl: renderer }, dt) => {
    const s = sample.current
    s.frames++
    s.elapsed += dt
    s.dts.push(dt)
    if (dt > 0) {
      s.minDt = Math.min(s.minDt, dt)
      if (refreshCapHz(dt) >= 120) s.highHzFrames++
    }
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
    let refreshHz = lowerQuartileHz(s.dts)
    const minHz = refreshCapHz(s.minDt)
    if (refreshHz <= 60 && minHz >= 120 && s.highHzFrames >= 3) refreshHz = minHz
    ;(window as unknown as { __v6Perf?: unknown }).__v6Perf = {
      fps: Math.round(fps * 10) / 10,
      frameMs: Math.round((s.elapsed / s.frames) * 1000 * 100) / 100,
      worstMs: Math.round(s.worst * 1000 * 100) / 100,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      quality,
      refreshHz: refreshHz || null,
    }

    if (quality === 'auto' || quality === 'balanced') {
      const now = performance.now()
      if (now - s.lastAdjust > 2500) {
        const base = Math.min(window.devicePixelRatio || 1, quality === 'balanced' ? 1.25 : 1.65)
        const lowerCap = refreshHz > 0 && refreshHz < 100
        const heavyFps = lowerCap ? refreshHz * 0.82 : 92
        const recoveredFps = lowerCap ? refreshHz * 0.94 : 112
        if (fps < heavyFps && s.level < 2) {
          s.level++
          s.lastAdjust = now
          setDpr(Math.max(0.85, base - s.level * 0.25))
        } else if (fps > recoveredFps && s.level > 0) {
          s.level--
          s.lastAdjust = now
          setDpr(Math.max(0.85, base - s.level * 0.25))
        }
      }
    }

    s.frames = 0
    s.elapsed = 0
    s.dts = []
    s.minDt = Number.POSITIVE_INFINITY
    s.highHzFrames = 0
    s.worst = 0
  })
  return null
}
