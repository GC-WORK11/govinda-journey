#!/usr/bin/env node
/** Targeted latest-HEAD audit for the workshop → FutureHorizon finale seam. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectPage, sleep } from './cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const outDir = join(root, 'docs/v6/visual-audit')
const shotDir = join(outDir, 'screenshots')
mkdirSync(shotDir, { recursive: true })
const centerZ = -7 * 44
const yawTo = (px, pz, tx, tz) => Math.atan2(-(tx - px), -(tz - pz))
const local = (z) => centerZ + z
const round = (v) => Number(v.toFixed(3))

const page = await connectPage()
await page.init()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const url = `http://localhost:5190/?visual-audit-latest=${Date.now()}`
await page.navigate(url)
await page.evaluate('localStorage.clear(); true').catch(() => {})
await page.navigate(url)
for (let i = 0; i < 60; i++) {
  if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) break
  await sleep(180)
}
await page.evaluate(`(() => {
  window.__v6.state().setQuality('high')
  window.__v6.state().reset()
  for (const chapter of window.__v6.chapters()) window.__v6.state().chapters[chapter.id] = true
  return true
})()`)
await sleep(900)

const metadata = { baseline: 'v6-life-game@6133db3', capturedAt: new Date().toISOString(), shots: [], perf: [], renderer: null }
metadata.renderer = await page.evaluate(`(() => {
  const c = document.querySelector('canvas')
  const gl = c?.getContext('webgl2') || c?.getContext('webgl')
  if (!gl) return null
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  return {
    renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
  }
})()`)

const echoYaw = yawTo(1.15, -6.3, 2.2, -8.2)
const shots = [
  ['latest-workshop-front-threshold', 0, 2.48, 0, true],
  ['latest-workshop-mechanic-close', 0.35, -1.45, yawTo(0.35, -1.45, 0, -3.6), false],
  ['latest-workshop-rear-door-approach', 0, -4.28, 0, true],
  ['latest-workshop-through-door', 0, -5.2, 0, true],
  ['latest-workshop-door-lookback', 0, -5.5, Math.PI, false],
  ['latest-future-echo-close', 1.15, -6.3, echoYaw, false],
  ['latest-future-open-field', 0, -8.2, 0, true],
  ['latest-future-gate-approach', 0, -10.35, 0, true],
  ['latest-future-gate-threshold', 0, -12.0, 0, false],
  ['latest-future-beyond-gate', 0, -13.4, 0, true],
  ['latest-future-bridge-lookback', 0, -15.9, Math.PI, false],
]

for (const [name, x, zLocal, yaw, perf] of shots) {
  await page.evaluate(`window.__v6.teleport(${x}, ${local(zLocal)}, ${yaw}); true`)
  await sleep(perf ? 260 : 430)
  let sample = null
  if (perf) {
    sample = await page.evaluate(`(async () => {
      window.__v6EnginePerf?.reset?.()
      await new Promise((resolve) => setTimeout(resolve, 1650))
      const s = window.__v6EnginePerf?.summary?.()
      return {
        fpsAvg: s?.fpsAvg ? Number(s.fpsAvg.toFixed(1)) : null,
        fpsP50: s?.fpsP50 ? Number(s.fpsP50.toFixed(1)) : null,
        frameMsP95: s?.frameMsP95 ? Number(s.frameMsP95.toFixed(2)) : null,
        drawCallsP50: s?.drawCallsP50 ? Math.round(s.drawCallsP50) : null,
        trianglesP50: s?.trianglesP50 ? Math.round(s.trianglesP50) : null,
      }
    })()`, { awaitPromise: true, timeout: 6000 })
    metadata.perf.push({ shot: name, ...sample })
  }
  await page.screenshot(join(shotDir, `${name}.png`))
  const state = await page.evaluate('window.__v6.position()')
  metadata.shots.push({ name, file: `screenshots/${name}.png`, x, zLocal, yaw, position: { x: round(state.x), z: round(state.z), yaw: round(state.yaw) }, perf: sample })
}

await page.setViewport({ width: 390, height: 844, mobile: true, deviceScaleFactor: 2, touch: true })
await page.evaluate(`window.__v6.teleport(0, ${local(-4.28)}, 0); true`)
await sleep(650)
await page.screenshot(join(shotDir, 'latest-mobile-workshop-door-390.png'))
metadata.shots.push({ name: 'latest-mobile-workshop-door-390', file: 'screenshots/latest-mobile-workshop-door-390.png', x: 0, zLocal: -4.28, yaw: 0 })

writeFileSync(join(outDir, 'delta-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)
console.log(`wrote ${join(outDir, 'delta-metadata.json')}`)
page.close()
