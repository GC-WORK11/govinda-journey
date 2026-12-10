#!/usr/bin/env node
/** Reusable real-browser UX sweep for the integrated v6 first-person game. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'
import { connectPage, sleep } from './cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const outDir = join(root, process.env.UX_OUT_DIR || 'docs/v6/ux-sweep')
const shotDir = join(outDir, 'screenshots')
mkdirSync(shotDir, { recursive: true })

const chapterZ = (index) => -index * 44
const globalZ = (index, localZ) => chapterZ(index) + localZ
const yawTo = (px, pz, tx, tz) => Math.atan2(-(tx - px), -(tz - pz))
const round = (value) => Number(value.toFixed(3))
const SAVE_KEY = 'govinda-journey-v6-save'

const chapterIndexes = { origin: 0, iit: 1, weekend: 2, alive: 3, signflow: 4, ent: 5, coagent: 6, workshop: 7 }
const z = (chapter, localZ) => globalZ(chapterIndexes[chapter], localZ)
const targetYaw = (chapter, camera, target) => yawTo(camera[0], z(chapter, camera[1]), target[0], z(chapter, target[1]))

const desktopShots = [
  { name: 'ux-origin-entrance-labels', chapter: 'origin', category: 'chapter-entrance/label-collision', camera: [0, 8.2], settle: 4200 },
  { name: 'ux-origin-younger-echo-framing', chapter: 'origin', category: 'character-framing', camera: [0.2, 7.6], target: [-1.45, 2.5], settle: 1200 },
  { name: 'ux-iit-entrance-labels', chapter: 'iit', category: 'chapter-entrance/label-collision', camera: [0, 8.2], settle: 3300 },
  { name: 'ux-iit-student-framing', chapter: 'iit', category: 'character-framing', camera: [1.5, 7.1], target: [4.7, 4.7], settle: 1200 },
  { name: 'ux-weekend-mechanic-closeup', chapter: 'weekend', category: 'mechanic-closeup/label-collision', mechanic: 'build-order', camera: [0, 0.35], settle: 3300 },
  { name: 'ux-weekend-rear-door-continuity', chapter: 'weekend', category: 'rear-door-continuity', camera: [0, -4.25], settle: 1600 },
  { name: 'ux-weekend-teammate-framing', chapter: 'weekend', category: 'character-framing', camera: [2.3, 6.8], target: [5.8, 4.4], settle: 1200 },
  { name: 'ux-alive-entrance-hud-labels', chapter: 'alive', category: 'chapter-entrance/label-collision', camera: [0, 7.8], settle: 3300 },
  { name: 'ux-alive-commuter-framing', chapter: 'alive', category: 'character-framing', camera: [0, 7.8], target: [-4.0, 3.8], settle: 1200 },
  { name: 'ux-alive-sensor-context', chapter: 'alive', category: 'interaction-context', camera: [0, 5.2], target: [-3.0, 2.8], settle: 1200 },
  { name: 'ux-signflow-mechanic-closeup', chapter: 'signflow', category: 'mechanic-closeup/label-collision', mechanic: 'sign-match', camera: [0, 0.35], settle: 3300 },
  { name: 'ux-signflow-rear-door-continuity', chapter: 'signflow', category: 'rear-door-continuity', camera: [0, -4.25], settle: 1600 },
  { name: 'ux-signflow-signer-framing', chapter: 'signflow', category: 'character-framing', camera: [1.5, 6.7], target: [4.2, 4.1], settle: 1200 },
  { name: 'ux-ent-mechanic-closeup', chapter: 'ent', category: 'mechanic-closeup/label-collision', mechanic: 'shard-balance', camera: [0, 0.45], settle: 3300 },
  { name: 'ux-ent-rear-door-continuity', chapter: 'ent', category: 'rear-door-continuity', camera: [0, -4.25], settle: 1600 },
  { name: 'ux-ent-researcher-framing', chapter: 'ent', category: 'character-framing', camera: [1.6, 7.0], target: [4.5, 4.9], settle: 1200 },
  { name: 'ux-coagent-mechanic-closeup', chapter: 'coagent', category: 'mechanic-closeup/label-collision', mechanic: 'evidence-post', camera: [0, 0.45], settle: 3300 },
  { name: 'ux-coagent-rear-door-continuity', chapter: 'coagent', category: 'rear-door-continuity', camera: [0, -4.25], settle: 1600 },
  { name: 'ux-coagent-client-framing', chapter: 'coagent', category: 'character-framing', camera: [1.8, 7.0], target: [4.9, 4.7], settle: 1200 },
  { name: 'ux-workshop-mechanic-closeup-students', chapter: 'workshop', category: 'mechanic-closeup/character-framing', mechanic: 'workshop-questions', camera: [0, 0.45], settle: 3300 },
  { name: 'ux-workshop-rear-door-continuity', chapter: 'workshop', category: 'rear-door-continuity', camera: [0, -2.65], settle: 1600 },
  { name: 'ux-final-horizon-future-echo', chapter: 'workshop', category: 'final-horizon/character-framing', camera: [0, -6.4], target: [2.2, -8.2], settle: 1800 },
  { name: 'ux-final-horizon-wide', chapter: 'workshop', category: 'final-horizon', camera: [0, -8.15], settle: 1600 },
]

const mobileShots = [
  { name: 'ux-mobile-origin-entrance-hud', chapter: 'origin', category: 'mobile-hud/chapter-entrance', camera: [0, 8.2], settle: 4200, hud: true },
  { name: 'ux-mobile-origin-character-framing', chapter: 'origin', category: 'mobile-character-framing', camera: [0.2, 7.6], target: [-1.45, 2.5], settle: 1200 },
  { name: 'ux-mobile-weekend-mechanic', chapter: 'weekend', category: 'mobile-mechanic-closeup/hud', mechanic: 'build-order', camera: [0, 0.35], settle: 3300, hud: true },
  { name: 'ux-mobile-weekend-rear-door', chapter: 'weekend', category: 'mobile-rear-door-continuity', camera: [0, -4.25], settle: 1600 },
  { name: 'ux-mobile-alive-entrance-commuter', chapter: 'alive', category: 'mobile-hud/character-framing', camera: [0, 7.8], target: [-4.0, 3.8], settle: 3300, hud: true },
  { name: 'ux-mobile-signflow-mechanic', chapter: 'signflow', category: 'mobile-mechanic-closeup', mechanic: 'sign-match', camera: [0, 0.35], settle: 3300, hud: true },
  { name: 'ux-mobile-ent-mechanic', chapter: 'ent', category: 'mobile-mechanic-closeup', mechanic: 'shard-balance', camera: [0, 0.45], settle: 3300, hud: true },
  { name: 'ux-mobile-coagent-mechanic', chapter: 'coagent', category: 'mobile-mechanic-closeup', mechanic: 'evidence-post', camera: [0, 0.45], settle: 3300, hud: true },
  { name: 'ux-mobile-workshop-students', chapter: 'workshop', category: 'mobile-mechanic-closeup/character-framing', mechanic: 'workshop-questions', camera: [0, 0.45], settle: 3300, hud: true },
  { name: 'ux-mobile-final-horizon', chapter: 'workshop', category: 'mobile-final-horizon/character-framing', camera: [0, -6.4], target: [2.2, -8.2], settle: 1800, hud: true },
  { name: 'ux-mobile-final-horizon-wide', chapter: 'workshop', category: 'mobile-final-horizon', camera: [0, -8.15], settle: 1600, hud: true },
]

const focusChapters = process.env.UX_FOCUS?.split(',').map((chapter) => chapter.trim()).filter(Boolean)
const focusedDesktopShots = focusChapters?.length ? desktopShots.filter((spec) => focusChapters.includes(spec.chapter)) : desktopShots
const focusedMobileShots = focusChapters?.length ? mobileShots.filter((spec) => focusChapters.includes(spec.chapter)) : mobileShots

const page = await connectPage()
await page.init()
await page.send('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__v6UxErrors=[];window.addEventListener('error',e=>window.__v6UxErrors.push(String(e.message||e.error||'error')));window.addEventListener('unhandledrejection',e=>window.__v6UxErrors.push('unhandledrejection: '+String(e.reason)));`,
})

const metadata = {
  baseline: process.env.UX_BASELINE || execSync('git rev-parse --short HEAD', { cwd: root, encoding: 'utf8' }).trim(),
  capturedAt: new Date().toISOString(),
  passes: [],
  shots: [],
  hudMeasurements: [],
  errors: [],
}

async function waitForV6() {
  for (let i = 0; i < 90; i++) {
    if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) return true
    await sleep(160)
  }
  throw new Error('v6 debug API did not appear')
}

async function freshMenu(passName) {
  const url = `http://localhost:5190/?ux-sweep-${passName}=${Date.now()}`
  await page.navigate(url)
  await waitForV6()
  await page.evaluate(`window.localStorage.removeItem('${SAVE_KEY}'); true`)
  await page.navigate(`${url}-fresh`)
  await waitForV6()
  await sleep(1300)
}

async function startPlaying() {
  await page.evaluate(`window.__v6.state().setQuality('high'); window.__v6.state().reset(); true`)
  await sleep(900)
}

async function measureHud(viewport, shotName) {
  const measurement = await page.evaluate(`(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom, visible: r.width > 0 && r.height > 0 }
    }
    const overlap = (a, b) => {
      if (!a || !b) return null
      const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x))
      const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y))
      return { x, y, area: x * y }
    }
    const rects = {
      topline: rect('.v6-topline'),
      objective: rect('.v6-objective'),
      prompt: rect('.v6-prompt'),
      stick: rect('.v6-stick'),
      touchButtons: rect('.v6-touch-buttons'),
      chapterCard: rect('.v6-chapter-card'),
    }
    return {
      rects,
      overlaps: {
        objectiveTopline: overlap(rects.objective, rects.topline),
        promptStick: overlap(rects.prompt, rects.stick),
        promptTouchButtons: overlap(rects.prompt, rects.touchButtons),
        objectiveChapterCard: overlap(rects.objective, rects.chapterCard),
      },
      coarsePointer: matchMedia('(pointer: coarse)').matches,
      viewport: { width: innerWidth, height: innerHeight },
    }
  })()`).catch((error) => ({ error: String(error) }))
  metadata.hudMeasurements.push({ passViewport: viewport, shotName, ...measurement })
}

async function capture(spec, viewport) {
  const chapterIndex = chapterIndexes[spec.chapter]
  const cameraZ = z(spec.chapter, spec.camera[1])
  const yaw = spec.target ? targetYaw(spec.chapter, spec.camera, spec.target) : 0
  await page.evaluate(`window.__v6.teleport(${spec.camera[0]}, ${cameraZ}, ${yaw}); true`)
  await sleep(spec.settle ?? 1600)
  const filename = `${viewport.name}-${spec.name}.png`
  await page.screenshot(join(shotDir, filename))
  const pos = await page.evaluate('window.__v6.position()')
  const perf = await page.evaluate('window.__v6?.perf ? window.__v6.perf() : null').catch(() => null)
  const record = {
    name: spec.name,
    file: `screenshots/${filename}`,
    viewport: viewport.name,
    category: spec.category,
    chapter: spec.chapter,
    chapterIndex,
    cameraLocal: { x: spec.camera[0], z: spec.camera[1] },
    cameraGlobal: { x: round(pos.x), z: round(pos.z), yaw: round(pos.yaw) },
    targetLocal: spec.target ? { x: spec.target[0], z: spec.target[1] } : null,
    perf,
  }
  metadata.shots.push(record)
  if (spec.hud) await measureHud(viewport.name, spec.name)

  if (spec.mechanic) {
    await page.evaluate(`window.__v6.state().openMechanic('${spec.mechanic}', '${spec.chapter}'); true`)
    await sleep(850)
    const openFilename = `${viewport.name}-${spec.name}-open.png`
    await page.screenshot(join(shotDir, openFilename))
    metadata.shots.push({ ...record, name: `${spec.name}-open`, file: `screenshots/${openFilename}`, category: `${spec.category}/mechanic-ui` })
    if (spec.hud) await measureHud(viewport.name, `${spec.name}-open`)
    await page.evaluate(`window.__v6.state().closeMechanic(); true`)
    await sleep(280)
  }
}

async function runPass(viewport, shots) {
  await page.setViewport(viewport.metrics)
  if (viewport.coarse) {
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: 'coarse' }] }).catch(() => {})
  } else {
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: 'fine' }] }).catch(() => {})
  }
  await freshMenu(viewport.name)
  const menuName = `${viewport.name}-ux-start-menu.png`
  await page.screenshot(join(shotDir, menuName))
  metadata.shots.push({ name: 'ux-start-menu', file: `screenshots/${menuName}`, viewport: viewport.name, category: 'start-menu', chapter: null, cameraLocal: null, cameraGlobal: null, targetLocal: null, perf: null })
  if (viewport.name === 'mobile') await measureHud(viewport.name, 'ux-start-menu')
  await startPlaying()
  for (const spec of shots) await capture(spec, viewport)
  metadata.passes.push({ viewport: viewport.name, width: viewport.metrics.width, height: viewport.metrics.height, shotCount: shots.length + 1 + shots.filter((spec) => spec.mechanic).length })
}

await runPass({ name: 'desktop', coarse: false, metrics: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false, touch: false } }, focusedDesktopShots)
await runPass({ name: 'mobile', coarse: true, metrics: { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, touch: true } }, focusedMobileShots)

await page.clearViewport()
metadata.errors = await page.evaluate('window.__v6UxErrors || []').catch(() => [])
writeFileSync(join(outDir, 'ux-sweep-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)
console.log(`wrote ${join(outDir, 'ux-sweep-metadata.json')}`)
page.close()
