#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs'
import { connectPage, sleep } from './cdp.mjs'

const baseInput = process.env.PROD_URL || 'https://govinda-journey.vercel.app/'
const base = `${baseInput}${baseInput.includes('?') ? '&' : '?'}typography-followup=${Date.now()}`
const out = process.env.TYPE_FOLLOW_OUT || 'docs/v6/production-typography-dbu'
mkdirSync(`${out}/screenshots`, { recursive: true })
mkdirSync(`${out}/textures`, { recursive: true })

const viewports = [
  { name: 'desktop', width: 1440, height: 900, mobile: false, touch: false },
  { name: 'mobile', width: 390, height: 844, mobile: true, touch: true },
]

async function clickText(p, selector, text) {
  return p.evaluate(`(()=>{const norm=s=>s.replace(/\\s+/g,' ').trim();const el=[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>norm(e.textContent).includes(${JSON.stringify(text)})); if(el){el.click();return true}; return false})()`)
}
async function clearOverlays(p) {
  await p.evaluate(`(()=>{const s=window.__v6.state(); s.closeDialogue(); s.closeMechanic(); s.toggleJournal(false); s.resume(); return true})()`).catch(() => {})
  await sleep(120)
}
async function solveSignMatch(p) {
  for (const [sign, action] of [['Open palm','Type a word'],['Pinch','Click a small target'],['Closed fist','Hold the pointer still']]) {
    await clickText(p, 'button', sign)
    await sleep(180)
    await clickText(p, 'button', action)
    await sleep(180)
  }
}
async function shot(p, viewport, name, results) {
  const path = `${out}/screenshots/${viewport}-${name}.png`
  await p.screenshot(path)
  const metrics = await p.evaluate(`(()=>{
    const rows=[]
    for(const el of document.querySelectorAll('.v6-hud *, .v6-mechanic-card *, .v6-journal *')){
      const style=getComputedStyle(el), r=el.getBoundingClientRect()
      const own=[...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ')
      const text=(own||((el.tagName==='BUTTON'||el.tagName==='A')?el.textContent:''))?.replace(/\\s+/g,' ').trim()||''
      if(!text||!r.width||!r.height||style.display==='none') continue
      rows.push({text:text.slice(0,180),fontSize:+style.fontSize.replace('px',''),overflowX:el.scrollWidth>el.clientWidth+2,overflowY:el.scrollHeight>el.clientHeight+3,outside:r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1})
    }
    return {count:rows.length,minFont:rows.reduce((m,r)=>r.fontSize&&r.fontSize<m?r.fontSize:m,99),horizontalOverflow:rows.filter(r=>r.overflowX),verticalOverflow:rows.filter(r=>r.overflowY),outside:rows.filter(r=>r.outside),texts:rows.map(r=>r.text)}
  })()`).catch((error) => ({ error: String(error) }))
  results.push({ viewport, name, screenshot: path, metrics })
}
async function teleport(p, x, z, yaw, settle = 1300) {
  await p.evaluate(`window.__v6.teleport(${x},${z},${yaw})`)
  await sleep(settle)
}
async function extractTextures(p, prefix, textureInfo) {
  const textures = await p.evaluate(`(()=>{const seen=new Set();const out=[];window.__v6Scene?.traverse?.((obj)=>{const mats=Array.isArray(obj.material)?obj.material:[obj.material];for(const mat of mats){const img=mat?.map?.image;if(img?.toDataURL&&!seen.has(img)){seen.add(img);out.push({width:img.width,height:img.height,data:img.toDataURL('image/png')})}}});return out})()`).catch(() => [])
  for (let i = 0; i < textures.length; i++) {
    const texture = textures[i]
    const file = `${out}/textures/${prefix}-${String(i).padStart(2, '0')}-${texture.width}x${texture.height}.png`
    writeFileSync(file, Buffer.from(texture.data.split(',')[1], 'base64'))
    textureInfo.push({ file, width: texture.width, height: texture.height, prefix })
  }
}

const page = await connectPage({ preferLocalhost: false })
await page.init()
const results = []
const textureInfo = []
for (const viewport of viewports) {
  await page.setViewport(viewport)
  const viewportUrl = `${base}&viewport=${viewport.name}`
  await page.navigate(viewportUrl)
  await sleep(900)
  await page.evaluate(`localStorage.removeItem('govinda-journey-v6-save')`).catch(() => {})
  await page.navigate(`${viewportUrl}&fresh=1`)
  await sleep(2800)
  const assets = await page.evaluate(`performance.getEntriesByType('resource').map(e=>e.name).filter(n=>n.includes('/assets/'))`).catch(() => [])
  await page.evaluate(`window.__v6.state().start()`)
  await sleep(500)

  // Changed Sign-Flow mechanic completion note.
  await page.evaluate(`window.__v6.state().openMechanic('sign-match','signflow')`)
  await sleep(280)
  await solveSignMatch(page)
  await sleep(250)
  await shot(page, viewport.name, 'signflow-completion-note', results)

  // Changed workshop capitalization in HUD/chapter surface.
  await clearOverlays(page)
  await teleport(page, 0, -297.8, 0, 1200)
  await shot(page, viewport.name, 'workshop-hud-capitalization', results)

  // Changed workshop capitalization in journal list.
  await page.evaluate(`window.__v6.state().toggleJournal(true)`)
  await sleep(300)
  await page.evaluate(`(()=>{const el=document.querySelector('.v6-journal'); if(el) el.scrollTop=el.scrollHeight; return !!el})()`)
  await sleep(180)
  await shot(page, viewport.name, 'journal-workshop-capitalization', results)

  // Changed in-world plaque/note placements: context plus close reads.
  await clearOverlays(page)
  await teleport(page, -1.75, -309.35, 0.42, 2900)
  await shot(page, viewport.name, 'workshop-board-title-close', results)
  if (viewport.name === 'desktop') await extractTextures(page, 'workshop-label', textureInfo)
  await teleport(page, 0, -175.65, 0, 2200)
  await shot(page, viewport.name, 'signflow-gesture-samples-context', results)
  await teleport(page, -0.35, -220.05, 0.18, 3200)
  await shot(page, viewport.name, 'ent-first-run-plaque-close', results)

  // Canvas-generated label textures are the authoritative small-text raster evidence.
  if (viewport.name === 'desktop') await extractTextures(page, 'label', textureInfo)
  for (const item of results.filter((item) => item.viewport === viewport.name && !item.assets)) item.assets = assets
}
writeFileSync(`${out}/metadata.json`, JSON.stringify({ url: baseInput, auditUrl: base, results, textureInfo }, null, 2))
console.log(JSON.stringify({
  out,
  shots: results.length,
  textures: textureInfo.length,
  assets: [...new Set(results.flatMap((r) => r.assets || []))].filter((n) => n.includes('index-') || n.includes('V6App-')),
  errors: results.filter((r) => r.metrics?.error).length,
  horizontalOverflow: results.flatMap((r) => (r.metrics?.horizontalOverflow || []).map((o) => [r.viewport, r.name, o.text])),
  smallText: results.flatMap((r) => (r.metrics?.texts || []).filter((t) => /first run|gesture|samples|workshop|Tier-2/i.test(t)))
}, null, 2))
page.close()
