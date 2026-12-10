/** Dependency-free mutable math used by the deterministic engine. No per-frame allocation. */
export type Vec3 = { x: number; y: number; z: number }
export const vec3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z })
export const set3 = (out: Vec3, x: number, y: number, z: number) => { out.x = x; out.y = y; out.z = z; return out }
export const copy3 = (out: Vec3, a: Vec3) => set3(out, a.x, a.y, a.z)
export const add3 = (out: Vec3, a: Vec3, b: Vec3) => set3(out, a.x + b.x, a.y + b.y, a.z + b.z)
export const sub3 = (out: Vec3, a: Vec3, b: Vec3) => set3(out, a.x - b.x, a.y - b.y, a.z - b.z)
export const scale3 = (out: Vec3, a: Vec3, s: number) => set3(out, a.x * s, a.y * s, a.z * s)
export const dot3 = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z
export const lenSq3 = (a: Vec3) => dot3(a, a)
export const len3 = (a: Vec3) => Math.sqrt(lenSq3(a))
export const norm3 = (out: Vec3, a: Vec3) => { const l = len3(a); return l > 1e-9 ? scale3(out, a, 1 / l) : set3(out, 0, 0, 0) }
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const dampFactor = (smoothing: number, dt: number) => 1 - Math.exp(-smoothing * dt)
export const angleDelta = (a: number, b: number) => {
  let d = (b - a) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}
export const fnv1a = (text: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return (h >>> 0).toString(16).padStart(8, '0')
}
