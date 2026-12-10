import * as THREE from 'three'
import { CollisionWorld } from '../engine/collision'
import { InteractionWorld } from '../engine/interaction'
import { FirstPersonController } from '../player/controller'
import { FrameRecorder, summarizeFrames, rendererCounts, heapNow, type PerfSummary } from './instrumentation'
import { AdaptiveQuality, detectMobileQuality } from './quality'

/**
 * Engine-only browser harness served by Vite at /src/v6/perf/index.html.
 * It is intentionally not part of the product shell; integration lanes can reuse the same contracts.
 */
const canvas = document.createElement('canvas')
canvas.id = 'v6-perf-canvas'
document.body.appendChild(canvas)
document.body.style.margin = '0'
document.body.style.overflow = 'hidden'
canvas.style.width = '100vw'
canvas.style.height = '100vh'
canvas.style.display = 'block'
canvas.style.touchAction = 'none'

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

const scene = new THREE.Scene()
scene.background = new THREE.Color(0xf3eadf)
scene.fog = new THREE.Fog(0xf3eadf, 24, 135)
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.05, 220)

const collision = new CollisionWorld(2048)
const interactions = new InteractionWorld(64)
const controller = new FirstPersonController(collision, interactions)
controller.input.attach(canvas)
controller.spawn(0, 0.02, 10, 0)

// Ground and deterministic collider layout. Visual positions mirror collision exactly.
collision.addBox({ x: 0, y: -0.25, z: 0 }, { x: 80, y: 0.5, z: 120 }, { walkable: true, blocking: true })
for (let i = 0; i < 12; i++) {
  const x = -18 + (i % 4) * 12
  const z = -8 - Math.floor(i / 4) * 14
  const h = 0.35 + (i % 3) * 0.22
  collision.addBox({ x, y: h / 2, z }, { x: 2.4, y: h, z: 2.4 }, { walkable: true, blocking: true })
}

const ground = new THREE.Mesh(new THREE.BoxGeometry(80, 0.5, 120), new THREE.MeshStandardMaterial({ color: 0xdcc9ae, roughness: 0.92 }))
ground.position.y = -0.25
ground.receiveShadow = true
scene.add(ground)

const blockGeo = new THREE.BoxGeometry(2.4, 1, 2.4)
const blockMat = new THREE.MeshStandardMaterial({ color: 0xbb7051, roughness: 0.86 })
for (let i = 0; i < 12; i++) {
  const x = -18 + (i % 4) * 12
  const z = -8 - Math.floor(i / 4) * 14
  const h = 0.35 + (i % 3) * 0.22
  const mesh = new THREE.Mesh(blockGeo, blockMat)
  mesh.scale.y = h
  mesh.position.set(x, h / 2, z)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}

const grassGeo = new THREE.BoxGeometry(0.16, 0.75, 0.16)
const grassMat = new THREE.MeshStandardMaterial({ color: 0x77965d, roughness: 1 })
const grassCount = 900
const grass = new THREE.InstancedMesh(grassGeo, grassMat, grassCount)
grass.castShadow = true
const matrix = new THREE.Matrix4()
const quat = new THREE.Quaternion()
const scale = new THREE.Vector3()
const pos = new THREE.Vector3()
for (let i = 0; i < grassCount; i++) {
  const gx = ((i * 37) % 78) - 39
  const gz = ((i * 53) % 112) - 58
  const s = 0.7 + ((i * 19) % 40) / 100
  pos.set(gx, 0.35 * s, gz)
  quat.setFromEuler(new THREE.Euler(0, i * 0.37, 0.04 * Math.sin(i)))
  scale.setScalar(s)
  matrix.compose(pos, quat, scale)
  grass.setMatrixAt(i, matrix)
}
scene.add(grass)

const hemi = new THREE.HemisphereLight(0xfff8ec, 0x897a69, 2.2)
scene.add(hemi)
const sun = new THREE.DirectionalLight(0xfff2dd, 3.2)
sun.position.set(18, 30, 14)
sun.castShadow = true
sun.shadow.mapSize.set(1536, 1536)
sun.shadow.camera.left = -45; sun.shadow.camera.right = 45; sun.shadow.camera.top = 55; sun.shadow.camera.bottom = -55
scene.add(sun)

interactions.add({
  id: 'perf-node', pos: { x: 0, y: 1.2, z: -8 }, radius: 0.7, promptRadius: 3.2, enabled: true, once: false,
  onUse: () => { window.dispatchEvent(new CustomEvent('v6-perf-use')) },
})
const nodeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshStandardMaterial({ color: 0x4468b0, roughness: 0.6 }))
nodeMesh.position.set(0, 1.2, -8)
nodeMesh.castShadow = true
scene.add(nodeMesh)

const quality = new AdaptiveQuality((level) => {
  const dpr = Math.min(devicePixelRatio || 1, detectMobileQuality() ? level.maxDprMobile : level.pixelRatioCap)
  renderer.setPixelRatio(dpr)
  renderer.shadowMap.enabled = level.shadowMap
  sun.castShadow = level.shadowMap
  sun.shadow.mapSize.set(level.shadowResolution, level.shadowResolution)
  scene.fog = new THREE.Fog(0xf3eadf, 24, level.viewDistance)
}, { mobile: detectMobileQuality() })

const rec = new FrameRecorder(4096)
const counts = { calls: 0, triangles: 0 }
let running = true
let last = performance.now()
let autopilot = true
let interactionSeen = ''

function resize() {
  camera.aspect = innerWidth / Math.max(1, innerHeight)
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight, false)
}
addEventListener('resize', resize)
resize()

function frame(now: number) {
  if (!running) return
  const frameStart = performance.now()
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
  last = now

  if (autopilot) {
    controller.input.virtualMove(0, 1)
    controller.input.virtualSprint(false)
  }
  controller.update(dt)
  controller.applyCamera(camera)
  controller.useFocused()
  if (controller.focusedInteractionId) interactionSeen = controller.focusedInteractionId
  nodeMesh.rotation.y += dt * 0.7

  const renderStart = performance.now()
  renderer.render(scene, camera)
  const renderMs = performance.now() - renderStart
  rendererCounts(renderer.info, counts)
  const cpuMs = performance.now() - frameStart
  quality.sample(dt * 1000)
  rec.end(now, cpuMs, renderMs, counts.calls, counts.triangles, heapNow())
  requestAnimationFrame(frame)
}

rec.begin(performance.now())
requestAnimationFrame(frame)

const hook = {
  summary: (): PerfSummary => summarizeFrames(rec),
  renderer: () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    pixelRatio: renderer.getPixelRatio(),
  }),
  state: () => ({
    pos: { ...controller.state.pos }, yaw: controller.state.yaw, pitch: controller.state.pitch, pointerLocked: controller.input.pointerLocked, grounded: controller.state.grounded, step: controller.clock.step,
    simTime: controller.clock.simTime, quality: quality.level.name, interaction: controller.focusedInteractionId, interactionSeen,
  }),
  input: (x: number, z: number, sprint = false) => { autopilot = false; controller.input.virtualMove(x, z); controller.input.virtualSprint(sprint) },
  autopilot: (on: boolean) => { autopilot = on; if (!on) controller.input.virtualMove(0, 0) },
  resetPlayer: () => controller.spawn(0, 0.02, 10, 0),
  jump: () => controller.input.pressJump(),
  use: () => controller.input.pressUse(),
  qualityTest: () => {
    const applied: string[] = []
    const testQuality = new AdaptiveQuality((level) => { applied.push(level.name) }, { mobile: false, initialLevel: 1, holdFrames: 1 })
    for (let i = 0; i < 60; i++) testQuality.sample(20)
    const degraded = testQuality.level.name
    for (let i = 0; i < 300; i++) testQuality.sample(1)
    return { applied, degraded, recovered: testQuality.level.name }
  },
  reset: () => { rec.head = 0; rec.count = 0; rec.frame = 0; rec.begin(performance.now()) },
  stop: () => { running = false },
}
;(window as unknown as { __v6Perf: typeof hook }).__v6Perf = hook
