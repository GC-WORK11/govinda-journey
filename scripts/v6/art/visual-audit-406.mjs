#!/usr/bin/env node
/** Focused visual verification and polish sweep for v6-life-game@406c96e. */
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
  source: `window.__v6Audit406Errors=[];window.addEventListener('error',e=>window.__v6Audit406Errors.push(String(e.message||e.error||'error')));window.addEventListener('unhandledrejection',e=>window.__v6Audit406Errors.push('unhandledrejection: '+String(e.reason)));`,
})
const metadata = { baseline: 'v6-life-game@406c96e', capturedAt: new Date().toISOString(), shots: [], perf: [], errors: [] }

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
    await new Promise((resolve) => setTimeout(resolve, 1200))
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
  await sleep(850)
}

await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const url = `http://localhost:5190/?audit406=${Date.now()}`
await page.navigate(url)
await waitForV6()
await prepareGame()

const [origin, iit, weekend, alive, signflow, ent, coagent, workshop] = [0, 1, 2, 3, 4, 5, 6, 7].map(centerZ)
const shots = [
  ['v406-origin-notebook-desk', -5.35, origin + 1.45, yawTo(-5.35, origin + 1.45, -7.15, origin - 0.85), { area: 'origin', check: 'notebook-on-desk' }],
  ['v406-origin-lamp-alignment', -2.9, origin + 6.15, yawTo(-2.9, origin + 6.15, -6.45, origin + 4.2), { area: 'origin', check: 'lamp-alignment', perf: true }],
  ['v406-continuity-origin-iit', 0, -17.8, 0, { area: 'bridge origin/iit', check: 'zone-continuity' }],
  ['v406-iit-terminal-grounding', 0.55, iit - 1.6, yawTo(0.55, iit - 1.6, 2.8, iit - 5.5), { area: 'iit', check: 'terminal-grounding', perf: true }],
  ['v406-weekend-threshold', 0, weekend + 2.25, 0, { area: 'weekend', check: 'interior-composition', perf: true }],
  ['v406-weekend-rear-door', 0, weekend - 4.25, 0, { area: 'weekend', check: 'rear-portal' }],
  ['v406-alive-road-sensors-wide', 0, alive + 7.8, 0, { area: 'alive', check: 'sensor-edge-placement', perf: true }],
  ['v406-alive-sensor-zero-edge', -1.15, alive + 5.25, yawTo(-1.15, alive + 5.25, -3.0, alive + 2.8), { area: 'alive', check: 'sensor-zero-edge' }],
  ['v406-alive-sensor-one-edge', 0.0, alive - 3.35, yawTo(0, alive - 3.35, 2.0, alive - 6.8), { area: 'alive', check: 'sensor-one-edge' }],
  ['v406-continuity-alive-signflow', 0, alive - 18.3, 0, { area: 'bridge alive/signflow', check: 'zone-continuity' }],
  ['v406-signflow-threshold', 0, signflow + 2.25, 0, { area: 'signflow', check: 'interior-composition', perf: true }],
  ['v406-signflow-rear-door', 0, signflow - 4.25, 0, { area: 'signflow', check: 'rear-portal' }],
  ['v406-ent-threshold', 0, ent + 2.25, 0, { area: 'ent', check: 'interior-composition', perf: true }],
  ['v406-ent-rear-door', 0, ent - 4.25, 0, { area: 'ent', check: 'rear-portal' }],
  ['v406-coagent-threshold', 0, coagent + 2.25, 0, { area: 'coagent', check: 'interior-composition', perf: true }],
  ['v406-coagent-rear-door', 0, coagent - 4.25, 0, { area: 'coagent', check: 'rear-portal' }],
  ['v406-workshop-students-composition', 0, workshop + 2.65, 0, { area: 'workshop', check: 'student-composition', perf: true }],
  ['v406-workshop-rear-door', 0, workshop - 4.25, 0, { area: 'workshop', check: 'rear-portal' }],
  ['v406-future-gate-horizon', 0, workshop - 10.35, 0, { area: 'future', check: 'gate-horizon', perf: true }],
]
let lastArea = null
for (const [name, x, z, yaw, spec] of shots) {
  await teleport(x, z, yaw)
  if (spec.area !== lastArea) await sleep(3300)
  lastArea = spec.area
  await sleep(spec.perf ? 220 : 430)
  await capture(name, spec)
}

// Mobile reframing check after parent fixes.
await page.setViewport({ width: 390, height: 844, mobile: true, deviceScaleFactor: 2, touch: true })
await page.navigate(`${url}&mobile=1`)
await waitForV6()
await prepareGame()
await teleport(0, origin + 8.8, 0)
await sleep(3400)
await capture('v406-mobile-origin-framing-390', { mobile: true, area: 'origin', check: 'mobile-framing' })
await teleport(0, alive + 7.8, 0)
await sleep(3400)
await capture('v406-mobile-alive-road-390', { mobile: true, area: 'alive', check: 'mobile-framing' })

metadata.errors = await page.evaluate('window.__v6Audit406Errors || []').catch(() => [])
writeFileSync(join(outDir, 'audit-406-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)
console.log(`wrote ${join(outDir, 'audit-406-metadata.json')}`)
page.close()
