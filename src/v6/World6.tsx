import { Suspense, useEffect, useMemo, useRef } from 'react'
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
      <PlayerHand />
      <PerfGovernor />
    </group>
  )
}

function PlayerHand() {
  const { camera, scene } = useThree()
  const groupRef = useRef<THREE.Group | null>(null)
  const lastCameraPosition = useRef<THREE.Vector3 | null>(null)
  const bobAmount = useRef(0)
  useFrame(({ clock }, dt) => {
    const group = groupRef.current
    if (!group) return
    if (!lastCameraPosition.current) {
      lastCameraPosition.current = camera.position.clone()
      return
    }
    const last = lastCameraPosition.current
    const distance = Math.hypot(camera.position.x - last.x, camera.position.z - last.z)
    const speed = dt > 0 ? distance / dt : 0
    last.copy(camera.position)
    const target = Math.min(1, speed / 3.2)
    bobAmount.current += (target - bobAmount.current) * Math.min(1, dt * 7)
    const stride = clock.elapsedTime * (5.6 + speed * 0.55)
    group.position.y = -0.025 + Math.sin(stride) * 0.011 * bobAmount.current
    group.rotation.x = Math.sin(stride) * 0.006 * bobAmount.current
    group.rotation.z = Math.sin(stride * 0.5) * 0.016 * bobAmount.current
  })
  useEffect(() => {
    const group = new THREE.Group()
    groupRef.current = group
    group.position.set(0, -0.025, 0)
    group.scale.setScalar(0.34)
    const skin = new THREE.MeshStandardMaterial({ color: '#c99468', roughness: 0.86 })
    const paper = new THREE.MeshStandardMaterial({ color: '#fbf6ee', roughness: 0.88 })
    const ink = new THREE.MeshStandardMaterial({ color: '#3b3330', roughness: 0.82 })
    const accent = new THREE.MeshStandardMaterial({ color: '#d9825b', roughness: 0.84 })

    const notebook = new THREE.Group()
    notebook.position.set(-0.5, -0.46, -0.86)
    notebook.rotation.set(-0.42, 0.25, -0.1)
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.17), paper)
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.012, 0.182), accent)
    cover.position.y = -0.016
    const lineGeo = new THREE.BoxGeometry(0.15, 0.003, 0.006)
    for (let i = 0; i < 3; i++) {
      const line = new THREE.Mesh(lineGeo, ink)
      line.position.set(-0.015, 0.012, -0.045 + i * 0.04)
      notebook.add(line)
    }
    notebook.add(cover, pages)
    group.add(notebook)

    const hand = new THREE.Group()
    hand.position.set(0.52, -0.47, -0.86)
    hand.rotation.set(-0.18, -0.24, 0.08)
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), skin)
    palm.scale.set(1.0, 0.58, 1.28)
    hand.add(palm)
    const fingerGeo = new THREE.CapsuleGeometry(0.012, 0.06, 4, 8)
    for (let i = 0; i < 3; i++) {
      const finger = new THREE.Mesh(fingerGeo, skin)
      finger.position.set(-0.028 + i * 0.028, 0.006, -0.075)
      finger.rotation.x = Math.PI / 2.35
      hand.add(finger)
    }
    const pen = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.18, 4, 8), ink)
    pen.position.set(0.035, 0.025, -0.055)
    pen.rotation.set(Math.PI / 2.1, 0.15, -0.35)
    hand.add(pen)
    group.add(hand)

    scene.add(camera)
    camera.add(group)
    return () => {
      groupRef.current = null
      camera.remove(group)
      scene.remove(camera)
      lineGeo.dispose()
      fingerGeo.dispose()
      skin.dispose(); paper.dispose(); ink.dispose(); accent.dispose()
    }
  }, [camera, scene])
  return null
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
      <hemisphereLight args={[C.paper, '#8a6748', 1.9]} />
      <directionalLight
        ref={light}
        position={[12, 18, z + 8]}
        intensity={quality === 'lite' ? 1.25 : 1.55}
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
