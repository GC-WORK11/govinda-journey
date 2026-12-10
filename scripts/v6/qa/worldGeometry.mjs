// Compile the same pure world geometry the runtime uses, so QA expectations follow
// story/collision data instead of duplicating fragile coordinates.
import { resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

export async function loadWorldGeometry(root) {
  const require = createRequire(import.meta.url)
  const vitePackage = require.resolve('vite/package.json')
  const esbuildEntry = require.resolve('esbuild', { paths: [dirname(vitePackage)] })
  const { build } = await import(pathToFileURL(esbuildEntry).href)
  const outfile = `/tmp/govinda-journey-v6-world-geometry-${process.pid}.mjs`
  await build({
    stdin: {
      contents: `
        export { gateZ, nearestChapterIndex, isWalkable } from './src/v6/engine/collision.ts'
        export { CHAPTERS, CHAPTER_SPACING, ZONE_RX, ZONE_RZ, BRIDGE_HALF_WIDTH, chapterZ } from './src/v6/story/chapters.ts'
        export { OBSTACLES } from './src/v6/world/collisionData.ts'
      `,
      resolveDir: resolve(root),
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2020',
    outfile,
    logLevel: 'silent',
  })
  return import(pathToFileURL(outfile).href + '?t=' + Date.now())
}
