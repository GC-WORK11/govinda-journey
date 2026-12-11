#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs'
import { connectPage, sleep } from './cdp.mjs'

const baseInput = process.env.PROD_URL || 'https://govinda-journey.vercel.app/'
const base = baseInput + (baseInput.includes('?') ? '&' : '?') + 'typography-audit=' + Date.now()
const out = process.env.TYPE_OUT || 'docs/v6/production-typography-czq'
mkdirSync(`${out}/screenshots`, { recursive: true })

const viewports = [
  { name: 'desktop', width: 1440, height: 900, mobile: false, touch: false },
  { name: 'mobile', width: 390, height: 844, mobile: true, touch: true },
]
const mechanics = [
  ['build-order', 'weekend'],
  ['sign-match', 'signflow'],
  ['shard-balance', 'ent'],
  ['evidence-post', 'coagent'],
  ['workshop-questions', 'workshop'],
]

const auditExpression = `(() => {
  const roots = ['.v6-start','.v6-hud','.v6-dialogue','.v6-mechanic-card','.v6-journal','.v6-pause','.v6-finale','.v6-touch-controls']
  const rows=[]
  for (const root of roots) {
    for (const el of document.querySelectorAll(root+' *')) {
      try {
        const style=getComputedStyle(el)
        const rect=el.getBoundingClientRect()
        const own=[...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ')
        const text=(own||((el.tagName==='BUTTON'||el.tagName==='A'||el.tagName==='OPTION')?(el.textContent||''):'')).replace(/\\s+/g,' ').trim()
        if (!text || rect.width<2 || rect.height<2 || style.display==='none' || style.visibility==='hidden') continue
        rows.push({root, tag:el.tagName.toLowerCase(), cls:String(el.className||'').slice(0,80), text:text.slice(0,180), fontSize:+style.fontSize.replace('px',''), x:Math.round(rect.x), y:Math.round(rect.y), w:Math.round(rect.width), h:Math.round(rect.height), overflowX:el.scrollWidth>el.clientWidth+2, overflowY:el.scrollHeight>el.clientHeight+2, outside:rect.left<-1||rect.top<-1||rect.right>innerWidth+1||rect.bottom>innerHeight+1})
      } catch (error) { rows.push({error:String(error).slice(0,160)}) }
    }
  }
  const typed=rows.filter(r=>!r.error)
  const small=typed.filter(r=>r.fontSize>0&&r.fontSize<10)
  const overflow=typed.filter(r=>r.overflowX||r.overflowY||r.outside)
  const debug=typed.filter(r=>/undefined|NaN|\\[object|aria-|typescript|react/i.test(r.text))
  return {count:typed.length,elementErrors:rows.filter(r=>r.error),minFont:typed.reduce((m,r)=>r.fontSize&&r.fontSize<m?r.fontSize:m,99),small,overflow,debug,textSample:typed.slice(0,80).map(r=>r.text)}
})()`

async function clickText(p, selector, text) {
  return p.evaluate(`(()=>{const el=[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>e.textContent.replace(/\\s+/g,' ').trim().includes(${JSON.stringify(text)})); if(el){el.click();return true}; return false})()`)
}
async function clearOverlays(p) {
  await p.evaluate(`(()=>{const s=window.__v6.state(); s.closeDialogue(); s.closeMechanic(); s.toggleJournal(false); s.resume(); return true})()`).catch(() => {})
  await sleep(120)
}
async function captureState(p, viewportName, name, audit) {
  const path = `${out}/screenshots/${viewportName}-${name}.png`
  await p.screenshot(path)
  const metrics = await p.send('Runtime.evaluate', { expression: auditExpression, returnByValue: true }).then((res) => res.exceptionDetails ? { error: res.exceptionDetails.exception?.description || res.exceptionDetails.text } : res.result?.value).catch((error) => ({ error: String(error) }))
  audit.push({ viewport: viewportName, name, screenshot: path, metrics })
}
async function solveSignMatch(p) {
  const pairs = [['Open palm','Type a word'],['Pinch','Click a small target'],['Closed fist','Hold the pointer still']]
  for (const [sign, action] of pairs) {
    await clickText(p, 'button', sign)
    await sleep(180)
    await clickText(p, 'button', action)
    await sleep(180)
  }
}

const page = await connectPage({ preferLocalhost: false })
await page.init()
const results = []
for (const viewport of viewports) {
  await page.setViewport(viewport)
  const viewportUrl = `${base}&viewport=${viewport.name}`
  await page.navigate(viewportUrl)
  await sleep(800)
  await page.evaluate(`localStorage.removeItem('govinda-journey-v6-save')`).catch(() => {})
  await page.navigate(`${viewportUrl}&cleared=1`)
  await sleep(2600)
  const assets = await page.evaluate(`performance.getEntriesByType('resource').map(e=>e.name).filter(n=>n.includes('/assets/index-'))`).catch(() => [])
  const audit=[]
  await captureState(page, viewport.name, 'start-menu', audit)
  await page.evaluate(`window.__v6.state().start()`)
  await sleep(700)
  await captureState(page, viewport.name, 'hud-chapter-card', audit)
  await sleep(2900)
  await page.evaluate(`(()=>{const s=window.__v6.state(); const ch=window.__v6.chapters().find(c=>c.id==='ent'); const c=ch.characters[0]; s.openDialogue({speaker:c.name,role:c.role,lines:c.lines}); return true})()`)
  await sleep(220)
  await captureState(page, viewport.name, 'dialogue-long-ent', audit)
  for (const [mechanic, chapter] of mechanics) {
    await clearOverlays(page)
    await page.evaluate(`window.__v6.state().openMechanic('${mechanic}','${chapter}')`)
    await sleep(250)
    if (mechanic === 'sign-match') { await solveSignMatch(page); await sleep(220) }
    await captureState(page, viewport.name, `mechanic-${mechanic}`, audit)
  }
  await clearOverlays(page)
  await page.evaluate(`window.__v6.state().toggleJournal(true)`)
  await sleep(350)
  await captureState(page, viewport.name, 'journal-top', audit)
  await page.evaluate(`(()=>{const el=document.querySelector('.v6-journal'); if(el) el.scrollTop=el.scrollHeight; return !!el})()`)
  await sleep(180)
  await captureState(page, viewport.name, 'journal-bottom', audit)
  await clearOverlays(page)
  await page.evaluate(`window.__v6.state().pause()`)
  await sleep(180)
  await captureState(page, viewport.name, 'pause-quality-controls', audit)
  await clearOverlays(page)
  await page.evaluate(`window.__v6.state().completeMechanic('workshop')`)
  await sleep(300)
  await captureState(page, viewport.name, 'finale-completion', audit)
  for (const item of audit) item.assets = assets
  results.push(...audit)
}
writeFileSync(`${out}/metadata.json`, JSON.stringify({ url: baseInput, auditUrl: base, viewports, results }, null, 2))
console.log(JSON.stringify({
  out,
  shots: results.length,
  errors: results.filter(r=>r.metrics?.error).length,
  overflow: results.flatMap(r=>(r.metrics?.overflow||[]).map(o=>({shot:r.name,viewport:r.viewport,text:o.text,cls:o.cls,fontSize:o.fontSize,overflowX:o.overflowX,overflowY:o.overflowY,outside:o.outside}))),
  small: results.flatMap(r=>(r.metrics?.small||[]).map(o=>({shot:r.name,viewport:r.viewport,text:o.text,cls:o.cls,fontSize:o.fontSize}))),
  debug: results.flatMap(r=>(r.metrics?.debug||[]).map(o=>({shot:r.name,viewport:r.viewport,text:o.text,cls:o.cls})))
}, null, 2))
page.close()
