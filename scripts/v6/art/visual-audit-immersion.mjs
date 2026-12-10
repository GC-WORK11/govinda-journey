#!/usr/bin/env node
/** Reactive-world visual audit for the integrated v6 life game. */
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
  source: `window.__v6ImmersionErrors=[];window.addEventListener('error',e=>window.__v6ImmersionErrors.push(String(e.message||e.error||'error')));window.addEventListener('unhandledrejection',e=>window.__v6ImmersionErrors.push('unhandledrejection: '+String(e.reason)));`,
})
const metadata = { baseline: process.env.IMMERSION_BASELINE || 'v6-life-game@66bae62+lane-tree-fix', capturedAt: new Date().toISOString(), shots: [], errors: [], checks: {} }

async function waitForV6() {
  for (let i = 0; i < 80; i++) {
    if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) return true
    await sleep(160)
  }
  return false
}
async function teleport(x, z, yaw) {
  await page.evaluate(`window.__v6.teleport(${x}, ${z}, ${yaw}); true`)
  await sleep(120)
}
async function capture(name, spec = {}) {
  await page.screenshot(join(shotDir, `${name}.png`))
  const pos = await page.evaluate('window.__v6?.position ? window.__v6.position() : {x:0,z:0,yaw:0}').catch(() => ({ x: 0, z: 0, yaw: 0 }))
  const perf = await page.evaluate('window.__v6?.perf ? window.__v6.perf() : null').catch(() => null)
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

await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const url = `http://localhost:5190/?immersion-audit=${Date.now()}`
await page.navigate(url)
await waitForV6()
await prepareGame()

const [origin, , weekend, alive, signflow, ent, coagent, workshop] = [0, 1, 2, 3, 4, 5, 6, 7].map(centerZ)

// Reactive origin lamps and lower base-ring markers.
await teleport(-2.9, origin + 6.15, yawTo(-2.9, origin + 6.15, -6.45, origin + 4.2))
await sleep(3600)
await capture('immersion-origin-lamps-unlit', { area: 'origin', state: 'unlit' })
await page.evaluate(`window.__v6.state().setFlag('origin-lamp-0'); true`)
await sleep(800)
await capture('immersion-origin-lamp-zero-lit', { area: 'origin', state: 'one-lit' })
await teleport(-4.15, origin + 5.15, yawTo(-4.15, origin + 5.15, -6.45, origin + 4.2))
await sleep(500)
await capture('immersion-origin-lamp-base-marker-lit', { area: 'origin', state: 'one-lit', detail: 'base-ring' })
await teleport(-2.9, origin + 6.15, yawTo(-2.9, origin + 6.15, -6.45, origin + 4.2))
await page.evaluate(`window.__v6.state().setFlag('origin-lamp-1'); window.__v6.state().setFlag('origin-lamp-2'); true`)
await sleep(900)
await capture('immersion-origin-lamps-all-lit', { area: 'origin', state: 'all-lit' })

// ALive dynamic haze/route/sensor detail.
await teleport(0, alive + 7.8, 0)
await sleep(3600)
await capture('immersion-alive-haze-before', { area: 'alive', state: 'no-sensors' })
await teleport(0, alive - 3.35, yawTo(0, alive - 3.35, 2.0, alive - 6.8))
await sleep(500)
await capture('immersion-alive-sensor-one-inactive-detail', { area: 'alive', state: 'inactive-sensor' })
await teleport(0, alive + 7.8, 0)
await page.evaluate(`window.__v6.state().setFlag('alive-sensor-0'); true`)
await sleep(700)
await capture('immersion-alive-haze-one-sensor', { area: 'alive', state: 'one-sensor' })
await page.evaluate(`window.__v6.state().setFlag('alive-sensor-1'); window.__v6.state().setFlag('alive-sensor-2'); true`)
await sleep(900)
await capture('immersion-alive-haze-all-sensors', { area: 'alive', state: 'all-sensors' })
await teleport(0, alive - 3.35, yawTo(0, alive - 3.35, 2.0, alive - 6.8))
await sleep(500)
await capture('immersion-alive-sensor-one-active-detail', { area: 'alive', state: 'active-sensor' })

// Ent/ALive lane-fix regression after parent integration.
await teleport(0, ent - 4.25, 0)
await sleep(3600)
await capture('immersion-ent-rear-portal-fix-check', { area: 'ent', check: 'lane-fix-regression' })

// Completion wisps/halos across mechanic chapters. Complete the first four together,
// then wait out the temporary completion toast/chapter-card so captures isolate the
// persistent world feedback instead of transient HUD overlays.
await page.evaluate(`window.__v6.state().completeMechanic('weekend'); window.__v6.state().completeMechanic('signflow'); window.__v6.state().completeMechanic('ent'); window.__v6.state().completeMechanic('coagent'); true`)
await sleep(4300)
await teleport(0, weekend + 0.15, 0)
await sleep(3300)
await capture('immersion-clean-weekend-wisps', { area: 'weekend', state: 'complete' })
await teleport(0, signflow + 0.2, 0)
await sleep(3300)
await capture('immersion-clean-signflow-wisps', { area: 'signflow', state: 'complete' })
await teleport(0, ent - 1.0, 0)
await sleep(3300)
await capture('immersion-clean-ent-wisps', { area: 'ent', state: 'complete' })
await teleport(0, coagent - 1.0, 0)
await sleep(3300)
await capture('immersion-clean-coagent-wisps', { area: 'coagent', state: 'complete' })

// Workshop completion intentionally opens the finale first; capture that, dismiss it,
// then inspect the persistent wisps around the exit/horizon threshold.
await page.evaluate(`window.__v6.state().completeMechanic('workshop'); true`)
await sleep(700)
await capture('immersion-workshop-finale-modal', { area: 'finale', state: 'workshop-complete' })
await page.evaluate(`document.querySelector('.v6-finale .v6-primary')?.click(); true`)
await sleep(4300)
await teleport(0, workshop - 8.15, 0)
await sleep(3300)
await capture('immersion-clean-workshop-wisps', { area: 'workshop/future', state: 'complete' })

metadata.checks.noMergeScene = await page.evaluate(`(() => {
  const scene = window.__v6Scene
  if (!scene) return null
  let noMergeNodes = 0
  let mergedNoMergeNodes = 0
  scene.traverse((object) => {
    if (object.userData?.noMerge) {
      noMergeNodes++
      if (object.userData?.autoMerged) mergedNoMergeNodes++
    }
  })
  return { noMergeNodes, mergedNoMergeNodes, sceneStats: window.__v6SceneStats || null }
})()`).catch((error) => ({ error: String(error) }))
metadata.errors = await page.evaluate('window.__v6ImmersionErrors || []').catch(() => [])
writeFileSync(join(outDir, 'immersion-audit-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)
console.log(`wrote ${join(outDir, 'immersion-audit-metadata.json')}`)
page.close()
