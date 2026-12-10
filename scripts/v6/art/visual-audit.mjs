#!/usr/bin/env node
/**
 * First-person visual/world integration audit for parent branch v6-life-game.
 * Prereqs: `pnpm dev` on localhost:5190 and Chrome remote debugging on localhost:29229.
 * Output: docs/v6/visual-audit/audit-metadata.json plus screenshots/.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectPage, sleep } from './cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const outDir = join(root, 'docs/v6/visual-audit')
const shotDir = join(outDir, 'screenshots')
mkdirSync(shotDir, { recursive: true })

const CHAPTER_SPACING = 44
const chapterZ = (index) => -index * CHAPTER_SPACING
const yawTo = (px, pz, tx, tz) => Math.atan2(-(tx - px), -(tz - pz))
const round = (value, digits = 3) => Number(value.toFixed(digits))

const interiors = {
  weekend: { index: 2, label: 'weekend', rear: -5.96, front: 1.5, table: -3.5, sideX: 4.49, roomCenter: -2.3, mechanic: [0, -3.8] },
  signflow: { index: 4, label: 'signflow', rear: -5.9, front: 1.41, table: -3.55, sideX: 4.59, roomCenter: -2.3, mechanic: [0.2, -3.4] },
  ent: { index: 5, label: 'ent', rear: -6.43, front: 1.45, table: -3.5, sideX: 4.79, roomCenter: -2.55, mechanic: [0.1, -3.5] },
  coagent: { index: 6, label: 'coagent', rear: -6.59, front: 1.43, table: -3.6, sideX: 4.96, roomCenter: -2.65, mechanic: [0.1, -3.6] },
  workshop: { index: 7, label: 'workshop', rear: -4.76, front: 2.0, table: -3.6, sideX: 4.23, roomCenter: -1.43, mechanic: [0, -3.6] },
}

const outdoorShots = {
  origin: [
    { key: 'entrance', x: 0, z: 9.2, yaw: 0, perf: true },
    { key: 'courtyard', x: 0, z: 4.1, yaw: 0, perf: true },
    { key: 'notebook-close', x: -1.5, z: 5.5, target: [-1.8, 3.4] },
    { key: 'screen-close', x: 5.5, z: -2.3, target: [6.9, -4.2] },
    { key: 'bridge-forward', x: 0, z: -13.1, yaw: 0, perf: true },
  ],
  iit: [
    { key: 'entrance', x: 0, z: 10.2, yaw: 0, perf: true },
    { key: 'campus-center', x: 0, z: 2.2, yaw: 0, perf: true },
    { key: 'terminal-close', x: 0.1, z: -3.4, target: [0.2, -5.5] },
    { key: 'building-rear', x: 0, z: -5.4, yaw: 0 },
    { key: 'bridge-forward', x: 0, z: -13.2, yaw: 0, perf: true },
  ],
  alive: [
    { key: 'entrance', x: 0, z: 10.1, yaw: 0, perf: true },
    { key: 'street-mid', x: 0, z: 2.0, yaw: 0, perf: true },
    { key: 'sensor-close', x: -5.4, z: 3.4, target: [-7.2, 2.8] },
    { key: 'smog-rear', x: 0, z: -4.8, yaw: 0 },
    { key: 'bridge-forward', x: 0, z: -13.2, yaw: 0, perf: true },
  ],
}

const chapterIndexes = { origin: 0, iit: 1, alive: 3 }

function shotPath(name) {
  return join(shotDir, `${name}.png`)
}

async function main() {
  const page = await connectPage()
  await page.init()
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__v6AuditErrors=[];window.addEventListener('error',e=>window.__v6AuditErrors.push(String(e.message||e.error||'error')));window.addEventListener('unhandledrejection',e=>window.__v6AuditErrors.push('unhandledrejection: '+String(e.reason)));`,
  })

  const metadata = {
    baseline: 'v6-life-game@546a573',
    capturedAt: new Date().toISOString(),
    viewportDesktop: { width: 1440, height: 900 },
    viewportMobile: { width: 390, height: 844 },
    shots: [],
    dom: {},
    collisionProbes: [],
    perf: [],
    errors: [],
  }

  const url = `http://localhost:5190/?visual-audit=${Date.now()}`
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
  await page.navigate(url)
  await page.evaluate('localStorage.clear(); true').catch(() => {})
  await page.navigate(url)
  await waitFor(page, '!!window.__v6 && !!window.__v6.state', 15000)
  await sleep(900)
  await capture(page, metadata, 'start-menu-desktop-1440')

  await page.setViewport({ width: 390, height: 844, mobile: true, deviceScaleFactor: 2, touch: true })
  await sleep(700)
  await capture(page, metadata, 'start-menu-mobile-390')

  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
  await page.evaluate(`(() => {
    window.__v6.state().setQuality('high')
    window.__v6.state().reset()
    for (const chapter of window.__v6.chapters()) window.__v6.state().chapters[chapter.id] = true
    return true
  })()`)
  await sleep(1100)
  await capture(page, metadata, 'origin-start-after-menu', { perf: true })

  await page.setViewport({ width: 390, height: 844, mobile: true, deviceScaleFactor: 2, touch: true })
  await teleport(page, 0, 5.8, 0)
  await sleep(800)
  await capture(page, metadata, 'mobile-origin-hud-touch-390')
  metadata.dom.mobile390 = await domMetrics(page)
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
  await sleep(450)

  for (const [id, index] of Object.entries(chapterIndexes)) {
    const cz = chapterZ(index)
    for (const spec of outdoorShots[id]) {
      const yaw = spec.target ? yawTo(spec.x, cz + spec.z, spec.target[0], cz + spec.target[1]) : spec.yaw
      await teleport(page, spec.x, cz + spec.z, yaw)
      await sleep(spec.perf ? 250 : 430)
      const name = `${id}-${spec.key}`
      await capture(page, metadata, name, { perf: spec.perf, chapter: id, local: { x: spec.x, z: spec.z, yaw } })
    }
  }

  for (const room of Object.values(interiors)) {
    const cz = chapterZ(room.index)
    const orbitX = -2.55
    const orbitZ = room.table + 1.45
    const orbitYaw = yawTo(orbitX, orbitZ, 0, room.table)
    const mechanicX = room.mechanic[0] + 0.35
    const mechanicZ = room.mechanic[1] + 2.15
    const mechanicYaw = yawTo(mechanicX, mechanicZ, room.mechanic[0], room.mechanic[1])
    const shots = [
      { key: 'entrance-exterior', x: 0, z: 5.2, yaw: 0, perf: true },
      { key: 'front-threshold', x: 0, z: room.front + 0.48, yaw: 0 },
      { key: 'around-table-left', x: orbitX, z: orbitZ, yaw: orbitYaw, perf: true },
      { key: 'mechanic-close', x: mechanicX, z: mechanicZ, yaw: mechanicYaw },
      { key: 'rear-door-approach', x: 0, z: room.rear + 0.72, yaw: 0, perf: true },
      { key: 'rear-door-lookback', x: 0, z: room.rear - 1.25, yaw: Math.PI },
      { key: 'bridge-forward', x: 0, z: -12.9, yaw: 0, perf: true },
      { key: 'bridge-lookback', x: 0, z: -16.8, yaw: Math.PI },
    ]
    for (const spec of shots) {
      await teleport(page, spec.x, cz + spec.z, spec.yaw)
      await sleep(spec.perf ? 260 : 430)
      const name = `${room.label}-${spec.key}`
      await capture(page, metadata, name, { perf: spec.perf, chapter: room.label, local: { x: spec.x, z: spec.z, yaw: spec.yaw } })
    }
  }

  metadata.dom.desktop1440 = await domMetrics(page)
  await runCollisionProbes(page, metadata)

  metadata.errors = await page.evaluate('window.__v6AuditErrors || []').catch(() => [])
  writeFileSync(join(outDir, 'audit-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)
  console.log(`wrote ${join(outDir, 'audit-metadata.json')} with ${metadata.shots.length} screenshots`)
  page.close()
}

async function waitFor(page, expression, timeoutMs) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await page.evaluate(expression).catch(() => false)) return
    await sleep(180)
  }
  throw new Error(`timed out waiting for ${expression}`)
}

async function teleport(page, x, z, yaw) {
  await page.evaluate(`window.__v6.teleport(${x}, ${z}, ${yaw}); true`)
  await sleep(80)
}

async function capture(page, metadata, name, { perf = false, chapter = null, local = null } = {}) {
  let sample = null
  if (perf) {
    sample = await samplePerf(page)
    metadata.perf.push({ shot: name, chapter, ...sample })
  }
  await page.screenshot(shotPath(name))
  const state = await page.evaluate(`(() => ({
    position: window.__v6?.position?.(),
    prompt: window.__v6?.state?.().prompt || null,
    phase: window.__v6?.state?.().phase,
    currentChapter: window.__v6?.state?.().currentChapter,
    errors: window.__v6AuditErrors || [],
  }))()`).catch((error) => ({ error: String(error) }))
  metadata.shots.push({ name, file: `screenshots/${name}.png`, chapter, local, state, perf: sample })
}

async function samplePerf(page) {
  return page.evaluate(`(async () => {
    window.__v6EnginePerf?.reset?.()
    await new Promise((resolve) => setTimeout(resolve, 1650))
    const summary = window.__v6EnginePerf?.summary?.()
    const renderer = window.__v6EnginePerf?.renderer?.()
    return {
      fpsAvg: summary?.fpsAvg ? Number(summary.fpsAvg.toFixed(1)) : null,
      fpsP50: summary?.fpsP50 ? Number(summary.fpsP50.toFixed(1)) : null,
      frameMsP95: summary?.frameMsP95 ? Number(summary.frameMsP95.toFixed(2)) : null,
      drawCallsP50: summary?.drawCallsP50 ? Math.round(summary.drawCallsP50) : renderer?.calls ?? null,
      drawCallsP95: summary?.drawCallsP95 ? Math.round(summary.drawCallsP95) : null,
      trianglesP50: summary?.trianglesP50 ? Math.round(summary.trianglesP50) : renderer?.triangles ?? null,
      heapMB: summary?.heapMB ? Number(summary.heapMB.toFixed(1)) : null,
    }
  })()`, { awaitPromise: true, timeout: 5000 })
}

async function domMetrics(page) {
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
      touch: rect('.v6-touch'), stick: rect('.v6-stick'), touchButtons: rect('.v6-touch-buttons'),
      hudActions: rect('.v6-hud-actions'), crosshair: rect('.v6-crosshair'),
    }
  })()`)
}

async function runCollisionProbes(page, metadata) {
  for (const room of Object.values(interiors)) {
    const cz = chapterZ(room.index)
    const startZ = cz + room.rear + 0.68
    await teleport(page, 0, startZ, 0)
    await sleep(250)
    const before = await position(page)
    await page.screenshot(shotPath(`${room.label}-collision-door-before`))
    await page.holdKey('w', 900)
    await sleep(180)
    const after = await position(page)
    await page.screenshot(shotPath(`${room.label}-collision-door-after`))
    metadata.collisionProbes.push({
      kind: 'rear-door-real-input', chapter: room.label, before, after,
      beforeShot: `screenshots/${room.label}-collision-door-before.png`,
      afterShot: `screenshots/${room.label}-collision-door-after.png`,
      deltaZ: round(after.z - before.z), crossed: after.z < cz + room.rear - 0.28,
    })

    const sideStartX = room.sideX - 1.05
    const sideZ = cz + room.roomCenter
    await teleport(page, sideStartX, sideZ, 0)
    await sleep(180)
    const sideBefore = await position(page)
    await page.holdKey('d', 620)
    await sleep(120)
    const sideAfter = await position(page)
    metadata.collisionProbes.push({
      kind: 'right-side-wall-real-input', chapter: room.label, before: sideBefore, after: sideAfter,
      deltaX: round(sideAfter.x - sideBefore.x), expectedMaxX: round(room.sideX - 0.5),
      penetratedVisualWall: sideAfter.x > room.sideX - 0.42,
    })
  }

  for (const index of [0, 2, 4]) {
    const cz = chapterZ(index)
    await teleport(page, 0, cz - 13.75, 0)
    await sleep(220)
    const before = await position(page)
    await page.holdKey('w', 1250)
    await sleep(150)
    const after = await position(page)
    metadata.collisionProbes.push({
      kind: 'bridge-seam-real-input', chapterIndex: index, before, after,
      deltaZ: round(after.z - before.z), crossedOntoBridge: after.z < cz - 15.0,
    })
  }
}

async function position(page) {
  const pos = await page.evaluate('window.__v6.position()')
  return { x: round(pos.x), y: round(pos.y), z: round(pos.z), yaw: round(pos.yaw) }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
