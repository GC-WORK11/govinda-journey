#!/usr/bin/env node
// Compile the isolated v6 engine into a single ESM bundle using the repo's existing vite/esbuild dependency.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const outfile = process.argv[2] || '/tmp/govinda-journey-v6-engine.mjs'
await build({
  entryPoints: [resolve(root, 'src/v6/engine/index.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2020',
  sourcemap: false,
  outfile,
  logLevel: 'silent',
})
console.log(outfile)
