#!/usr/bin/env node
/**
 * Static v6 art audit. This does not replace RenderStatsProbe runtime numbers;
 * it verifies the data-driven budgets, anchors, collision proxies and tiny asset manifest.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const chaptersPath = join(root, 'src/v6/world/chapters.ts')
const source = readFileSync(chaptersPath, 'utf8')
const blocks = source.split(/\n  '(?=[a-z-]+': \{)/).slice(1)
const rows = []
for (const raw of blocks) {
  const block = `'${raw}`
  const id = block.match(/^'+([^']+)'/)?.[1]
  const budget = block.match(/budgets:\s*budgets\((\d+),\s*(\d+),\s*(\d+),\s*(\d+)/)
  const anchors = (block.match(/anchor\('/g) ?? []).length
  const proxies = (block.match(/(?:box|cylinder|walkable)\('/g) ?? []).length
  if (id && budget) {
    rows.push({
      chapter: id,
      anchors,
      collisionProxies: proxies,
      estimatedDrawCalls: { high: +budget[1], medium: +budget[2], low: +budget[3] },
      estimatedTrianglesHigh: +budget[4],
      under120High: +budget[1] <= 120,
    })
  }
}

const manifestPath = join(root, 'public/v6-assets/v6-asset-manifest.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const assetBytes = manifest.assets.reduce((sum, asset) => sum + asset.bytes, 0)
const envDir = join(root, 'src/v6/art/environments')
const envFiles = readdirSync(envDir).filter((file) => file.endsWith('.tsx'))
const totalSourceBytes = envFiles.reduce((sum, file) => sum + statSync(join(envDir, file)).size, 0)
const report = {
  generatedBy: 'scripts/v6/art/measure-art.mjs',
  chapters: rows,
  totals: {
    chapters: rows.length,
    environmentFiles: envFiles.length,
    highBudgetMaxCalls: Math.max(...rows.map((row) => row.estimatedDrawCalls.high)),
    highBudgetTotalCalls: rows.reduce((sum, row) => sum + row.estimatedDrawCalls.high, 0),
    assetBytes,
    environmentSourceBytes: totalSourceBytes,
    externalModels: manifest.externalModels,
  },
}
mkdirSync(join(root, 'scripts/v6/art'), { recursive: true })
writeFileSync(join(root, 'scripts/v6/art/art-audit.json'), `${JSON.stringify(report, null, 2)}\n`)
console.table(rows.map((row) => ({ chapter: row.chapter, high: row.estimatedDrawCalls.high, med: row.estimatedDrawCalls.medium, low: row.estimatedDrawCalls.low, anchors: row.anchors, proxies: row.collisionProxies })))
console.log(`asset bytes=${assetBytes}; max high calls=${report.totals.highBudgetMaxCalls}; externalModels=${manifest.externalModels}`)
