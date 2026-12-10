#!/usr/bin/env node
/** Focused regression audit for f7fd0e4 playability/mobile/world-label fixes. */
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
  source: `window.__v6RegressionErrors=[];window.addEventListener('error',e=>window.__v6RegressionErrors.push(String(e.message||e.error||'error')));window.addEventListener('unhandledrejection',e=>window.__v6RegressionErrors.push('unhandledrejection: '+String(e.reason)));`,
})
const metadata = { baseline: 'v6-life-game@77e2b54 + lane FutureHorizon/weekend art fixes', capturedAt: new Date().toISOString(), shots: [], collision: [], dom: {}, perf: [], errors: [] }

await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const url = `http://localhost:5190/?visual-regression=${Date.now()}`
await page.navigate(url)
await page.evaluate('localStorage.clear(); true').catch(() => {})
await page.navigate(url)
for (let i = 0; i < 70; i++) {
  if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) break
  await sleep(180)
}
await page.evaluate(`(() => {
  window.__v6.state().setQuality('high')
  window.__v6.state().reset()
  for (const chapter of window.__v6.chapters()) window.__v6.state().chapters[chapter.id] = true
  return true
})()`)
await sleep(950)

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

const workshop = centerZ(7)
const signflow = centerZ(4)
const weekend = centerZ(2)
const alive = centerZ(3)
const desktopShots = [
  ['regression-alive-sensor-grounded', -5.4, alive + 3.4, yawTo(-5.4, alive + 3.4, -7.2, alive + 2.8), { chapter: 'alive', zLocal: 3.4, perf: true }],
  ['regression-workshop-students-inside', 0, workshop + 3.2, 0, { chapter: 'workshop', zLocal: 3.2, perf: true }],
  ['regression-workshop-front-threshold', 0, workshop + 2.48, 0, { chapter: 'workshop', zLocal: 2.48 }],
  ['regression-workshop-center-aisle', 0, workshop + 0.2, 0, { chapter: 'workshop', zLocal: 0.2, perf: true }],
  ['regression-workshop-student-a-close', -0.8, workshop + 0.15, yawTo(-0.8, workshop + 0.15, -3.25, workshop + 1.05), { chapter: 'workshop', zLocal: 0.15 }],
  ['regression-workshop-judge-aisle', 0, workshop - 2.55, 0, { chapter: 'workshop', zLocal: -2.55 }],
  ['regression-workshop-rear-door-approach', 0, workshop - 4.28, 0, { chapter: 'workshop', zLocal: -4.28, perf: true }],
  ['regression-workshop-through-door', 0, workshop - 5.2, 0, { chapter: 'workshop', zLocal: -5.2 }],
  ['regression-future-gate-approach', 0, workshop - 10.35, 0, { chapter: 'workshop/future', zLocal: -10.35, perf: true }],
  ['regression-future-gate-threshold', 0, workshop - 12.0, 0, { chapter: 'workshop/future', zLocal: -12.0 }],
  ['regression-future-beyond-gate', 0, workshop - 13.4, 0, { chapter: 'workshop/future', zLocal: -13.4 }],
  ['regression-signflow-front-threshold', 0, signflow + 1.89, 0, { chapter: 'signflow', zLocal: 1.89, perf: true }],
  ['regression-signflow-mechanic-close', 0.55, signflow - 1.25, yawTo(0.55, signflow - 1.25, 0.2, signflow - 3.4), { chapter: 'signflow', zLocal: -1.25 }],
  ['regression-signflow-around-table-left', -2.55, signflow - 2.1, yawTo(-2.55, signflow - 2.1, 0, signflow - 3.55), { chapter: 'signflow', zLocal: -2.1, perf: true }],
  ['regression-weekend-grass-check', -2.55, weekend - 2.05, yawTo(-2.55, weekend - 2.05, 0, weekend - 3.5), { chapter: 'weekend', zLocal: -2.05 }],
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

for (const x of [0, 0.25, -0.25, 0.4, -0.4]) {
  await probe('workshop-center-aisle-front-to-rear', x, workshop + 1.6, 0, 2250, workshop - 5.3, x === 0 ? 'regression-collision-workshop-center-after' : null)
}
for (const x of [0, 0.3, -0.3, 0.4, -0.4, 0.45, -0.45]) {
  await probe('future-gate-offset', x, workshop - 11.55, 0, 1050, workshop - 13.0, x === 0.3 ? 'regression-collision-future-offset-after' : null)
}

await page.setViewport({ width: 390, height: 844, mobile: true, deviceScaleFactor: 2, touch: true })
await teleport(0, 5.8, 0)
await sleep(2950)
await capture('regression-mobile-origin-hud-touch-390', { mobile: true })
metadata.dom.mobileOrigin390 = await domMetrics()
await teleport(0, workshop - 4.28, 0)
await sleep(2950)
await capture('regression-mobile-workshop-door-390', { mobile: true, chapter: 'workshop', zLocal: -4.28 })
metadata.dom.mobileWorkshop390 = await domMetrics()

metadata.errors = await page.evaluate('window.__v6RegressionErrors || []').catch(() => [])
writeFileSync(join(outDir, 'regression-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)
console.log(`wrote ${join(outDir, 'regression-metadata.json')}`)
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
