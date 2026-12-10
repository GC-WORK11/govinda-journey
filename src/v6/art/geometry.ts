import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paintGeometry } from './materials'

const unitBox = new THREE.BoxGeometry(1, 1, 1)
const unitSphere = new THREE.SphereGeometry(1, 18, 12)
const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 16)
const unitCone = new THREE.ConeGeometry(1, 1, 14)

export function geometries() {
  return { box: unitBox, sphere: unitSphere, cylinder: unitCylinder, cone: unitCone }
}

export function seeded(seed: number) {
  return (n: number) => {
    const x = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453
    return x - Math.floor(x)
  }
}

export type PutSpec = {
  kind: 'box' | 'sphere' | 'cylinder' | 'cone'
  position: [number, number, number]
  scale: [number, number, number]
  rotation?: [number, number, number]
  color: string
  jitter?: number
}

/** Merge many small primitive props into one vertex-coloured static mesh. */
export function mergedPrimitiveGeometry(specs: PutSpec[]) {
  const matrix = new THREE.Matrix4()
  const quaternion = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const out: THREE.BufferGeometry[] = []
  for (const spec of specs) {
    const base = geometries()[spec.kind].clone()
    euler.set(...(spec.rotation ?? [0, 0, 0]))
    quaternion.setFromEuler(euler)
    matrix.compose(new THREE.Vector3(...spec.position), quaternion, new THREE.Vector3(...spec.scale))
    base.applyMatrix4(matrix)
    paintGeometry(base, spec.color, undefined, spec.jitter ?? 0.04)
    out.push(base)
  }
  const merged = out.length ? mergeGeometries(out, false) : null
  out.forEach((geometry) => geometry.dispose())
  return merged
}

export function topY(distance: number, radius = 5) {
  return distance > radius * 0.96 ? 0 : 0.05 * Math.max(0, 1 - (distance / (radius * 0.96)) ** 1.8)
}

export function platformGeometry(radius: number, color: string, seed = 1) {
  const points = [
    new THREE.Vector2(0, -0.22),
    new THREE.Vector2(radius * 0.78, -0.22),
    new THREE.Vector2(radius * 0.96, -0.14),
    new THREE.Vector2(radius, -0.03),
    new THREE.Vector2(radius * 0.96, 0),
    new THREE.Vector2(radius * 0.55, 0.035),
    new THREE.Vector2(0, 0.045),
  ]
  const geometry = new THREE.LatheGeometry(points, 64)
  const pos = geometry.attributes.position as THREE.BufferAttribute
  const rnd = seeded(seed)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const d = Math.hypot(x, z)
    if (d > radius * 0.72) {
      const a = Math.atan2(z, x)
      const wobble = 1 + 0.025 * Math.sin(a * 5 + seed) + 0.018 * Math.sin(a * 9 + seed * 0.7 + rnd(i))
      pos.setX(i, x * wobble)
      pos.setZ(i, z * wobble)
    }
  }
  geometry.computeVertexNormals()
  return paintGeometry(geometry, color, (c, _x, y) => {
    c.multiplyScalar(0.72 + 0.3 * Math.min(1, Math.max(0, (y + 0.2) / 0.25)))
  }, 0.035)
}

export function curveTube(points: [number, number, number][], radius: number, color: string, segments = 32) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
  return paintGeometry(new THREE.TubeGeometry(curve, segments, radius, 7), color, undefined, 0.025)
}
