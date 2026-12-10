#!/usr/bin/env node
/** Focused embedded-scene visual regression for origin/IIT/ALive at v6-life-game@e5d0e35. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectPage, sleep } from './cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const outDir = join(root, 'docs/v6/visual-audit')
const shotDir = join(outDir, 'screenshots')
mkdirSync(shotDir, { recursive: true })
const centerZ = (index) => -index * 44
const yawTo = (px, pz, tx, tz) => Math.atan2(-(tx - px), -(tz - pz))
const round = (v) => Number(v.toFixed(3))

const page = await connectPage()
await page.init()
await page.send('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__v6EmbeddedErrors=[];window.addEventListener('error',e=>window.__v6EmbeddedErrors.push(String(e.message||e.error||'error')));window.addEventListener('unhandledrejection',e=>window.__v6EmbeddedErrors.push('unhandledrejection: '+String(e.reason)));`,
})
const metadata = { baseline: 'v6-life-game@e5d0e35 + lane art fixes', capturedAt: new Date().toISOString(), shots: [], collision: [], dom: {}, perf: [], errors: [] }

await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const url = `http://localhost:5190/?embedded-regression=${Date.now()}`
await page.navigate(url)
await page.evaluate('localStorage.clear(); true').catch(() => {})
await page.navigate(url)
for (let i = 0; i < 80; i++) {
  if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) break
  await sleep(180)
}
await page.evaluate(`(() => {
  window.__v6.state().setQuality('high')
  window.__v6.state().reset()
  for (const chapter of window.__v6.chapters()) window.__v6.state().chapters[chapter.id] = true
  return true
})()`)
await sleep(1000)

async function teleport(x, z, yaw) {
  await page.evaluate(`window.__v6.teleport(${x}, ${z}, ${yaw}); true`)
  await sleep(90)
}
async function samplePerf() {
  return page.evaluate(`(async () => {
    window.__v6EnginePerf?.reset?.()
    await new Promise((resolve) => setTimeout(resolve, 1450))
    const s = window.__v6EnginePerf?.summary?.()
    return {
      fpsP50: s?.fpsP50 ? Number(s.fpsP50.toFixed(1)) : null,
      frameMsP95: s?.frameMsP95 ? Number(s.frameMsP95.toFixed(2)) : null,
      drawCallsP50: s?.drawCallsP50 ? Math.round(s.drawCallsP50) : null,
      trianglesP50: s?.trianglesP50 ? Math.round(s.trianglesP50) : null,
    }
  })()`, { awaitPromise: true, timeout: 5000 })
}
async function capture(name, spec = {}) {
  const perf = spec.perf ? await samplePerf() : null
  if (perf) metadata.perf.push({ shot: name, ...perf })
  await page.screenshot(join(shotDir, `${name}.png`))
  const pos = await page.evaluate('window.__v6.position()')
  metadata.shots.push({ name, file: `screenshots/${name}.png`, ...spec, position: { x: round(pos.x), z: round(pos.z), yaw: round(pos.yaw) }, perf })
}

const origin = centerZ(0)
const iit = centerZ(1)
const alive = centerZ(3)
const desktopShots = [
  ['embedded-origin-wide-entrance', 0, origin + 9.2, 0, { chapter: 'origin', zLocal: 9.2, perf: true }],
  ['embedded-origin-lamps-align', -4.9, origin + 7.0, yawTo(-4.9, origin + 7.0, -6.45, origin + 4.2), { chapter: 'origin', zLocal: 7.0 }],
  ['embedded-origin-study-notebook-align', -5.4, origin + 1.35, yawTo(-5.4, origin + 1.35, -7.15, origin - 0.85), { chapter: 'origin', zLocal: 1.35, perf: true }],
  ['embedded-origin-center-path-handmade', 0, origin + 4.8, 0, { chapter: 'origin', zLocal: 4.8 }],
  ['embedded-iit-wide-entrance', 0, iit + 9.2, 0, { chapter: 'iit', zLocal: 9.2, perf: true }],
  ['embedded-iit-campus-gate', -4.7, iit + 8.0, yawTo(-4.7, iit + 8.0, -4.7, iit + 5.66), { chapter: 'iit', zLocal: 8.0 }],
  ['embedded-iit-facade-court', -4.7, iit + 1.7, yawTo(-4.7, iit + 1.7, -4.7, iit - 3.78), { chapter: 'iit', zLocal: 1.7, perf: true }],
  ['embedded-iit-terminal-align', 1.75, iit - 3.1, yawTo(1.75, iit - 3.1, 0.2, iit - 5.5), { chapter: 'iit', zLocal: -3.1 }],
  ['embedded-alive-road-entry', 0, alive + 10.0, 0, { chapter: 'alive', zLocal: 10.0, perf: true }],
  ['embedded-alive-facade-scale', 1.7, alive + 5.4, yawTo(1.7, alive + 5.4, 4.1, alive - 0.6), { chapter: 'alive', zLocal: 5.4 }],
  ['embedded-alive-road-mid', 0, alive + 1.4, 0, { chapter: 'alive', zLocal: 1.4, perf: true }],
  ['embedded-alive-sensor-zero-align', -5.2, alive + 5.2, yawTo(-5.2, alive + 5.2, -7.2, alive + 2.8), { chapter: 'alive', zLocal: 5.2 }],
  ['embedded-alive-sensor-one-align', 1.8, alive - 4.7, yawTo(1.8, alive - 4.7, 0.5, alive - 6.8), { chapter: 'alive', zLocal: -4.7 }],
  ['embedded-alive-road-exit', 0, alive - 10.8, 0, { chapter: 'alive', zLocal: -10.8, perf: true }],
]
let lastShotChapter = null
for (const [name, x, z, yaw, spec] of desktopShots) {
  await teleport(x, z, yaw)
  const shotChapter = String(spec.chapter || '').split('/')[0]
  if (shotChapter !== lastShotChapter) await sleep(3600)
  lastShotChapter = shotChapter
  await sleep(spec.perf ? 250 : 420)
  await capture(name, spec)
}

async function movingCapture(name, x, z, yaw, ms, spec = {}) {
  await teleport(x, z, yaw)
  await sleep(3600)
  await page.keyDown('w')
  await sleep(ms)
  await page.screenshot(join(shotDir, `${name}.png`))
  await page.keyUp('w')
  const pos = await page.evaluate('window.__v6.position()')
  metadata.shots.push({ name, file: `screenshots/${name}.png`, ...spec, moving: true, position: { x: round(pos.x), z: round(pos.z), yaw: round(pos.yaw) } })
  await sleep(160)
}

await movingCapture('embedded-hand-bob-moving-origin', 0, origin + 6.5, 0, 720, { chapter: 'origin', zLocal: 6.5 })
await movingCapture('embedded-hand-bob-moving-alive-road', 0, alive + 3.8, 0, 720, { chapter: 'alive', zLocal: 3.8 })

async function probe(kind, x, z, yaw, ms, crossedZ, shotName = null) {
  await teleport(x, z, yaw)
  await sleep(140)
  const before = await page.evaluate('window.__v6.position()')
  await page.holdKey('w', ms)
  await sleep(140)
  const after = await page.evaluate('window.__v6.position()')
  if (shotName) await page.screenshot(join(shotDir, `${shotName}.png`))
  metadata.collision.push({ kind, x0: x, z0: round(z), before: { x: round(before.x), z: round(before.z) }, after: { x: round(after.x), z: round(after.z) }, crossed: after.z < crossedZ, shot: shotName ? `screenshots/${shotName}.png` : null })
}

for (const x of [0, 0.5, -0.5]) {
  await probe('origin-central-path', x, origin + 9.5, 0, 5000, origin - 9.0, x === 0 ? 'embedded-collision-origin-center' : null)
}
for (const x of [0, 0.5, -0.5]) {
  await probe('iit-central-path', x, iit + 9.5, 0, 5000, iit - 9.0, x === 0 ? 'embedded-collision-iit-center' : null)
}
for (const x of [-4.7, -5.1, -4.3]) {
  await probe('iit-campus-gate-opening', x, iit + 8.15, 0, 1350, iit + 4.8, x === -4.7 ? 'embedded-collision-iit-campus-gate' : null)
}
for (const x of [0, 0.7, -0.7]) {
  await probe('alive-central-road', x, alive + 10.2, 0, 5000, alive - 9.0, x === 0 ? 'embedded-collision-alive-road' : null)
}

await page.setViewport({ width: 390, height: 844, mobile: true, deviceScaleFactor: 2, touch: true })
await teleport(0, origin + 8.8, 0)
await sleep(3600)
await capture('embedded-mobile-origin-390', { mobile: true, chapter: 'origin', zLocal: 8.8 })
metadata.dom.mobileOrigin390 = await domMetrics()
await teleport(0, iit + 8.8, 0)
await sleep(3600)
await capture('embedded-mobile-iit-390', { mobile: true, chapter: 'iit', zLocal: 8.8 })
await teleport(0, alive + 8.8, 0)
await sleep(3600)
await capture('embedded-mobile-alive-road-390', { mobile: true, chapter: 'alive', zLocal: 8.8 })
metadata.dom.mobileAlive390 = await domMetrics()

metadata.errors = await page.evaluate('window.__v6EmbeddedErrors || []').catch(() => [])
writeFileSync(join(outDir, 'embedded-regression-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)
console.log(`wrote ${join(outDir, 'embedded-regression-metadata.json')}`)
page.close()

async function domMetrics() {
  return page.evaluate(`(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const b = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return { x: b.x, y: b.y, width: b.width, height: b.height, right: b.right, bottom: b.bottom, display: cs.display, visible: cs.display !== 'none' && b.width > 0 && b.height > 0 }
    }
    return {
      viewport: { width: innerWidth, height: innerHeight, coarse: matchMedia('(pointer: coarse)').matches },
      topLine: rect('.v6-topline'), objective: rect('.v6-objective'), prompt: rect('.v6-prompt'),
      stick: rect('.v6-stick'), touchButtons: rect('.v6-touch-buttons'), hudActions: rect('.v6-hud-actions'),
    }
  })()`)
}
