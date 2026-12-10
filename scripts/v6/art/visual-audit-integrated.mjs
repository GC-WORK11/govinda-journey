#!/usr/bin/env node
/** Focused integrated-game visual audit for v6-life-game@76ea57d. */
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
  source: `window.__v6IntegratedErrors=[];window.addEventListener('error',e=>window.__v6IntegratedErrors.push(String(e.message||e.error||'error')));window.addEventListener('unhandledrejection',e=>window.__v6IntegratedErrors.push('unhandledrejection: '+String(e.reason)));`,
})
const metadata = { baseline: 'v6-life-game@76ea57d', capturedAt: new Date().toISOString(), shots: [], dom: {}, perf: [], errors: [], checks: {} }

async function waitForV6() {
  for (let i = 0; i < 80; i++) {
    if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) return true
    await sleep(160)
  }
  return false
}
async function teleport(x, z, yaw) {
  await page.evaluate(`window.__v6.teleport(${x}, ${z}, ${yaw}); true`)
  await sleep(110)
}
async function samplePerf() {
  return page.evaluate(`(async () => {
    window.__v6EnginePerf?.reset?.()
    await new Promise((resolve) => setTimeout(resolve, 1350))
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
  const pos = await page.evaluate('window.__v6?.position ? window.__v6.position() : {x:0,z:0,yaw:0}').catch(() => ({ x: 0, z: 0, yaw: 0 }))
  metadata.shots.push({ name, file: `screenshots/${name}.png`, ...spec, position: { x: round(pos.x), z: round(pos.z), yaw: round(pos.yaw) }, perf })
}
async function prepareGame() {
  await page.evaluate(`(() => {
    window.__v6.state().setQuality('high')
    window.__v6.state().reset()
    return true
  })()`)
  await sleep(900)
}
async function domMetrics() {
  return page.evaluate(`(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const b = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return { x: b.x, y: b.y, width: b.width, height: b.height, right: b.right, bottom: b.bottom, display: cs.display, visible: cs.display !== 'none' && b.width > 0 && b.height > 0 }
    }
    const overlap = (a, b) => a && b ? Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y)) : 0
    const r = {
      viewport: { width: innerWidth, height: innerHeight, coarse: matchMedia('(pointer: coarse)').matches },
      topLine: rect('.v6-topline'), objective: rect('.v6-objective'), prompt: rect('.v6-prompt'),
      stick: rect('.v6-stick'), touchButtons: rect('.v6-touch-buttons'), hudActions: rect('.v6-hud-actions'),
      start: rect('.v6-start-inner'), chapterCard: rect('.v6-chapter-card'), dialogue: rect('.v6-dialogue'),
    }
    r.overlaps = {
      topObjective: overlap(r.topLine, r.objective), promptStick: overlap(r.prompt, r.stick), promptButtons: overlap(r.prompt, r.touchButtons),
      objectiveChapterCard: overlap(r.objective, r.chapterCard), stickButtons: overlap(r.stick, r.touchButtons),
    }
    return r
  })()`)
}

// Desktop cold boot and start menu.
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const url = `http://localhost:5190/?integrated-audit=${Date.now()}`
await page.navigate(url)
await page.evaluate('localStorage.clear(); true').catch(() => {})
await page.send('Page.navigate', { url })
await sleep(180)
await page.screenshot(join(shotDir, 'integrated-boot-early-1440.png'))
metadata.shots.push({ name: 'integrated-boot-early-1440', file: 'screenshots/integrated-boot-early-1440.png', timingMs: 180 })
await sleep(900)
await capture('integrated-start-menu-1440', { boot: true })
metadata.dom.desktopStart1440 = await domMetrics()
await waitForV6()
await page.evaluate('localStorage.clear(); true').catch(() => {})
await prepareGame()

const origin = centerZ(0)
const iit = centerZ(1)
const weekend = centerZ(2)
const alive = centerZ(3)
const workshop = centerZ(7)

const shots = [
  ['integrated-origin-entrance-1440', 0, origin + 9.2, 0, { chapter: 'origin', zLocal: 9.2, perf: true }],
  ['integrated-origin-study-1440', -5.4, origin + 1.35, yawTo(-5.4, origin + 1.35, -7.15, origin - 0.85), { chapter: 'origin', zLocal: 1.35 }],
  ['integrated-iit-entrance-1440', 0, iit + 9.2, 0, { chapter: 'iit', zLocal: 9.2, perf: true }],
  ['integrated-iit-campus-gate-1440', -4.7, iit + 8.0, yawTo(-4.7, iit + 8.0, -4.7, iit + 5.66), { chapter: 'iit', zLocal: 8.0 }],
  ['integrated-weekend-threshold-1440', 0, weekend + 2.3, 0, { chapter: 'weekend', zLocal: 2.3, perf: true }],
  ['integrated-weekend-desk-composition-1440', 1.7, weekend + 0.25, yawTo(1.7, weekend + 0.25, 0, weekend - 3.8), { chapter: 'weekend', zLocal: 0.25 }],
  ['integrated-alive-route-before-1440', 0, alive + 7.8, 0, { chapter: 'alive', zLocal: 7.8, perf: true }],
  ['integrated-alive-sensor-zero-before-1440', -5.2, alive + 5.2, yawTo(-5.2, alive + 5.2, -7.2, alive + 2.8), { chapter: 'alive', zLocal: 5.2 }],
]
let lastChapter = null
for (const [name, x, z, yaw, spec] of shots) {
  await teleport(x, z, yaw)
  if (spec.chapter !== lastChapter) await sleep(3600)
  lastChapter = spec.chapter
  await sleep(spec.perf ? 240 : 420)
  await capture(name, spec)
}

// State-driven route feedback at the same camera position.
await teleport(0, alive + 7.8, 0)
await sleep(500)
await page.evaluate(`window.__v6.state().setFlag('alive-sensor-0'); true`)
await sleep(700)
await capture('integrated-alive-route-one-sensor-1440', { chapter: 'alive', zLocal: 7.8, routeState: 'one-sensor' })
await teleport(-5.2, alive + 5.2, yawTo(-5.2, alive + 5.2, -7.2, alive + 2.8))
await sleep(420)
await capture('integrated-alive-sensor-zero-after-1440', { chapter: 'alive', zLocal: 5.2, routeState: 'one-sensor' })
await teleport(0, alive + 7.8, 0)
await page.evaluate(`window.__v6.state().setFlag('alive-sensor-1'); window.__v6.state().setFlag('alive-sensor-2'); true`)
await sleep(900)
await capture('integrated-alive-route-all-sensors-1440', { chapter: 'alive', zLocal: 7.8, routeState: 'all-sensors', perf: true })

const workshopShots = [
  ['integrated-workshop-students-inside-1440', 0, workshop + 3.2, 0, { chapter: 'workshop', zLocal: 3.2, perf: true }],
  ['integrated-workshop-center-aisle-1440', 0, workshop + 0.2, 0, { chapter: 'workshop', zLocal: 0.2 }],
  ['integrated-workshop-student-close-1440', -0.8, workshop + 0.15, yawTo(-0.8, workshop + 0.15, -2.95, workshop - 2.2), { chapter: 'workshop', zLocal: 0.15 }],
  ['integrated-workshop-rear-door-1440', 0, workshop - 4.28, 0, { chapter: 'workshop', zLocal: -4.28, perf: true }],
  ['integrated-future-gate-approach-1440', 0, workshop - 10.35, 0, { chapter: 'workshop/future', zLocal: -10.35, perf: true }],
  ['integrated-future-gate-threshold-1440', 0, workshop - 12.0, 0, { chapter: 'workshop/future', zLocal: -12.0 }],
  ['integrated-future-beyond-gate-1440', 0, workshop - 13.4, 0, { chapter: 'workshop/future', zLocal: -13.4 }],
]
lastChapter = null
for (const [name, x, z, yaw, spec] of workshopShots) {
  await teleport(x, z, yaw)
  if (spec.chapter !== lastChapter) await sleep(3600)
  lastChapter = spec.chapter
  await sleep(spec.perf ? 240 : 420)
  await capture(name, spec)
}

// Mobile boot/start and in-game HUD/touch spacing at exact 390x844.
await page.setViewport({ width: 390, height: 844, mobile: true, deviceScaleFactor: 2, touch: true })
await page.navigate(`${url}&mobile=1`)
await page.evaluate('localStorage.clear(); true').catch(() => {})
await page.navigate(`${url}&mobile=1b`)
await waitForV6()
await sleep(800)
await capture('integrated-mobile-start-menu-390', { mobile: true, boot: true })
metadata.dom.mobileStart390 = await domMetrics()
await prepareGame()
await teleport(0, origin + 8.8, 0)
await sleep(3600)
await capture('integrated-mobile-origin-hud-390', { mobile: true, chapter: 'origin', zLocal: 8.8 })
metadata.dom.mobileOrigin390 = await domMetrics()
await teleport(0, alive + 7.8, 0)
await sleep(3600)
await capture('integrated-mobile-alive-hud-390', { mobile: true, chapter: 'alive', zLocal: 7.8 })
metadata.dom.mobileAlive390 = await domMetrics()
await teleport(0, workshop - 4.28, 0)
await sleep(3600)
await capture('integrated-mobile-workshop-hud-390', { mobile: true, chapter: 'workshop', zLocal: -4.28 })
metadata.dom.mobileWorkshop390 = await domMetrics()

metadata.errors = await page.evaluate('window.__v6IntegratedErrors || []').catch(() => [])
writeFileSync(join(outDir, 'integrated-audit-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)
console.log(`wrote ${join(outDir, 'integrated-audit-metadata.json')}`)
page.close()
