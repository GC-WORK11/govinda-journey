#!/usr/bin/env node
/**
 * Measures real renderer stats for every v6 chapter through Chrome DevTools Protocol.
 * Prereqs: `pnpm dev` on localhost:5190 and Chrome running with remote debugging.
 * Usage: node scripts/v6/art/runtime-measure.mjs ws://localhost:29229/devtools/page/<target-id>
 * No npm dependency is required; modern Node provides WebSocket.
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const wsUrl = process.argv[2]
if (!wsUrl) {
  console.error('usage: node scripts/v6/art/runtime-measure.mjs <page websocket url>')
  process.exit(1)
}

const harness = String.raw`(async () => {
  const [React, ReactDOM, Fiber, World] = await Promise.all([
    import('/node_modules/.vite/deps/react.js'),
    import('/node_modules/.vite/deps/react-dom_client.js'),
    import('/node_modules/.vite/deps/@react-three_fiber.js'),
    import('/src/v6/world/index.ts'),
  ])
  const chapter = new URLSearchParams(location.search).get('chapter') || 'home-origin'
  document.documentElement.style.margin = '0'
  document.body.innerHTML = '<div id="v6test" style="position:fixed;inset:0;background:#f6ead6"></div>'
  document.body.style.margin = '0'
  window.__v6stats = null
  window.__v6errors = []
  window.addEventListener('error', (event) => window.__v6errors.push(String(event.message)))
  const el = document.getElementById('v6test')
  const root = ReactDOM.default.createRoot(el)
  const e = React.default.createElement
  root.render(e(Fiber.Canvas, {
    shadows: true,
    dpr: [1, 1.5],
    camera: { position: [0, 2.6, 6.8], fov: 50 },
  },
    e('color', { attach: 'background', args: ['#f6ead6'] }),
    e(World.ChapterEnvironment, { chapter, quality: 'high', reducedMotion: true }),
    e(World.RenderStatsProbe, { interval: 0.25, onStats: (stats) => { window.__v6stats = stats } }),
  ))
  await new Promise((resolve) => setTimeout(resolve, 2500))
  return {
    chapter,
    canvas: document.querySelectorAll('canvas').length,
    stats: window.__v6stats,
    errors: window.__v6errors,
    body: document.body.innerHTML.length,
  }
})()`

const chapters = [
  'home-origin',
  'iit-patna-campus',
  'weekend-builder-desk',
  'delhi-alive-streets',
  'hackathon-workshop-classroom',
  'sign-flow-accessibility-lab',
  'ent-distributed-compute-room',
  'coagent-market-news-studio',
  'future-horizon',
]

const ws = new WebSocket(wsUrl)
let id = 0
const pending = new Map()
const listeners = new Map()
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg)
    pending.delete(msg.id)
  } else if (msg.method && listeners.has(msg.method)) {
    listeners.get(msg.method)(msg.params)
    listeners.delete(msg.method)
  }
}
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const callId = ++id
    pending.set(callId, (msg) => (msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)))
    ws.send(JSON.stringify({ id: callId, method, params }))
  })
}
function once(method) {
  return new Promise((resolve) => listeners.set(method, resolve))
}

ws.onopen = async () => {
  try {
    await send('Page.enable')
    await send('Runtime.enable')
    const results = []
    for (const chapter of chapters) {
      const loaded = once('Page.loadEventFired')
      await send('Page.navigate', { url: `http://localhost:5190/?chapter=${chapter}` })
      await loaded
      const res = await send('Runtime.evaluate', { expression: harness, awaitPromise: true, returnByValue: true, timeout: 20000 })
      results.push({ chapter, value: res.result?.value, exception: res.exceptionDetails?.text })
    }
    const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
    writeFileSync(
      join(root, 'scripts/v6/art/runtime-measurement.json'),
      `${JSON.stringify({ measuredAt: 'local vite dev server, reducedMotion=true, dpr up to 1.5, quality high', results }, null, 2)}\n`,
    )
    console.log('wrote scripts/v6/art/runtime-measurement.json')
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  }
  ws.close()
}
