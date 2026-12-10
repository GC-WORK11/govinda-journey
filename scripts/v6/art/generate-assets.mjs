#!/usr/bin/env node
/**
 * Generates the tiny procedural SVG textures used optionally by v6 world art.
 * No external models, fonts or image downloads. Output is deterministic.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const outDir = join(root, 'public/v6-assets')
const texDir = join(outDir, 'textures')
mkdirSync(texDir, { recursive: true })

function seeded(seed) {
  return (n) => {
    const x = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453
    return x - Math.floor(x)
  }
}

function speckleSvg({ seed, width, height, background, colors, count, radius }) {
  const rnd = seeded(seed)
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`, `<rect width="100%" height="100%" fill="${background}"/>`]
  for (let i = 0; i < count; i++) {
    const x = (rnd(i * 3 + 1) * width).toFixed(1)
    const y = (rnd(i * 3 + 2) * height).toFixed(1)
    const r = (radius[0] + rnd(i * 3 + 3) * (radius[1] - radius[0])).toFixed(2)
    const color = colors[Math.floor(rnd(i * 7) * colors.length)]
    const opacity = (0.08 + rnd(i * 9) * 0.16).toFixed(2)
    parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${opacity}"/>`)
  }
  parts.push('</svg>')
  return parts.join('\n')
}

function grainSvg() {
  const rnd = seeded(12)
  const parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">', '<rect width="100%" height="100%" fill="#fbf6ee"/>']
  for (let i = 0; i < 42; i++) {
    const y = (rnd(i * 2) * 256).toFixed(1)
    const x = (rnd(i * 2 + 1) * 256).toFixed(1)
    const len = (28 + rnd(i * 3) * 72).toFixed(1)
    const op = (0.035 + rnd(i * 5) * 0.055).toFixed(3)
    parts.push(`<path d="M${x} ${y}c${len * 0.25} ${rnd(i + 8) * 8 - 4},${len * 0.55} ${rnd(i + 9) * 8 - 4},${len} ${rnd(i + 10) * 6 - 3}" stroke="#8a6748" stroke-width="1.2" fill="none" opacity="${op}"/>`)
  }
  parts.push('</svg>')
  return parts.join('\n')
}

const files = {
  'textures/paper-grain.svg': grainSvg(),
  'textures/clay-speckle.svg': speckleSvg({
    seed: 22,
    width: 256,
    height: 256,
    background: '#e8d6b8',
    colors: ['#fff2dd', '#b48a63', '#d9825b', '#8a6748'],
    count: 120,
    radius: [0.5, 1.8],
  }),
  'textures/haze-soft.svg': speckleSvg({
    seed: 32,
    width: 256,
    height: 128,
    background: '#cfd4cf',
    colors: ['#fbf6ee', '#c9bfb0', '#ddd5c6'],
    count: 64,
    radius: [2.5, 7],
  }),
}

for (const [name, content] of Object.entries(files)) {
  writeFileSync(join(outDir, name), content)
}

const manifest = {
  id: 'v6-world-art-assets',
  generatedBy: 'scripts/v6/art/generate-assets.mjs',
  deterministic: true,
  externalModels: 0,
  assets: Object.entries(files).map(([path, content]) => ({
    path: `/v6-assets/${path}`,
    kind: 'texture/svg',
    bytes: Buffer.byteLength(content),
    sha256: createHash('sha256').update(content).digest('hex').slice(0, 16),
  })),
}
writeFileSync(join(outDir, 'v6-asset-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`generated ${manifest.assets.length} tiny v6 art assets`)
