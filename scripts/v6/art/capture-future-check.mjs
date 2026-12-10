#!/usr/bin/env node
/** Focused FutureHorizon visual check used after small art-only polish edits. */
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectPage, sleep } from './cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const shotDir = join(root, 'docs/v6/visual-audit/screenshots')
mkdirSync(shotDir, { recursive: true })
const workshop = -7 * 44
const page = await connectPage()
await page.init()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
await page.navigate(`http://localhost:5190/?future-check=${Date.now()}`)
for (let i = 0; i < 70; i++) {
  if (await page.evaluate('!!window.__v6?.teleport').catch(() => false)) break
  await sleep(160)
}
await page.evaluate(`window.__v6.state().setQuality('high'); window.__v6.state().reset(); true`)
await sleep(700)
for (const [name, z] of [
  ['future-check-gate-approach', workshop - 10.35],
  ['future-check-gate-threshold', workshop - 12.0],
  ['future-check-beyond-gate', workshop - 13.4],
]) {
  await page.evaluate(`window.__v6.teleport(0, ${z}, 0); true`)
  await sleep(3600)
  await page.screenshot(join(shotDir, `${name}.png`))
}
page.close()
