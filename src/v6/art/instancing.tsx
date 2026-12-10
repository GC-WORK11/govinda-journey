import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { clayMaterial } from './materials'
import { geometries } from './geometry'

export type InstanceTransform = {
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
  color?: string
}

type Common = {
  instances: InstanceTransform[]
  color: string
  roughness?: number
  castShadow?: boolean
  receiveShadow?: boolean
}

function useInstances(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  instances: InstanceTransform[],
  castShadow = true,
  receiveShadow = true,
) {
  const mesh = useMemo(() => {
    const instanced = new THREE.InstancedMesh(geometry, material, Math.max(1, instances.length))
    instanced.castShadow = castShadow
    instanced.receiveShadow = receiveShadow
    instanced.frustumCulled = true
    return instanced
  }, [geometry, material, instances.length, castShadow, receiveShadow])
  const matrix = useMemo(() => new THREE.Matrix4(), [])
  const quaternion = useMemo(() => new THREE.Quaternion(), [])
  const euler = useMemo(() => new THREE.Euler(), [])
  const color = useMemo(() => new THREE.Color(), [])
  useLayoutEffect(() => {
    mesh.count = instances.length
    instances.forEach((instance, index) => {
      euler.set(...(instance.rotation ?? [0, 0, 0]))
      quaternion.setFromEuler(euler)
      const scale = instance.scale ?? 1
      const scaleVector = Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale)
      matrix.compose(new THREE.Vector3(...instance.position), quaternion, scaleVector)
      mesh.setMatrixAt(index, matrix)
      if (instance.color) mesh.setColorAt(index, color.set(instance.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [mesh, instances, matrix, quaternion, euler, color])
  return mesh
}

function InstancedPrimitive({ kind, instances, color, roughness = 0.93, castShadow = true, receiveShadow = true }: Common & { kind: 'box' | 'sphere' | 'cylinder' | 'cone' }) {
  const geo = geometries()[kind]
  const normalizedInstances = useMemo(
    () => instances.map((instance) => ({ ...instance, color: instance.color ?? color })),
    [instances, color],
  )
  const material = clayMaterial('#ffffff', { roughness })
  const mesh = useInstances(geo, material, normalizedInstances, castShadow, receiveShadow)
  return <primitive object={mesh} />
}

export function InstancedBoxes(props: Common) {
  return <InstancedPrimitive {...props} kind="box" />
}

export function InstancedSpheres(props: Common) {
  return <InstancedPrimitive {...props} kind="sphere" />
}

export function InstancedCylinders(props: Common) {
  return <InstancedPrimitive {...props} kind="cylinder" />
}

export function InstancedCones(props: Common) {
  return <InstancedPrimitive {...props} kind="cone" />
}

/** Deterministic ring/scatter instance factory shared by all environments. */
export function useScatterInstances({
  count,
  radius,
  seed,
  scale = [0.08, 0.08, 0.08] as [number, number, number],
  band = [0.25, 0.9] as [number, number],
  y = 0,
  avoidCenter = 0,
  avoid = [] as [number, number, number][],
}: {
  count: number
  radius: number
  seed: number
  scale?: [number, number, number]
  band?: [number, number]
  y?: number | ((distance: number) => number)
  avoidCenter?: number
  avoid?: [number, number, number][]
}) {
  return useMemo(() => {
    const rnd = (n: number) => {
      const x = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453
      return x - Math.floor(x)
    }
    const instances: InstanceTransform[] = []
    for (let tries = 0; tries < count * 4 && instances.length < count; tries++) {
      const a = rnd(tries * 2 + 1) * Math.PI * 2
      const d = (band[0] + rnd(tries * 2 + 2) * (band[1] - band[0])) * radius
      if (d < avoidCenter) continue
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      if (avoid.some(([ax, az, ar]) => (x - ax) ** 2 + (z - az) ** 2 < ar * ar)) continue
      const yy = typeof y === 'function' ? y(d) : y
      instances.push({
        position: [x, yy, z],
        rotation: [0, rnd(tries * 3) * Math.PI * 2, 0],
        scale,
      })
    }
    return instances
  }, [count, radius, seed, JSON.stringify(scale), JSON.stringify(band), avoidCenter, JSON.stringify(avoid)])
}
