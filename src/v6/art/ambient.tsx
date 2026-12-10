import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { AmbientSpec } from '../world/types'

export function useReducedMotionPreference() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

/** Tiny transform animator for paper, foliage, cables, signs and sensor motes. */
export function AmbientMotion({
  spec,
  reducedMotion = false,
  children,
}: {
  spec: AmbientSpec
  reducedMotion?: boolean
  children: ReactNode
}) {
  const group = useRef<THREE.Group>(null)
  const base = useRef<{ position: THREE.Vector3; rotation: THREE.Euler } | null>(null)
  useFrame(({ clock }) => {
    const node = group.current
    if (!node) return
    if (!base.current) base.current = { position: node.position.clone(), rotation: node.rotation.clone() }
    const off = reducedMotion && spec.reducedMotion !== 'reduced'
    const scale = off ? 0 : reducedMotion ? 0.25 : 1
    const t = clock.elapsedTime * spec.speed + (spec.phase ?? 0)
    const amount = spec.amplitude * scale
    node.position.copy(base.current.position)
    node.rotation.copy(base.current.rotation)
    if (spec.type === 'bob') node.position.y += Math.sin(t) * amount
    if (spec.type === 'sway') node.rotation.z += Math.sin(t) * amount
    if (spec.type === 'rotate') node.rotation.y += t * amount
    if (spec.type === 'drift') {
      node.position.x += Math.sin(t) * amount
      node.position.z += Math.cos(t * 0.7) * amount * 0.5
    }
    if (spec.type === 'pulse' || spec.type === 'flicker') {
      const s = 1 + Math.sin(t) * amount * (spec.type === 'flicker' ? 0.5 : 1)
      node.scale.setScalar(Math.max(0.001, s))
    }
  })
  return <group ref={group} userData={{ noMerge: true }}>{children}</group>
}

/** A warm clay scene light rig sized for small first-person sets. */
export function ClayLightRig({ indoor = false, intensity = 1 }: { indoor?: boolean; intensity?: number }) {
  return (
    <group>
      <hemisphereLight args={['#f8ecdc', '#8fa083', indoor ? 1.6 * intensity : 2.1 * intensity]} />
      <directionalLight
        position={indoor ? [3.5, 6, 2] : [5, 7, 4]}
        intensity={indoor ? 2.1 * intensity : 2.8 * intensity}
        color="#fff0d8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.7 * intensity} color="#c9dbe2" />
    </group>
  )
}
