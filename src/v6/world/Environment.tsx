import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from './chapters'
import type { ChapterId, QualityLevel, RenderStats } from './types'

export interface ChapterEnvironmentProps {
  chapter: ChapterId
  quality?: QualityLevel
  densityScale?: number
  reducedMotion?: boolean
  includeCharacters?: boolean
  includeLights?: boolean
  /** Draw collision proxies and landmark anchor rings for engine integration/debugging. */
  debug?: boolean
  /** Receives immutable metadata when the chapter mounts. */
  onReady?: (definition: (typeof CHAPTERS)[ChapterId]) => void
}

/** Data-driven mount point for one v6 story environment. */
export function ChapterEnvironment({
  chapter,
  quality = 'high',
  densityScale = 1,
  reducedMotion = false,
  includeCharacters = true,
  includeLights = true,
  debug = false,
  onReady,
}: ChapterEnvironmentProps) {
  const definition = CHAPTERS[chapter]
  const Scene = definition.scene
  useEffect(() => {
    onReady?.(definition)
  }, [definition, onReady])
  return (
    <group userData={{ chapter, definition }}>
      <Scene quality={quality} densityScale={densityScale} reducedMotion={reducedMotion} includeCharacters={includeCharacters} includeLights={includeLights} />
      {debug ? <DebugWorldOverlays definition={definition} /> : null}
    </group>
  )
}

function DebugWorldOverlays({ definition }: { definition: (typeof CHAPTERS)[ChapterId] }) {
  const proxyMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#d9825b', wireframe: true, transparent: true, opacity: 0.35 }), [])
  const walkableMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#8fb36b', wireframe: true, transparent: true, opacity: 0.2 }), [])
  const anchorMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#3b3330', wireframe: true, transparent: true, opacity: 0.35 }), [])
  return (
    <group>
      {definition.collisionProxies.map((proxy) => {
        const material = proxy.walkable ? walkableMaterial : proxyMaterial
        if (proxy.shape.type === 'box') {
          return (
            <mesh key={proxy.id} position={proxy.position} rotation={[0, proxy.rotationY ?? 0, 0]} material={material}>
              <boxGeometry args={proxy.shape.size} />
            </mesh>
          )
        }
        return (
          <mesh key={proxy.id} position={proxy.position} material={material}>
            <cylinderGeometry args={[proxy.shape.radius, proxy.shape.radius, proxy.shape.height, 16]} />
          </mesh>
        )
      })}
      {definition.anchors.map((anchor) => (
        <mesh key={anchor.id} position={anchor.position} rotation={[-Math.PI / 2, 0, 0]} material={anchorMaterial}>
          <ringGeometry args={[anchor.radius * 0.82, anchor.radius, 32]} />
        </mesh>
      ))}
    </group>
  )
}

/** Optional runtime verifier. Mount inside the same Canvas as one or more ChapterEnvironment scenes. */
export function RenderStatsProbe({
  interval = 0.5,
  onStats,
}: {
  interval?: number
  onStats: (stats: RenderStats) => void
}) {
  const gl = useThree((state) => state.gl)
  const elapsed = useRef(0)
  useFrame((_, dt) => {
    elapsed.current += dt
    if (elapsed.current < interval) return
    elapsed.current = 0
    const info = gl.info
    onStats({
      calls: info.render.calls,
      triangles: info.render.triangles,
      points: info.render.points,
      lines: info.render.lines,
      frame: info.render.frame,
    })
  })
  return null
}

export function chapterSpawn(chapter: ChapterId) {
  return CHAPTERS[chapter].spawn
}

export function chapterCollisionProxies(chapter: ChapterId) {
  return CHAPTERS[chapter].collisionProxies
}

export function chapterAnchors(chapter: ChapterId) {
  return CHAPTERS[chapter].anchors
}
