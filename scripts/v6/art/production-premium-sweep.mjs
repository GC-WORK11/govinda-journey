import { connectPage, sleep } from './cdp.mjs'
import { writeFileSync, mkdirSync } from 'fs'

const base = process.env.PROD_URL || 'https://govinda-journey.vercel.app/'
const out = process.env.PREMIUM_OUT || 'docs/v6/production-premium-sweep-live'
const shotDir = `${out}/screenshots`
mkdirSync(shotDir, { recursive: true })

const idx = { origin: 0, iit: 1, weekend: 2, alive: 3, signflow: 4, ent: 5, coagent: 6, workshop: 7 }
const gz = (chapter, localZ) => -idx[chapter] * 44 + localZ
const yawTo = (chapter, camera, target) => Math.atan2(-(target[0] - camera[0]), -(gz(chapter, target[1]) - gz(chapter, camera[1])))
const specs = [
  { id: 'origin-entrance', chapter: 'origin', camera: [0, 8.2], settle: 2100 },
  { id: 'origin-echo', chapter: 'origin', camera: [0.2, 7.6], target: [-2.3, 5.1], settle: 1200 },
  { id: 'iit-entrance', chapter: 'iit', camera: [0, 8.2], settle: 1900 },
  { id: 'iit-terminal', chapter: 'iit', camera: [0, -1.2], target: [2.8, -5.5], settle: 1200 },
  { id: 'weekend-mechanic', chapter: 'weekend', camera: [0, 0.35], settle: 1700 },
  { id: 'weekend-rear-door', chapter: 'weekend', camera: [0, -4.25], settle: 1100 },
  { id: 'alive-entrance', chapter: 'alive', camera: [0, 7.8], settle: 1900 },
  { id: 'alive-sensor-crossing', chapter: 'alive', camera: [0, 5.2], target: [-3, 2.8], settle: 1200 },
  { id: 'signflow-mechanic', chapter: 'signflow', camera: [0, 0.35], settle: 1700 },
  { id: 'signflow-rear-door', chapter: 'signflow', camera: [0, -4.25], settle: 1100 },
  { id: 'ent-mechanic', chapter: 'ent', camera: [0, 0.45], settle: 1700 },
  { id: 'ent-rear-door', chapter: 'ent', camera: [0, -4.25], settle: 1100 },
  { id: 'coagent-mechanic', chapter: 'coagent', camera: [0, 0.45], settle: 1700 },
  { id: 'coagent-rear-door', chapter: 'coagent', camera: [0, -4.25], settle: 1100 },
  { id: 'workshop-students', chapter: 'workshop', camera: [0, 0.45], settle: 1700 },
  { id: 'workshop-rear-door', chapter: 'workshop', camera: [0, -2.65], settle: 1100 },
  { id: 'final-horizon-wide', chapter: 'workshop', camera: [0, -8.15], settle: 1300 },
]

const page = await connectPage()
await page.init()
await page.send('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__premiumErrors=[];window.addEventListener('error',e=>window.__premiumErrors.push(String(e.message||e.error||'error')));window.addEventListener('unhandledrejection',e=>window.__premiumErrors.push('unhandledrejection: '+String(e.reason)))`,
})
const meta = { deployment: base, asset: process.env.PROD_ASSET || null, capturedAt: new Date().toISOString(), shots: [], hud: [], errors: [] }

async function waitV6() {
  for (let i = 0; i < 160; i++) {
    if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) return true
    await sleep(180)
  }
  throw new Error('missing production debug api')
}

async function measureHud(shot) {
  const measurement = await page.evaluate(`(()=>{const r=s=>{const e=document.querySelector(s);if(!e)return null;const q=e.getBoundingClientRect();return{x:q.x,y:q.y,width:q.width,height:q.height,right:q.right,bottom:q.bottom}};const ov=(a,b)=>{if(!a||!b)return null;const x=Math.max(0,Math.min(a.right,b.right)-Math.max(a.x,b.x));const y=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y));return{x,y,area:x*y}};const top=r('.v6-topline'),obj=r('.v6-objective'),prompt=r('.v6-prompt'),stick=r('.v6-stick'),touch=r('.v6-touch-buttons');return{objectiveTopline:ov(obj,top),promptStick:ov(prompt,stick),promptTouchButtons:ov(prompt,touch),coarse:matchMedia('(pointer: coarse)').matches}})()`).catch((error) => ({ error: String(error) }))
  meta.hud.push({ shot, ...measurement })
}

for (const viewport of [
  { name: 'desktop', w: 1440, h: 900, mobile: false, pointer: 'fine' },
  { name: 'mobile', w: 390, h: 844, mobile: true, pointer: 'coarse' },
]) {
  await page.setViewport({ width: viewport.w, height: viewport.h, deviceScaleFactor: 1, mobile: viewport.mobile, touch: viewport.mobile })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: viewport.pointer }] }).catch(() => {})
  await page.navigate(`${base}?premium-${viewport.name}=${Date.now()}`)
  await waitV6()
  const scripts = await page.evaluate(`performance.getEntriesByType('resource').map(e=>e.name).filter(n=>n.includes('/assets/index-'))`)
  meta[`${viewport.name}Assets`] = scripts
  await sleep(900)
  await page.evaluate(`window.localStorage.removeItem('govinda-journey-v6-save');window.__v6.state().setQuality('high');window.__v6.state().reset();true`)
  await sleep(850)
  for (const spec of specs) {
    const z = gz(spec.chapter, spec.camera[1])
    const yaw = spec.target ? yawTo(spec.chapter, spec.camera, spec.target) : 0
    let pos = null
    for (let attempt = 0; attempt < 4; attempt++) {
      await page.evaluate(`window.__v6.teleport(${spec.camera[0]},${z},${yaw});true`)
      await sleep(attempt ? 650 : 260)
      pos = await page.evaluate('window.__v6.position()')
      if (Math.abs(pos.x - spec.camera[0]) < 0.03 && Math.abs(pos.z - z) < 0.03) break
    }
    await sleep(spec.settle)
    pos = await page.evaluate('window.__v6.position()')
    const perf = await page.evaluate('window.__v6?.perf ? window.__v6.perf() : null').catch(() => null)
    const file = `${viewport.name}-${spec.id}.png`
    await page.screenshot(`${shotDir}/${file}`)
    meta.shots.push({ file, viewport: viewport.name, chapter: spec.chapter, id: spec.id, intended: { x: spec.camera[0], z, yaw }, pos, perf, positionExact: Math.abs(pos.x - spec.camera[0]) < 0.03 && Math.abs(pos.z - z) < 0.03 })
    if (viewport.name === 'mobile') await measureHud(`${viewport.name}-${spec.id}`)
  }
}

meta.errors = await page.evaluate('window.__premiumErrors||[]').catch(() => [])
writeFileSync(`${out}/metadata.json`, `${JSON.stringify(meta, null, 2)}\n`)
console.log(JSON.stringify({ shots: meta.shots.length, assets: [meta.desktopAssets, meta.mobileAssets], inexact: meta.shots.filter((shot) => !shot.positionExact).map((shot) => [shot.file, shot.intended, shot.pos]), errors: meta.errors, hudPositive: meta.hud.flatMap((h) => Object.entries(h).filter(([key, value]) => value && value.area > 0).map(([key, value]) => [h.shot, key, value.area])) }, null, 2))
await page.clearViewport()
page.close()
