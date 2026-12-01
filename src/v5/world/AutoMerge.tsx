/**
 * AutoMerge — draw-call cut for static, non-interactive dressing.
 * Bakes every visible opaque mesh under it into ONE mesh per material
 * (BufferGeometryUtils.mergeGeometries) and hides the originals. The
 * originals stay in the tree, so blocker refs, raycasts (three ignores
 * `visible` when raycasting) and per-material animation (e.g. emissive
 * damping on a shared material) are unchanged. Only wrap things whose
 * meshes never move.
 *
 * V7: re-bakes when the subtree's eligible mesh count changes — GLB props
 * inside <Suspense> resolve after the first bake, and conditional dressing
 * that mounts later gets folded in too. Wrap the moving bits in <NoMerge>
 * (or keep them outside) — anything whose transform or material animates
 * still must not be merged.
 *
 * V8 (perfqa): an optional `deps` re-bakes explicitly when a prop flips
 * material *identity* without changing the mesh count (e.g. a lamp head
 * swapping clay -> lit material on unlock), which the poll can't see.
 *
 * V9 (cold boot): the bake never blocks the first frame again. Measuring
 * production boot, the synchronous useLayoutEffect bake cost ~3.4 s of the
 * ~9 s time-to-playable — every vertex transform ran inside the very first
 * commit. Now the world paints unmerged first and a module-level scheduler
 * works the bake in time-sliced slices (~6 ms per frame, one job at a time
 * across all islands). The swap is visually identical, so the late arrival
 * of the merged mesh is invisible — the only cost is a few extra draw calls
 * for the first seconds.
 */
import { useEffect, useRef, type DependencyList, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const KEEP = new Set(['position', 'normal', 'color', 'uv'])
/** per-frame main-thread budget for bake work — small enough to never jank input */
const SLICE_MS = 6

type BakeState = { added: THREE.Mesh[]; hidden: THREE.Mesh[]; n: number; poll: number }

type Job = {
  g: THREE.Group
  s: BakeState
  meshes: THREE.Mesh[] | null
  buckets: Map<THREE.Material, { geos: THREE.BufferGeometry[]; shadow: boolean }>
  cursor: number
  mergeQueue: [THREE.Material, { geos: THREE.BufferGeometry[]; shadow: boolean }][] | null
  cancelled: boolean
  out: THREE.Mesh[]
  done: () => void
}

/* module-level queue: one job at a time, across every AutoMerge instance */
const queue: Job[] = []
let active: Job | null = null

const nomerge = () => new URLSearchParams(location.search).has('nomerge')

function enqueue(job: Job) {
  // a re-bake request for the same group replaces a queued one — only the
  // latest state of the world is worth baking
  for (let i = queue.length - 1; i >= 0; i--) if (queue[i].g === job.g) queue.splice(i, 1)
  queue.push(job)
}

/** Advance the active job by one time slice; called from every instance's
 * useFrame — whichever fires first in a frame does the work, the rest no-op. */
function pump() {
  if (nomerge()) { queue.length = 0; active = null; return }
  const t0 = performance.now()
  while (performance.now() - t0 < SLICE_MS) {
    if (!active) {
      active = queue.shift() ?? null
      if (!active) return
    }
    if (active.cancelled || !active.g.parent) { active = null; continue }
    if (step(active)) active = null // step returns true when the job is complete
  }
}

/** one slice of one job. Phases: collect → transform (per mesh) → merge (per
 * bucket) → swap. Returns true when finished. */
function step(job: Job): boolean {
  const { g, s } = job

  if (!job.meshes) {
    g.updateWorldMatrix(true, true)
    const list: THREE.Mesh[] = []
    g.traverse((o) => { if (eligible(o as THREE.Mesh, g)) list.push(o as THREE.Mesh) })
    job.meshes = list
    job.cursor = 0
    return list.length === 0
  }

  if (!job.mergeQueue) {
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert()
    const tEnd = performance.now() + SLICE_MS
    while (job.cursor < job.meshes.length) {
      if (performance.now() > tEnd) return false
      const m = job.meshes[job.cursor++]
      if (!eligible(m, g)) continue
      const mat = m.material as THREE.Material
      let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      for (const k of Object.keys(geo.attributes)) if (!KEEP.has(k)) geo.deleteAttribute(k)
      geo.morphAttributes = {}; geo.morphTargetsRelative = false
      if (!geo.attributes.normal) geo.computeVertexNormals()
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))
      const b = job.buckets.get(mat) ?? { geos: [], shadow: false }
      b.geos.push(geo); b.shadow ||= m.castShadow; job.buckets.set(mat, b)
    }
    job.mergeQueue = [...job.buckets.entries()]
    return job.mergeQueue.length === 0
  }

  // merge per bucket within the time slice — the allocation+copy of one
  // mergeGeometries call is memcpy-scale, the vertex work is already behind us
  const tEndM = performance.now() + SLICE_MS
  while (job.mergeQueue.length > 0) {
    const [mat, { geos, shadow }] = job.mergeQueue.shift()!
    const names = new Set<string>()
    geos.forEach((geo) => Object.keys(geo.attributes).forEach((k) => names.add(k)))
    geos.forEach((geo) => {
      for (const k of names) {
        if (geo.attributes[k]) continue
        const n = geo.attributes.position.count
        const item = k === 'color' ? 3 : 2
        const arr = new Float32Array(n * item)
        if (k === 'color') arr.fill(1)
        geo.setAttribute(k, new THREE.BufferAttribute(arr, item))
      }
    })
    const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0]
    geos.forEach((x) => x !== merged && x.dispose())
    if (merged) {
      const mesh = new THREE.Mesh(merged, mat)
      mesh.castShadow = shadow; mesh.receiveShadow = true
      mesh.raycast = () => {}           // collisions/occlusion keep using the hidden originals
      mesh.userData.autoMerged = true
      job.out.push(mesh)
    }
    if (performance.now() > tEndM) break
  }
  if (job.mergeQueue.length > 0) return false

  /* swap: undo the previous bake, add the new merged meshes, hide originals —
   * atomic in one frame so the world never shows a half-baked state */
  for (const m of s.added) { g.remove(m); m.geometry.dispose() }
  for (const m of s.hidden) m.visible = true
  s.added = []; s.hidden = []
  for (const mesh of job.out) { g.add(mesh); s.added.push(mesh) }
  if (job.meshes) for (const m of job.meshes) if (eligible(m, g)) { m.visible = false; s.hidden.push(m) }
  s.n = count(g)
  job.done()
  return true
}

export function AutoMerge({ children, deps = [] }: { children: ReactNode; deps?: DependencyList }) {
  const root = useRef<THREE.Group>(null)
  const st = useRef<BakeState & { job?: Job | null }>({ added: [], hidden: [], n: -1, poll: 0, job: null })

  /* count of meshes a bake would collect — the cheap poll that decides re-bakes */
  const requestBake = () => {
    const g = root.current
    if (!g || nomerge()) return
    const s = st.current
    if (s.job) s.job.cancelled = true
    const job: Job = {
      g, s, meshes: null, buckets: new Map(), cursor: 0, mergeQueue: null,
      cancelled: false, out: [], done: () => { if (st.current.job === job) st.current.job = null },
    }
    s.job = job
    enqueue(job)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    // defer past the first presented frame — the world paints unmerged, the
    // bake catches up in the background over the next frames
    const t = window.setTimeout(requestBake, 50)
    return () => {
      window.clearTimeout(t)
      const s = st.current
      if (s.job) s.job.cancelled = true
      const g = root.current
      for (const m of s.added) { g?.remove(m); m.geometry.dispose() }
      for (const m of s.hidden) m.visible = true
      s.added = []; s.hidden = []
    }
  }, deps)

  /* late mounts (Suspense props, conditional dressing) re-bake once per poll */
  useFrame((_, dt) => {
    pump()
    const s = st.current
    s.poll += dt
    if (s.poll < 0.4) return
    s.poll = 0
    const g = root.current
    if (!g || s.job) return
    // re-bake on new eligible meshes, or when a wrapped child unmounted:
    // a detached original's parent chain no longer reaches this group
    if (count(g) !== s.n || s.hidden.some((m) => {
      for (let p: THREE.Object3D | null = m; p; p = p.parent) if (p === g) return false
      return true
    })) requestBake()
  })

  return <group ref={root}>{children}</group>
}

function count(g: THREE.Group) {
  let n = 0
  g.traverse((o) => { if (eligible(o as THREE.Mesh, g)) n++ })
  return n
}

/** a mesh the bake would collect (same predicate for bake + the poll count) */
function eligible(m: THREE.Mesh, g: THREE.Group) {
  if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return false
  if (!m.visible || m.userData.autoMerged) return false
  const mat = m.material as THREE.Material
  if (Array.isArray(mat) || mat.transparent || !mat.colorWrite || mat.visible === false) return false
  for (let p: THREE.Object3D | null = m; p && p !== g; p = p.parent) if (!p.visible || p.userData.noMerge) return false
  return true
}

/** Carve a moving/interactive subtree out of an enclosing <AutoMerge>. */
export function NoMerge({ children }: { children: ReactNode }) {
  return <group userData={{ noMerge: true }}>{children}</group>
}
