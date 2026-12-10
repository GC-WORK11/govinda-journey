#!/usr/bin/env node
/** Tiny current-game collision spot check for the integrated visual audit lane. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectPage, sleep } from './cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const outDir = join(root, 'docs/v6/visual-audit')
mkdirSync(outDir, { recursive: true })
const centerZ = (index) => -index * 44
const round = (v) => Number(v.toFixed(3))
const page = await connectPage()
await page.init()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
await page.navigate(`http://localhost:5190/?collision-spotcheck=${Date.now()}`)
for (let i = 0; i < 70; i++) {
  if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) break
  await sleep(160)
}
await page.evaluate(`window.__v6.state().setQuality('high'); window.__v6.state().reset(); true`)
await sleep(700)
async function teleport(x, z, yaw) {
  await page.evaluate(`window.__v6.teleport(${x}, ${z}, ${yaw}); true`)
  await sleep(120)
}
async function probe(kind, x, z, ms, crossedZ) {
  await teleport(x, z, 0)
  const before = await page.evaluate('window.__v6.position()')
  await page.holdKey('w', ms)
  await sleep(120)
  const after = await page.evaluate('window.__v6.position()')
  return { kind, x0: x, before: { x: round(before.x), z: round(before.z) }, after: { x: round(after.x), z: round(after.z) }, crossed: after.z < crossedZ }
}
const origin = centerZ(0)
const iit = centerZ(1)
const alive = centerZ(3)
const workshop = centerZ(7)
const results = []
for (const x of [0, 0.5, -0.5]) results.push(await probe('origin-center', x, origin + 9.5, 5000, origin - 9))
for (const x of [0, 0.5, -0.5]) results.push(await probe('iit-center', x, iit + 9.5, 5000, iit - 9))
for (const x of [0, 0.7, -0.7]) results.push(await probe('alive-road', x, alive + 10.2, 5000, alive - 9))
for (const x of [0, 0.3, -0.3]) results.push(await probe('future-gate', x, workshop - 11.55, 1050, workshop - 13))
writeFileSync(join(outDir, 'collision-spotcheck.json'), `${JSON.stringify({ capturedAt: new Date().toISOString(), results }, null, 2)}\n`)
console.log(JSON.stringify(results, null, 2))
page.close()
