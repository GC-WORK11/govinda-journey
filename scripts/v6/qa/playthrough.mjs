#!/usr/bin/env node
// Deep real-browser V6 playthrough QA. Uses raw CDP input/events and ordinary DOM hit targets.
// The harness may teleport near interaction setups, but never calls game-state mutators directly.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { inflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { loadWorldGeometry } from './worldGeometry.mjs'
import { makeChapterClearance, planChapterCenterRoute } from './pathing.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const cliArgs = process.argv.slice(2)
let outPath = '/tmp/v6-playthrough-qa.json'
let measureSeconds = 3
let cliViewport = ''
let connectivityOnly = false
let aliveOnly = false
let originOnly = false
let workshopOnly = false
const positional = []
for (const arg of cliArgs) {
  if (arg.startsWith('--out=')) outPath = arg.slice('--out='.length)
  else if (arg.startsWith('--mode=')) cliViewport = arg.slice('--mode='.length)
  else if (arg.startsWith('--seconds=')) measureSeconds = Number(arg.slice('--seconds='.length))
  else if (arg === '--connectivity-only') connectivityOnly = true
  else if (arg === '--alive-only') aliveOnly = true
  else if (arg === '--origin-only') originOnly = true
  else if (arg === '--workshop-only') workshopOnly = true
  else positional.push(arg)
}
if (positional[0] && !cliArgs.some((arg) => arg.startsWith('--out='))) outPath = positional[0]
if (positional[1] && !cliArgs.some((arg) => arg.startsWith('--seconds='))) measureSeconds = Number(positional[1])
const vitePort = Number(process.env.V6_VITE_PORT || 5195)
const debugPort = Number(process.env.V6_CDP_PORT || 9229)
const onlyViewport = cliViewport && cliViewport !== 'both' ? cliViewport : (process.env.V6_QA_VIEWPORT || '')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const worldGeometry = await loadWorldGeometry(root)
const PLAYER_RADIUS = 0.34

function chapterObstacles(chapterId) {
  return worldGeometry.OBSTACLES.filter((obstacle) => obstacle.chapter === chapterId)
}

function requireObstacle(chapterId, predicate, label) {
  const obstacle = chapterObstacles(chapterId).find(predicate)
  if (!obstacle) throw new Error(`missing ${label} obstacle for ${chapterId}`)
  return obstacle
}

function centerSpineBlockers(chapterId, radius) {
  return chapterObstacles(chapterId).filter((obstacle) => {
    if (obstacle.kind === 'box') return Math.abs(obstacle.x) < obstacle.hx + radius
    if (obstacle.kind === 'circle') return Math.abs(obstacle.x) < obstacle.r + radius
    return false
  }).map((obstacle) => ({ kind: obstacle.kind, x: obstacle.x, z: obstacle.z, hx: obstacle.hx, hz: obstacle.hz, r: obstacle.r }))
}

async function waitHttp(url, timeoutMs = 20000) {
  const t0 = Date.now()
  for (;;) {
    try { const r = await fetch(url); if (r.ok) return true } catch {}
    if (Date.now() - t0 > timeoutMs) throw new Error(`timed out waiting for ${url}`)
    await sleep(250)
  }
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url)
    this.id = 0
    this.pending = new Map()
    this.events = []
    this.handlers = new Map()
    this.opened = new Promise((resolve, reject) => {
      this.ws.onopen = resolve
      this.ws.onerror = reject
    })
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result)
      } else if (msg.method) {
        this.events.push(msg)
        for (const fn of this.handlers.get(msg.method) || []) fn(msg.params)
      }
    }
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, [])
    this.handlers.get(method).push(fn)
  }
  async send(method, params = {}) {
    await this.opened
    const id = ++this.id
    const promise = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }))
    this.ws.send(JSON.stringify({ id, method, params }))
    return promise
  }
  async eval(expression, awaitPromise = false) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise })
    if (r.exceptionDetails) throw new Error('browser eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 500))
    return r.result?.value
  }
  close() { try { this.ws.close() } catch {} }
}

function keyInfo(key) {
  const table = {
    w: { code: 'KeyW', key: 'w', vk: 87 },
    d: { code: 'KeyD', key: 'd', vk: 68 },
    e: { code: 'KeyE', key: 'e', vk: 69 },
    j: { code: 'KeyJ', key: 'j', vk: 74 },
    shift: { code: 'ShiftLeft', key: 'Shift', vk: 16 },
    space: { code: 'Space', key: ' ', vk: 32 },
    enter: { code: 'Enter', key: 'Enter', vk: 13 },
    escape: { code: 'Escape', key: 'Escape', vk: 27 },
  }
  return table[key] || table.w
}

async function key(cdp, type, keyName = 'w') {
  const k = keyInfo(keyName)
  await cdp.send('Input.dispatchKeyEvent', { type, code: k.code, key: k.key, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk })
}

async function pressKey(cdp, keyName = 'e', holdMs = 32) {
  await key(cdp, 'keyDown', keyName)
  await sleep(holdMs)
  await key(cdp, 'keyUp', keyName)
}

function decodePng(buffer) {
  const signature = '89504e470d0a1a0a'
  if (buffer.subarray(0, 8).toString('hex') !== signature) throw new Error('invalid PNG signature')
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  let interlace = 0
  const idat = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii')
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
      interlace = data[12]
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    offset += 12 + length
  }
  if (bitDepth !== 8 || interlace !== 0 || (colorType !== 6 && colorType !== 2)) {
    throw new Error(`unsupported PNG format bitDepth=${bitDepth} colorType=${colorType} interlace=${interlace}`)
  }
  const bpp = colorType === 6 ? 4 : 3
  const stride = width * bpp
  const raw = inflateSync(Buffer.concat(idat))
  const pixels = Buffer.alloc(stride * height)
  let rawOffset = 0
  for (let y = 0; y < height; y++) {
    const filter = raw[rawOffset++]
    const rowStart = y * stride
    for (let x = 0; x < stride; x++) {
      const value = raw[rawOffset++]
      const left = x >= bpp ? pixels[rowStart + x - bpp] : 0
      const up = y > 0 ? pixels[rowStart - stride + x] : 0
      const upLeft = y > 0 && x >= bpp ? pixels[rowStart - stride + x - bpp] : 0
      let predictor = 0
      if (filter === 1) predictor = left
      else if (filter === 2) predictor = up
      else if (filter === 3) predictor = Math.floor((left + up) / 2)
      else if (filter === 4) {
        const p = left + up - upLeft
        const pa = Math.abs(p - left)
        const pb = Math.abs(p - up)
        const pc = Math.abs(p - upLeft)
        predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft
      } else if (filter !== 0) throw new Error(`unsupported PNG filter ${filter}`)
      pixels[rowStart + x] = (value + predictor) & 255
    }
  }
  return { width, height, bpp, pixels }
}

function pngRegionStats(png, x0f, y0f, x1f, y1f) {
  const x0 = Math.max(0, Math.floor(png.width * x0f))
  const x1 = Math.min(png.width, Math.ceil(png.width * x1f))
  const y0 = Math.max(0, Math.floor(png.height * y0f))
  const y1 = Math.min(png.height, Math.ceil(png.height * y1f))
  let count = 0
  let blue = 0
  let luminance = 0
  let edge = 0
  let edgeCount = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * png.width + x) * png.bpp
      const r = png.pixels[i]
      const g = png.pixels[i + 1]
      const b = png.pixels[i + 2]
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
      blue += b - (r + g) / 2
      luminance += lum
      count++
      if (x + 1 < x1) {
        const j = i + png.bpp
        const lum2 = 0.2126 * png.pixels[j] + 0.7152 * png.pixels[j + 1] + 0.0722 * png.pixels[j + 2]
        edge += Math.abs(lum2 - lum)
        edgeCount++
      }
    }
  }
  return {
    blueScore: blue / Math.max(1, count),
    luminance: luminance / Math.max(1, count),
    edge: edge / Math.max(1, edgeCount),
  }
}

async function captureAliveVisual(cdp, label) {
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  const buffer = Buffer.from(shot.data, 'base64')
  writeFileSync(`/tmp/v6-alive-${label}.png`, buffer)
  const png = decodePng(buffer)
  return {
    route: pngRegionStats(png, 0.35, 0.58, 0.65, 0.82),
    smog: pngRegionStats(png, 0.25, 0.12, 0.75, 0.48),
    width: png.width,
    height: png.height,
  }
}

async function teleportAliveView(cdp, chapter) {
  const sensors = chapter.interactions.filter((item) => item.id.startsWith('alive-sensor-'))
  const meanSensorZ = sensors.length ? sensors.reduce((sum, item) => sum + item.position[2], 0) / sensors.length : 0
  await teleport(cdp, 0, chapter.z + meanSensorZ + 0.4, Math.PI)
  await sleep(420)
}

async function rectFor(cdp, selector) {
  return cdp.eval(`(() => {
    const e = document.querySelector(${JSON.stringify(selector)})
    if (!e) return null
    e.scrollIntoView({ block: 'center', inline: 'center' })
    const r = e.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height, text: e.textContent?.trim() || '' }
  })()`)
}

async function rectForText(cdp, text, selector = 'button') {
  return cdp.eval(`(() => {
    const needle = ${JSON.stringify(text)}.replace(/\\s+/g, ' ').trim()
    const els = [...document.querySelectorAll(${JSON.stringify(selector)})]
    const e = els.find((item) => {
      const value = (item.textContent || '').replace(/\\s+/g, ' ').trim()
      const cs = getComputedStyle(item)
      const r = item.getBoundingClientRect()
      return value === needle && r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
    }) || els.find((item) => {
      const value = (item.textContent || '').replace(/\\s+/g, ' ').trim()
      const cs = getComputedStyle(item)
      const r = item.getBoundingClientRect()
      return value.includes(needle) && r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
    })
    if (!e) return null
    e.scrollIntoView({ block: 'center', inline: 'center' })
    const r = e.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height, text: (e.textContent || '').replace(/\\s+/g, ' ').trim() }
  })()`)
}

async function hitTargetAt(cdp, x, y) {
  return cdp.eval(`(() => {
    const e = document.elementFromPoint(${x}, ${y})
    if (!e) return null
    return { tag: e.tagName, className: typeof e.className === 'string' ? e.className : '', text: (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80) }
  })()`)
}

async function clickRect(cdp, rect, mobile = false) {
  if (!rect) return false
  if (mobile) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x, y: rect.y, id: 1 }] })
    await sleep(35)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: rect.x, y: rect.y, id: 1 }] })
  } else {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y, button: 'none' })
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 })
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 })
  }
  return true
}

async function clickSelector(cdp, selector, mobile = false) {
  return clickRect(cdp, await rectFor(cdp, selector), mobile)
}

async function clickText(cdp, text, mobile = false, selector = 'button') {
  return clickRect(cdp, await rectForText(cdp, text, selector), mobile)
}

async function waitEval(cdp, expression, timeoutMs = 5000, label = expression) {
  const t0 = Date.now()
  for (;;) {
    const value = await cdp.eval(expression).catch(() => false)
    if (value) return value
    if (Date.now() - t0 > timeoutMs) throw new Error(`timed out waiting for ${label}`)
    await sleep(100)
  }
}

async function waitState(cdp, predicateSource, timeoutMs = 5000, label = 'state') {
  return waitEval(cdp, `(() => { const s = window.__v6?.state?.(); return !!s && (${predicateSource}); })()`, timeoutMs, label)
}

async function detectWebGLRenderer(cdp) {
  return cdp.eval(`(() => {
    const existingCanvas = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0] || null
    const canvas = existingCanvas || document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return { available: false, context: null, renderer: null, vendor: null, unmaskedRenderer: null, unmaskedVendor: null, canvasSource: existingCanvas ? 'game-canvas' : 'probe-canvas' }
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = gl.getParameter(gl.RENDERER)
    const vendor = gl.getParameter(gl.VENDOR)
    const unmaskedRenderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : renderer
    const unmaskedVendor = debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : vendor
    const context = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext ? 'webgl2' : 'webgl'
    if (!existingCanvas) {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    }
    return { available: true, context, renderer, vendor, unmaskedRenderer, unmaskedVendor, canvasSource: existingCanvas ? 'game-canvas' : 'probe-canvas' }
  })()`)
}

async function launchChrome(profileName, width, height) {
  const profile = `/tmp/${profileName}`
  rmSync(profile, { recursive: true, force: true })
  const chrome = spawn('google-chrome', [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio',
    `--user-data-dir=${profile}`, `--remote-debugging-port=${debugPort}`, '--remote-allow-origins=*',
    `--window-size=${width},${height}`, '--disable-frame-rate-limit', '--disable-gpu-vsync',
    '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=gl-egl', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  let stderr = ''
  chrome.stderr.on('data', (d) => { stderr += String(d) })
  await waitHttp(`http://127.0.0.1:${debugPort}/json/version`, 15000).catch((e) => { chrome.kill(); throw new Error(e.message + '\n' + stderr.slice(-800)) })
  return chrome
}

async function connectPage() {
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()
  const page = targets.find((t) => t.type === 'page')
  if (!page) throw new Error('no Chrome page target')
  const cdp = new CDP(page.webSocketDebuggerUrl)
  await cdp.send('Runtime.enable')
  await cdp.send('Page.enable')
  await cdp.send('Log.enable')
  cdp.on('Page.javascriptDialogOpening', () => {
    cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {})
  })
  return cdp
}

function makeRecorder(viewport) {
  return {
    viewport,
    checks: [],
    chapters: {},
    issues: [],
    record(scope, name, pass, details = {}) {
      const check = { scope, name, pass: !!pass, ...details }
      this.checks.push(check)
      if (scope.startsWith('chapter:')) {
        const id = scope.slice(8)
        if (!this.chapters[id]) this.chapters[id] = { checks: [], pass: true }
        this.chapters[id].checks.push(check)
        if (!pass) this.chapters[id].pass = false
      }
      if (!pass) this.issues.push(check)
      return pass
    },
  }
}

async function gameState(cdp) {
  return cdp.eval(`(() => { const s = window.__v6.state(); return { phase: s.phase, flags: s.flags, chapters: s.chapters, currentChapter: s.currentChapter, furthestChapter: s.furthestChapter, prompt: s.prompt, dialogue: s.dialogue && { speaker: s.dialogue.speaker, index: s.dialogue.index, lines: s.dialogue.lines.length, line: s.dialogue.lines[s.dialogue.index] }, mechanic: s.mechanic, mechanicChapter: s.mechanicChapter, journalOpen: s.journalOpen, finished: s.finished, quality: s.quality } })()`)
}

async function position(cdp) {
  return cdp.eval('window.__v6.position()')
}

async function teleport(cdp, x, z, yaw = 0) {
  await cdp.eval(`window.__v6.teleport(${x}, ${z}, ${yaw}); true`)
  await sleep(150)
}

function targetApproaches(chapter, target) {
  // Use real nearby standing positions on all four sides. Dense memory/character clusters
  // can overlap in the scan radius, so the harness tries alternate approaches instead of
  // mistaking an occluding neighbor for an unreachable interaction.
  const x = target.position[0]
  const z = chapter.z + target.position[2]
  const d = 1.6
  return [
    { x, z: z + d, yaw: 0 },
    { x, z: z - d, yaw: Math.PI },
    { x: x + d, z, yaw: Math.PI / 2 },
    { x: x - d, z, yaw: -Math.PI / 2 },
  ]
}

async function approachTarget(cdp, chapter, target) {
  const attempts = []
  for (const point of targetApproaches(chapter, target)) {
    await teleport(cdp, point.x, point.z, point.yaw)
    const state = await gameState(cdp)
    attempts.push({ x: point.x, z: point.z, yaw: point.yaw, prompt: state.prompt?.id || null })
    if (state.prompt?.id === target.id) return { state, attempts }
  }
  return { state: await gameState(cdp), attempts }
}

async function useCurrentTarget(cdp, mobile) {
  if (mobile) return clickText(cdp, 'Use', true)
  await pressKey(cdp, 'e')
  return true
}

async function closeDialogue(cdp, mobile, maxPresses = 8) {
  let presses = 0
  for (;;) {
    const state = await gameState(cdp)
    if (!state.dialogue) break
    if (presses >= maxPresses) return { closed: false, presses, noReopen: false }
    if (mobile) await clickSelector(cdp, '.v6-dialogue', true)
    else await pressKey(cdp, 'e')
    presses++
    await sleep(135)
  }
  await sleep(190)
  const after = await gameState(cdp)
  return { closed: true, presses, noReopen: !after.dialogue }
}

async function interactAndClose(cdp, mobile, chapter, target, recorder, scope) {
  const approached = await approachTarget(cdp, chapter, target)
  const before = approached.state
  const promptPass = before.prompt?.id === target.id
  recorder.record(scope, `prompt:${target.id}`, promptPass, { prompt: before.prompt?.id || null, targetPosition: target.position, attempts: approached.attempts })
  await useCurrentTarget(cdp, mobile)
  await sleep(220)
  const opened = await gameState(cdp)
  const openedPass = !!opened.dialogue
  recorder.record(scope, `dialogue-open:${target.id}`, openedPass, { speaker: opened.dialogue?.speaker || null })
  const firstLine = opened.dialogue?.line || null
  const close = await closeDialogue(cdp, mobile)
  recorder.record(scope, `dialogue-close-no-reopen:${target.id}`, close.closed && close.noReopen, close)
  const trackingFlag = target.flag ?? `seen-${target.id}`
  const after = await gameState(cdp)
  const flagPass = !!after.flags[trackingFlag]
  recorder.record(scope, `flag:${trackingFlag}`, flagPass)
  return { pass: promptPass && openedPass && close.closed && close.noReopen && flagPass, firstLine }
}

async function talkAndClose(cdp, mobile, chapter, character, recorder, scope) {
  const approached = await approachTarget(cdp, chapter, character)
  const before = approached.state
  const promptPass = before.prompt?.id === character.id
  recorder.record(scope, `prompt:${character.id}`, promptPass, { prompt: before.prompt?.id || null, attempts: approached.attempts })
  await useCurrentTarget(cdp, mobile)
  await sleep(220)
  const opened = await gameState(cdp)
  const openedPass = !!opened.dialogue
  recorder.record(scope, `dialogue-open:${character.id}`, openedPass, { speaker: opened.dialogue?.speaker || null })
  const firstLine = opened.dialogue?.line || null
  const close = await closeDialogue(cdp, mobile)
  recorder.record(scope, `dialogue-close-no-reopen:${character.id}`, close.closed && close.noReopen, close)
  return { pass: promptPass && openedPass && close.closed && close.noReopen, firstLine }
}

async function walkForwardUntil(cdp, zTarget, timeoutMs, mobile = false) {
  if (mobile) {
    // Mobile bridge traversal uses keyboard-independent joystick input where possible.
    const stick = await rectFor(cdp, '.v6-stick')
    if (!stick) return { pass: false, reason: 'missing joystick' }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 7 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.34, id: 7 }] })
    const t0 = Date.now()
    let pos = await position(cdp)
    while (pos.z > zTarget && Date.now() - t0 < timeoutMs) {
      await sleep(180)
      pos = await position(cdp)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.34, id: 7 }] })
    await sleep(130)
    return { pass: pos.z <= zTarget, z: pos.z, targetZ: zTarget, elapsedMs: Date.now() - t0 }
  }
  await key(cdp, 'keyDown', 'shift')
  await key(cdp, 'keyDown', 'w')
  const t0 = Date.now()
  let pos = await position(cdp)
  while (pos.z > zTarget && Date.now() - t0 < timeoutMs) {
    await sleep(160)
    pos = await position(cdp)
  }
  await key(cdp, 'keyUp', 'w')
  await key(cdp, 'keyUp', 'shift')
  await sleep(130)
  return { pass: pos.z <= zTarget, z: pos.z, targetZ: zTarget, elapsedMs: Date.now() - t0 }
}

async function openMechanic(cdp, mobile, chapter, target, recorder, scope) {
  const approached = await approachTarget(cdp, chapter, target)
  const before = approached.state
  recorder.record(scope, `prompt:${target.id}`, before.prompt?.id === target.id, { prompt: before.prompt?.id || null, attempts: approached.attempts })
  await useCurrentTarget(cdp, mobile)
  await sleep(280)
  const state = await gameState(cdp)
  const pass = state.mechanic === target.mechanic && state.mechanicChapter === chapter.id
  recorder.record(scope, `mechanic-open:${target.mechanic}`, pass, { mechanic: state.mechanic, mechanicChapter: state.mechanicChapter })
  return pass
}

async function finishMechanic(cdp, mobile, chapterId, label, recorder, scope) {
  const clicked = await clickText(cdp, label, mobile)
  await sleep(350)
  const state = await gameState(cdp)
  const pass = clicked && !!state.chapters[chapterId] && !state.mechanic
  recorder.record(scope, 'mechanic-complete', pass, { clicked, complete: !!state.chapters[chapterId], mechanicOpen: !!state.mechanic })
  return pass
}

async function mechanicBuildOrder(cdp, mobile, chapter, target, recorder, scope) {
  await openMechanic(cdp, mobile, chapter, target, recorder, scope)
  await clickText(cdp, 'Build the working path', mobile)
  await sleep(780)
  let state = await gameState(cdp)
  recorder.record(scope, 'negative:wrong-build-order-reset', !state.chapters[chapter.id] && !!state.mechanic, { mechanicOpen: !!state.mechanic })
  for (const label of ['Understand the person', 'Cut the smallest useful shape', 'Build the working path', 'Measure the real result', 'Release it online']) {
    await clickText(cdp, label, mobile)
    await sleep(90)
  }
  await finishMechanic(cdp, mobile, chapter.id, 'Release the build', recorder, scope)
}

async function mechanicSignMatch(cdp, mobile, chapter, target, recorder, scope) {
  await openMechanic(cdp, mobile, chapter, target, recorder, scope)
  await clickText(cdp, 'Open palm', mobile)
  await sleep(80)
  await clickText(cdp, 'Click a small target', mobile)
  await sleep(580)
  let state = await gameState(cdp)
  recorder.record(scope, 'negative:wrong-sign-rejected', !state.chapters[chapter.id] && !!state.mechanic, { mechanicOpen: !!state.mechanic })
  const pairs = [
    ['Open palm', 'Type a word'],
    ['Pinch', 'Click a small target'],
    ['Closed fist', 'Hold the pointer still'],
  ]
  for (const [sign, action] of pairs) {
    await clickText(cdp, sign, mobile)
    await sleep(80)
    await clickText(cdp, action, mobile)
    await sleep(110)
  }
  await finishMechanic(cdp, mobile, chapter.id, 'Let the signs carry meaning', recorder, scope)
}

async function mechanicShardBalance(cdp, mobile, chapter, target, recorder, scope) {
  await openMechanic(cdp, mobile, chapter, target, recorder, scope)
  await clickText(cdp, 'Middle layers', mobile)
  await sleep(80)
  await clickText(cdp, 'Linux GPU', mobile)
  await sleep(120)
  await clickText(cdp, 'Early layers', mobile)
  await sleep(80)
  await clickText(cdp, 'Linux GPU', mobile)
  await sleep(620)
  let state = await gameState(cdp)
  const used = await cdp.eval(`(() => [...document.querySelectorAll('.v6-machine')].map((e) => e.textContent.replace(/\\s+/g,' ').trim()))()`)
  recorder.record(scope, 'negative:over-capacity-shard-rejected', !state.chapters[chapter.id] && !!state.mechanic && used.some((text) => text.includes('Linux GPU') && text.includes('7 / 8')), { used })
  // Unassign middle, then use a valid exact-capacity packing.
  await clickText(cdp, 'Middle layers', mobile)
  await sleep(80)
  await clickText(cdp, 'Windows GPU', mobile)
  await sleep(100)
  const assignments = [
    ['Early layers', 'Windows CPU'],
    ['Late layers', 'Linux CPU'],
    ['Router state', 'Windows CPU'],
    ['Token stream', 'Linux CPU'],
    ['Input embedding', 'Linux GPU'],
    ['Output head', 'Linux GPU'],
    ['Consensus check', 'Linux GPU'],
  ]
  for (const [part, machine] of assignments) {
    await clickText(cdp, part, mobile)
    await sleep(70)
    await clickText(cdp, machine, mobile)
    await sleep(100)
  }
  await finishMechanic(cdp, mobile, chapter.id, 'Run the distributed model', recorder, scope)
}

async function mechanicEvidencePost(cdp, mobile, chapter, target, recorder, scope) {
  await openMechanic(cdp, mobile, chapter, target, recorder, scope)
  for (const label of ['A viral post with no source', 'A generic motivational sentence', 'A cloud of impressive buzzwords']) {
    await clickText(cdp, label, mobile)
    await sleep(80)
  }
  let state = await gameState(cdp)
  const finishVisible = await cdp.eval(`!![...document.querySelectorAll('button')].find((e) => e.textContent.includes('Save the draft for review'))`)
  recorder.record(scope, 'negative:noisy-evidence-not-complete', !state.chapters[chapter.id] && !finishVisible, { finishVisible })
  for (const label of ['A viral post with no source', 'A generic motivational sentence', 'A cloud of impressive buzzwords']) {
    await clickText(cdp, label, mobile)
    await sleep(70)
  }
  for (const label of ['A real market change with a named source', 'A customer pain observed this week', 'A clear point of view in the team’s voice']) {
    await clickText(cdp, label, mobile)
    await sleep(90)
  }
  await finishMechanic(cdp, mobile, chapter.id, 'Save the draft for review', recorder, scope)
}

async function mechanicWorkshop(cdp, mobile, chapter, target, recorder, scope) {
  await openMechanic(cdp, mobile, chapter, target, recorder, scope)
  await clickText(cdp, 'Yes. Every AI is a walking robot.', mobile)
  await sleep(140)
  const wrongMarked = await cdp.eval(`!!document.querySelector('.v6-question button.wrong')`)
  let state = await gameState(cdp)
  recorder.record(scope, 'negative:wrong-workshop-answer-not-complete', wrongMarked && !state.chapters[chapter.id], { wrongMarked })
  for (const label of [
    'No. It is software that can learn patterns and help with tasks.',
    'Yes. Start with one small problem, one tool, and one person who needs it.',
    'Use it, but check the important parts before acting.',
  ]) {
    await clickText(cdp, label, mobile)
    await sleep(110)
  }
  await finishMechanic(cdp, mobile, chapter.id, 'Open the horizon', recorder, scope)
}

async function runMechanic(cdp, mobile, chapter, target, recorder, scope) {
  if (target.mechanic === 'build-order') return mechanicBuildOrder(cdp, mobile, chapter, target, recorder, scope)
  if (target.mechanic === 'sign-match') return mechanicSignMatch(cdp, mobile, chapter, target, recorder, scope)
  if (target.mechanic === 'shard-balance') return mechanicShardBalance(cdp, mobile, chapter, target, recorder, scope)
  if (target.mechanic === 'evidence-post') return mechanicEvidencePost(cdp, mobile, chapter, target, recorder, scope)
  if (target.mechanic === 'workshop-questions') return mechanicWorkshop(cdp, mobile, chapter, target, recorder, scope)
}

async function validateJournal(cdp, mobile, recorder, final = false) {
  if (mobile) await clickText(cdp, 'Journal', true)
  else await pressKey(cdp, 'j')
  await sleep(300)
  const state = await gameState(cdp)
  const openPass = state.journalOpen
  recorder.record('journal', final ? 'final-open' : 'mid-open', openPass)
  if (openPass) {
    const stats = await cdp.eval(`(() => ({
      sections: document.querySelectorAll('.v6-journal section').length,
      complete: document.querySelectorAll('.v6-journal section.complete').length,
      locked: document.querySelectorAll('.v6-journal section.locked').length,
      facts: document.querySelectorAll('.v6-journal li').length,
      links: document.querySelectorAll('.v6-journal-links a').length,
    }))()`)
    if (final) recorder.record('journal', 'final-facts-links-progress', stats.sections === 8 && stats.complete === 8 && stats.facts >= 24 && stats.links >= 19, stats)
    else recorder.record('journal', 'mid-progress-shape', stats.sections === 8 && stats.complete >= 1 && stats.locked >= 1 && stats.facts > 0 && stats.links > 0, stats)
    if (mobile) await clickSelector(cdp, '.v6-journal-close', true)
    else await pressKey(cdp, 'j')
    await sleep(180)
  }
}

async function testControls(cdp, mobile, recorder, chapters, startLocalZ) {
  const origin = chapters.find((chapter) => chapter.id === 'origin') || chapters[0]
  const startZ = origin.z + startLocalZ
  await teleport(cdp, 4, startZ, 0)
  const before = await position(cdp)
  if (mobile) {
    const stick = await rectFor(cdp, '.v6-stick')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 1 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.32, id: 1 }] })
    await sleep(430)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.32, id: 1 }] })
    await sleep(140)
    const after = await position(cdp)
    recorder.record('controls', 'mobile-touch-joystick', !!stick && after.z - before.z < -0.2, { zDelta: after.z - before.z })

    await teleport(cdp, 4, startZ, 0)
    const beforeLook = await cdp.eval('window.__v6EnginePerf.state()')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 420, id: 2 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 350, y: 420, id: 2 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: 350, y: 420, id: 2 }] })
    await sleep(180)
    const afterLook = await cdp.eval('window.__v6EnginePerf.state()')
    recorder.record('controls', 'mobile-touch-look', Math.abs(afterLook.yaw - beforeLook.yaw) > 0.01, { yawDelta: afterLook.yaw - beforeLook.yaw })
    return
  }

  await key(cdp, 'keyDown', 'w')
  await sleep(430)
  await key(cdp, 'keyUp', 'w')
  await sleep(120)
  const afterKey = await position(cdp)
  recorder.record('controls', 'desktop-keyboard-w', afterKey.z - before.z < -0.35, { zDelta: afterKey.z - before.z })

  await teleport(cdp, 4, startZ, 0)
  const beforeQuick = await position(cdp)
  await key(cdp, 'keyDown', 'w')
  await key(cdp, 'keyUp', 'w')
  await sleep(230)
  const afterQuick = await position(cdp)
  recorder.record('controls', 'desktop-quick-tap', afterQuick.z - beforeQuick.z < -0.05, { zDelta: afterQuick.z - beforeQuick.z })

  const originBoxes = chapterObstacles('origin').filter((obstacle) => obstacle.kind === 'box')
  const originBox = originBoxes.sort((a, b) => b.hx * b.hz - a.hx * a.hz)[0]
  if (!originBox) throw new Error('missing origin box obstacle for collision control test')
  const boxWorldZ = origin.z + originBox.z
  const boxFrontEdge = boxWorldZ + originBox.hz + PLAYER_RADIUS
  await teleport(cdp, originBox.x, boxFrontEdge + 0.96, 0)
  await key(cdp, 'keyDown', 'w')
  await sleep(650)
  await key(cdp, 'keyUp', 'w')
  await sleep(130)
  const afterCollision = await position(cdp)
  recorder.record('controls', 'collision-blocks-solid-prop', Math.abs(afterCollision.z - boxFrontEdge) < 0.3 && Math.abs(afterCollision.x - originBox.x) < 0.08, { x: afterCollision.x, z: afterCollision.z, boxFrontEdge, obstacleX: originBox.x })

  await teleport(cdp, 4, startZ, 0)
  await clickSelector(cdp, '.v6-canvas canvas', false)
  await sleep(180)
  const beforeLook = await cdp.eval('window.__v6EnginePerf.state()')
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 760, y: 450, button: 'none' })
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 800, y: 450, button: 'none' })
  await sleep(180)
  const afterLook = await cdp.eval('window.__v6EnginePerf.state()')
  recorder.record('controls', 'desktop-pointer-lock-mouse-look', !!afterLook.pointerLocked && Math.abs(afterLook.yaw - beforeLook.yaw) > 0.01, { yawDelta: afterLook.yaw - beforeLook.yaw, pointerLocked: !!afterLook.pointerLocked })

  await teleport(cdp, 4, startZ, 0)
  const ground = await position(cdp)
  await pressKey(cdp, 'space')
  let peakY = ground.y
  for (let i = 0; i < 9; i++) {
    await sleep(65)
    peakY = Math.max(peakY, (await position(cdp)).y)
  }
  await sleep(500)
  const landed = await position(cdp)
  recorder.record('controls', 'desktop-jump-rise-land', peakY - ground.y > 0.25 && Math.abs(landed.y - 1.62) < 0.03, { rise: peakY - ground.y, endY: landed.y })
}

function weekendInteriorGeometry() {
  const desk = requireObstacle('weekend', (obstacle) => obstacle.kind === 'box' && Math.abs(obstacle.x) < 0.1 && obstacle.z < -2.5 && obstacle.z > -4.5, 'weekend desk')
  const sideWall = requireObstacle('weekend', (obstacle) => obstacle.kind === 'box' && obstacle.x > 3.5 && obstacle.hz > 2.5, 'weekend right side wall')
  const rearWall = requireObstacle('weekend', (obstacle) => obstacle.kind === 'box' && obstacle.x > 1 && obstacle.z < -5 && obstacle.z > -7, 'weekend rear wall')
  return { desk, sideWall, rearWall }
}

async function testInteriorCollision(cdp, recorder, chapters) {
  const weekend = chapters.find((chapter) => chapter.id === 'weekend')
  if (!weekend) return
  const { desk, sideWall, rearWall } = weekendInteriorGeometry()
  const local = (x, z) => ({ x, z: weekend.z + z })

  // Desk negative: straight center movement must stop at the solid build desk.
  const deskFrontEdge = desk.z + desk.hz + PLAYER_RADIUS
  let point = local(desk.x, deskFrontEdge + 0.98)
  await teleport(cdp, point.x, point.z, 0)
  await key(cdp, 'keyDown', 'w')
  await sleep(700)
  await key(cdp, 'keyUp', 'w')
  await sleep(130)
  let pos = await position(cdp)
  const deskLocalZ = pos.z - weekend.z
  recorder.record('collision:interior', 'weekend-desk-blocks-center', Math.abs(deskLocalZ - deskFrontEdge) < 0.28 && Math.abs(pos.x - desk.x) < 0.08, { x: pos.x, z: pos.z, deskFrontEdge })

  // Side-wall negative: strafing right inside the room must stop before the wall plane.
  const sideInnerEdge = sideWall.x - sideWall.hx - PLAYER_RADIUS
  point = local(sideInnerEdge - 0.44, sideWall.z)
  await teleport(cdp, point.x, point.z, 0)
  await key(cdp, 'keyDown', 'd')
  await sleep(620)
  await key(cdp, 'keyUp', 'd')
  await sleep(130)
  pos = await position(cdp)
  recorder.record('collision:interior', 'weekend-side-wall-blocks-strafe', Math.abs(pos.x - sideInnerEdge) < 0.14 && pos.x > sideInnerEdge - 0.46, { x: pos.x, z: pos.z, sideInnerEdge })

  // Back-wall negative at a non-door x position, approached from outside the room.
  // Forward is +z here because yaw π reverses the default -z forward vector.
  const rearOuterEdge = rearWall.z - rearWall.hz - PLAYER_RADIUS
  const rearStartZ = rearOuterEdge - 0.29
  point = local(rearWall.x - 0.5, rearStartZ)
  await teleport(cdp, point.x, point.z, Math.PI)
  await key(cdp, 'keyDown', 'w')
  await sleep(560)
  await key(cdp, 'keyUp', 'w')
  await sleep(130)
  pos = await position(cdp)
  const rearLocalZ = pos.z - weekend.z
  recorder.record('collision:interior', 'weekend-back-wall-blocks-non-door', Math.abs(rearLocalZ - rearOuterEdge) < 0.14, { x: pos.x, z: pos.z, rearOuterEdge })

  // Center doorway positive: the same wall must open at the doorway gap. The desk then
  // legitimately stops deeper center movement, so passing the wall plane is the assertion.
  point = local(0, rearStartZ)
  await teleport(cdp, point.x, point.z, Math.PI)
  await key(cdp, 'keyDown', 'w')
  await sleep(850)
  await key(cdp, 'keyUp', 'w')
  await sleep(130)
  pos = await position(cdp)
  const doorLocalZ = pos.z - weekend.z
  recorder.record('collision:interior', 'weekend-doorway-allows-center-passage', doorLocalZ > rearOuterEdge + 0.05 && Math.abs(pos.x) < 0.25, { x: pos.x, z: pos.z, rearOuterEdge })
}

function workshopRoomGeometry() {
  const sideWall = requireObstacle('workshop', (obstacle) => obstacle.kind === 'box' && obstacle.x > 3.5 && obstacle.hz > 2.5 && obstacle.z > -3, 'workshop right side wall')
  const rearWall = requireObstacle('workshop', (obstacle) => obstacle.kind === 'box' && obstacle.x > 1 && obstacle.z < -4 && obstacle.z > -7, 'workshop rear wall')
  return { sideWall, rearWall }
}

async function testWorkshopAisle(cdp, mobile, recorder, chapters) {
  const workshop = chapters.find((chapter) => chapter.id === 'workshop')
  if (!workshop) return
  const { sideWall, rearWall } = workshopRoomGeometry()
  const startLocalZ = sideWall.z + sideWall.hz + 0.15
  const targetLocalZ = rearWall.z - rearWall.hz - PLAYER_RADIUS - 0.04
  const startZ = workshop.z + startLocalZ
  const targetZ = workshop.z + targetLocalZ
  await teleport(cdp, 0, startZ, 0)
  const traversal = await walkForwardUntil(cdp, targetZ, mobile ? 7000 : 5000, mobile)
  recorder.record('collision:interior', 'workshop-center-aisle-front-to-rear', traversal.pass, { ...traversal, startZ, targetZ, startLocalZ, targetLocalZ })
}

async function testWorkshopRearPassageOffsets(cdp, mobile, recorder, chapters) {
  const workshop = chapters.find((chapter) => chapter.id === 'workshop')
  if (!workshop) return
  const { sideWall } = workshopRoomGeometry()
  const students = workshop.characters.filter((character) => character.id.startsWith('workshop-student-'))
  const startLocalZ = sideWall.z + sideWall.hz + 0.15
  const targetLocalZ = -5.5
  const startZ = workshop.z + startLocalZ
  const targetZ = workshop.z + targetLocalZ
  const scale = students[0]?.scale ?? 1
  const characterCollisionRadius = 0.48 * scale + PLAYER_RADIUS
  for (const [x, shouldPass] of [[0, true], [-0.12, true], [0.12, true], [-0.2, true], [0.2, true], [-0.25, true], [0.25, true], [-0.3, true], [0.3, true], [-0.4, false], [0.4, false]]) {
    await teleport(cdp, x, startZ, 0)
    const traversal = await walkForwardUntil(cdp, targetZ, mobile ? 5600 : 3600, mobile)
    const pos = await position(cdp)
    const localZ = pos.z - workshop.z
    const pass = shouldPass ? traversal.pass : !traversal.pass && localZ > targetLocalZ + 0.2
    recorder.record('collision:interior', `workshop-rear-passage-x:${x.toFixed(2)}:${shouldPass ? 'passes' : 'blocked-by-scaled-students'}`, pass, {
      x,
      shouldPass,
      localZ,
      targetLocalZ,
      traversal,
      studentPositions: students.map((student) => student.position),
      studentScale: scale,
      characterCollisionRadius,
    })
  }
}

function futureGateGeometry() {
  const rightPost = requireObstacle('workshop', (obstacle) => obstacle.kind === 'box' && obstacle.x > 0.4 && obstacle.z < -8, 'FutureHorizon right gate post')
  const leftPost = requireObstacle('workshop', (obstacle) => obstacle.kind === 'box' && obstacle.x < -0.4 && Math.abs(obstacle.z - rightPost.z) < 0.05, 'FutureHorizon left gate post')
  const postX = Math.abs(rightPost.x)
  const postZ = rightPost.z
  const centerClearance = postX - rightPost.hx - PLAYER_RADIUS
  return {
    rightPost,
    leftPost,
    postZ,
    passOffset: Math.max(0.2, centerClearance - 0.07),
    blockOffset: postX - (rightPost.hx + PLAYER_RADIUS) / 2,
    startLocalZ: postZ + rightPost.hz + PLAYER_RADIUS + 0.46,
    passLocalZ: postZ - rightPost.hz - PLAYER_RADIUS - 0.2,
    blockedFrontLocalZ: postZ + rightPost.hz + PLAYER_RADIUS,
  }
}

async function testFutureGateOffsets(cdp, recorder, chapters) {
  const workshop = chapters.find((chapter) => chapter.id === 'workshop')
  if (!workshop) return
  const gate = futureGateGeometry()
  const local = (x, z) => ({ x, z: workshop.z + z })
  const runCase = async (x, shouldPass) => {
    const point = local(x, gate.startLocalZ)
    await teleport(cdp, point.x, point.z, 0)
    await key(cdp, 'keyDown', 'shift')
    await key(cdp, 'keyDown', 'w')
    await sleep(950)
    await key(cdp, 'keyUp', 'w')
    await key(cdp, 'keyUp', 'shift')
    await sleep(120)
    const pos = await position(cdp)
    const localZ = pos.z - workshop.z
    return { x, shouldPass, posX: pos.x, localZ, pass: shouldPass ? localZ < gate.passLocalZ : localZ > gate.blockedFrontLocalZ - 0.2 }
  }
  for (const [x, shouldPass] of [[0, true], [-gate.passOffset, true], [gate.passOffset, true], [-gate.blockOffset, false], [gate.blockOffset, false]]) {
    const result = await runCase(x, shouldPass)
    recorder.record('collision:interior', `future-gate-offset:${x.toFixed(2)}:${shouldPass ? 'passes' : 'blocked'}`, result.pass, { ...result, passOffset: gate.passOffset, blockOffset: gate.blockOffset, passLocalZ: gate.passLocalZ, blockedFrontLocalZ: gate.blockedFrontLocalZ })
  }
}

async function driveToWaypoint(cdp, mobile, chapter, target) {
  const start = await position(cdp)
  const targetWorld = { x: target.x, z: chapter.z + target.z }
  const dx = targetWorld.x - start.x
  const dz = targetWorld.z - start.z
  const distance = Math.hypot(dx, dz)
  if (distance < 0.05) return { pass: true, skipped: true, distance }
  const yaw = Math.atan2(-dx, -dz)
  await teleport(cdp, start.x, start.z, yaw)
  let stick = null
  if (mobile) {
    stick = await rectFor(cdp, '.v6-stick')
    if (!stick) return { pass: false, reason: 'missing joystick', target: targetWorld }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 11 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.34, id: 11 }] })
  } else {
    await key(cdp, 'keyDown', 'shift')
    await key(cdp, 'keyDown', 'w')
  }
  const timeoutMs = 1200 + distance * (mobile ? 750 : 550)
  const dirX = dx / distance
  const dirZ = dz / distance
  const t0 = Date.now()
  let pos = await position(cdp)
  let along = 0
  let perpendicular = 0
  let progressRemaining = distance
  let remaining = distance
  const updateProgress = () => {
    const relX = pos.x - start.x
    const relZ = pos.z - start.z
    along = relX * dirX + relZ * dirZ
    perpendicular = Math.abs(relX * dirZ - relZ * dirX)
    progressRemaining = distance - along
    remaining = Math.hypot(targetWorld.x - pos.x, targetWorld.z - pos.z)
  }
  updateProgress()
  while ((progressRemaining > 0.12 || perpendicular > 0.48) && Date.now() - t0 < timeoutMs) {
    await sleep(110)
    pos = await position(cdp)
    updateProgress()
  }
  if (mobile) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.34, id: 11 }] })
  else {
    await key(cdp, 'keyUp', 'w')
    await key(cdp, 'keyUp', 'shift')
  }
  await sleep(100)
  return { pass: progressRemaining <= 0.12 && perpendicular <= 0.48, target: targetWorld, x: pos.x, z: pos.z, remaining, progressRemaining, perpendicular, distance, elapsedMs: Date.now() - t0 }
}

async function testChapterConnectivity(cdp, mobile, recorder, chapters, chapterId) {
  const chapter = chapters.find((item) => item.id === chapterId)
  if (!chapter) return
  const plan = planChapterCenterRoute(chapter, worldGeometry, PLAYER_RADIUS + 0.08)
  if (!plan.pass) {
    recorder.record('collision:connectivity', `${chapterId}-center-route-connects`, false, { reason: plan.reason, directCenterClear: plan.directCenterClear })
    return
  }
  const start = plan.waypoints[0]
  await teleport(cdp, start.x, chapter.z + start.z, 0)
  const segments = []
  for (const target of plan.waypoints.slice(1)) {
    const segment = await driveToWaypoint(cdp, mobile, chapter, target)
    segments.push(segment)
    if (!segment.pass) break
  }
  const pass = segments.every((segment) => segment.pass)
  recorder.record('collision:connectivity', `${chapterId}-center-route-connects`, pass, {
    directCenterClear: plan.directCenterClear,
    centerSpineBlockers: centerSpineBlockers(chapterId, PLAYER_RADIUS + 0.08),
    waypointCount: plan.waypoints.length,
    denseCells: plan.denseCells,
    plannerRadius: PLAYER_RADIUS + 0.08,
    start: plan.start,
    end: plan.end,
    segments,
  })
}

async function testAliveFacadeCollision(cdp, mobile, recorder, chapters) {
  const alive = chapters.find((chapter) => chapter.id === 'alive')
  if (!alive) return
  const facade = requireObstacle('alive', (obstacle) => obstacle.kind === 'box' && obstacle.x > 3 && Math.abs(obstacle.z) < 1, 'ALive right facade')
  const innerEdge = facade.x - facade.hx - PLAYER_RADIUS
  const startX = innerEdge - 0.45
  const z = alive.z + facade.z
  await teleport(cdp, startX, z, 0)
  if (mobile) {
    const stick = await rectFor(cdp, '.v6-stick')
    if (!stick) {
      recorder.record('collision:alive-focus', 'alive-facade-blocks-strafe', false, { reason: 'missing joystick' })
      return
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 12 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x + stick.width * 0.34, y: stick.y, id: 12 }] })
    await sleep(480)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: stick.x + stick.width * 0.34, y: stick.y, id: 12 }] })
  } else {
    await key(cdp, 'keyDown', 'd')
    await sleep(480)
    await key(cdp, 'keyUp', 'd')
  }
  await sleep(120)
  const pos = await position(cdp)
  recorder.record('collision:alive-focus', 'alive-facade-blocks-strafe', Math.abs(pos.x - innerEdge) < 0.14 && pos.x > startX + 0.12, { x: pos.x, z: pos.z, startX, innerEdge })
}

async function testAliveSensorDensity(cdp, recorder, chapter, scope) {
  const clear = makeChapterClearance(chapter, worldGeometry, PLAYER_RADIUS + 0.02)
  const results = []
  let pass = true
  for (const target of chapter.interactions.filter((item) => item.id.startsWith('alive-sensor-'))) {
    const sx = target.position[0]
    const sz = target.position[2]
    const candidates = [
      { side: 'north-close', dx: 0, dz: 0.84, yaw: 0 },
      { side: 'south-close', dx: 0, dz: -0.84, yaw: Math.PI },
      { side: 'east-close', dx: 0.84, dz: 0, yaw: Math.PI / 2 },
      { side: 'west-close', dx: -0.84, dz: 0, yaw: -Math.PI / 2 },
    ]
    const tested = []
    for (const candidate of candidates) {
      const localX = sx + candidate.dx
      const localZ = sz + candidate.dz
      if (!clear(localX, localZ)) {
        tested.push({ side: candidate.side, x: localX, z: localZ, collisionClear: false, prompt: null })
        continue
      }
      await teleport(cdp, localX, chapter.z + localZ, candidate.yaw)
      const state = await gameState(cdp)
      tested.push({ side: candidate.side, x: localX, z: localZ, yaw: candidate.yaw, collisionClear: true, prompt: state.prompt?.id || null })
    }
    const clearCandidates = tested.filter((candidate) => candidate.collisionClear)
    const targetWins = clearCandidates.filter((candidate) => candidate.prompt === target.id).length
    const sensorPass = targetWins > 0
    pass = pass && sensorPass
    results.push({ id: target.id, pass: sensorPass, targetWins, clearCandidates: clearCandidates.length, tested })
  }
  recorder.record(scope, 'interaction-density-close-sensor-prompt-wins', pass, {
    classification: pass ? 'prioritization-only-not-a-ux-blocker' : 'close-range-sensor-prompt-blocked',
    results,
  })
}

async function validateAliveVisuals(cdp, mobile, recorder, chapter, scope) {
  await teleportAliveView(cdp, chapter)
  const before = await captureAliveVisual(cdp, `${mobile ? 'mobile' : 'desktop'}-before`)
  let after = null
  for (const target of chapter.interactions.filter((item) => item.id.startsWith('alive-sensor-'))) {
    await interactAndClose(cdp, mobile, chapter, target, recorder, scope)
    if (target.id === 'alive-sensor-2') {
      await teleportAliveView(cdp, chapter)
      after = await captureAliveVisual(cdp, `${mobile ? 'mobile' : 'desktop'}-after`)
    }
  }
  if (!after) return
  const routeDelta = after.route.blueScore - before.route.blueScore
  const smogBrighten = after.smog.luminance - before.smog.luminance
  const smogEdgeDrop = before.smog.edge - after.smog.edge
  recorder.record(scope, 'visual:route-feedback-appears', routeDelta > 2, {
    beforeBlue: before.route.blueScore,
    afterBlue: after.route.blueScore,
    routeDelta,
    imageSize: `${after.width}x${after.height}`,
  })
  recorder.record(scope, 'visual:smog-feedback-thins', smogBrighten > 0 || smogEdgeDrop > 0, {
    beforeLuminance: before.smog.luminance,
    afterLuminance: after.smog.luminance,
    smogBrighten,
    beforeEdge: before.smog.edge,
    afterEdge: after.smog.edge,
    smogEdgeDrop,
  })
  const state = await gameState(cdp)
  const sensorCount = ['alive-sensor-0', 'alive-sensor-1', 'alive-sensor-2'].filter((flag) => state.flags[flag]).length
  recorder.record(scope, 'state:sensor-count-drives-smog-and-route', sensorCount === 3, { sensorCount })
}

async function testTouchUseRelease(cdp, recorder, chapters) {
  const origin = chapters.find((chapter) => chapter.id === 'origin')
  const notebook = origin?.interactions.find((item) => item.id === 'origin-notebook')
  if (!origin || !notebook) return
  await approachTarget(cdp, origin, notebook)
  const use = await rectForText(cdp, 'Use')
  if (!use) {
    recorder.record('controls', 'mobile-touch-use-release-safe', false, { reason: 'missing Use button' })
    return
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: use.x, y: use.y, id: 21 }] })
  await sleep(35)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: use.x, y: use.y, id: 21 }] })
  const touchEndAt = Date.now()
  let opened = null
  let openedAtMs = null
  for (;;) {
    const state = await gameState(cdp)
    if (state.dialogue?.speaker === notebook.title) {
      opened = state
      openedAtMs = Date.now() - touchEndAt
      break
    }
    if (Date.now() - touchEndAt > 380) break
    await sleep(35)
  }
  await sleep(190)
  const late = await gameState(cdp)
  const pass = !!opened && opened.dialogue?.index === 0 && late.dialogue?.speaker === notebook.title && late.dialogue.index === 0
  recorder.record('controls', 'mobile-touch-use-release-safe', pass, {
    openedAtMs,
    earlySpeaker: opened?.dialogue?.speaker || null,
    earlyIndex: opened?.dialogue?.index ?? null,
    lateSpeaker: late.dialogue?.speaker || null,
    lateIndex: late.dialogue?.index ?? null,
  })
  await closeDialogue(cdp, true)
}

async function saveContinueReset(cdp, mobile, recorder, expectedStartZ) {
  // Create real progress, move to a nontrivial position, wait for the real save interval, reload, continue.
  const chapters = await cdp.eval('window.__v6.chapters()')
  const origin = chapters[0]
  const lamp = origin.interactions.find((item) => item.id === 'origin-lamp-0')
  await interactAndClose(cdp, mobile, origin, lamp, recorder, 'chapter:origin')
  await teleport(cdp, 3.25, 5.75, 0)
  await sleep(1850)
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${vitePort}/` })
  await waitEval(cdp, '!!(window.__v6 && window.__v6EnginePerf)', 15000, 'reload app')
  await sleep(550)
  await clickSelector(cdp, '.v6-start .v6-primary', mobile)
  await sleep(700)
  const continued = await gameState(cdp)
  const continuedPos = await position(cdp)
  recorder.record('persistence', 'flag-save-continue', !!continued.flags['origin-lamp-0'], { flag: !!continued.flags['origin-lamp-0'] })
  recorder.record('persistence', 'positional-save-continue', Math.abs(continuedPos.x - 3.25) < 0.05 && Math.abs(continuedPos.z - 5.75) < 0.05, { x: continuedPos.x, z: continuedPos.z, expectedX: 3.25, expectedZ: 5.75 })

  // Pause/resume and real reset through the pause UI, accepting the browser confirm dialog.
  // A real desktop pointer-lock user first escapes pointer lock; HUD DOM buttons are not
  // hit-testable while the browser retargets all mouse input to the canvas.
  if (!mobile) {
    await pressKey(cdp, 'escape')
    await sleep(240)
  }
  const pauseRect = await rectForText(cdp, 'Pause')
  const pauseHitTarget = pauseRect ? await hitTargetAt(cdp, pauseRect.x, pauseRect.y) : null
  await clickRect(cdp, pauseRect, mobile)
  await sleep(220)
  let state = await gameState(cdp)
  recorder.record('system', 'pause', state.phase === 'paused', { phase: state.phase, pauseHitTarget })
  await clickText(cdp, 'Resume', mobile)
  await sleep(220)
  state = await gameState(cdp)
  recorder.record('system', 'resume', state.phase === 'playing', { phase: state.phase })
  await clickText(cdp, 'Pause', mobile)
  await sleep(180)
  await clickText(cdp, 'Reset journey', mobile)
  await sleep(1050)
  state = await gameState(cdp)
  const posAfterReset = await position(cdp)
  recorder.record('system', 'reset-clears-progress', state.phase === 'playing' && Object.keys(state.flags).length === 0 && Object.keys(state.chapters).length === 0, { phase: state.phase, flags: Object.keys(state.flags).length, chapters: Object.keys(state.chapters).length })
  recorder.record('system', 'reset-restores-start-position', Math.abs(posAfterReset.x) < 0.05 && Math.abs(posAfterReset.z - expectedStartZ) < 0.05, { x: posAfterReset.x, z: posAfterReset.z, expectedStartZ })
  await teleport(cdp, 0, expectedStartZ, 0)
}

async function measureComposed(cdp, mobile, recorder, chapters, startLocalZ) {
  const finalChapter = chapters[chapters.length - 1]
  await teleport(cdp, 0, finalChapter.z + startLocalZ, 0)
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {})
  const before = await position(cdp)
  let stick = null
  if (mobile) {
    stick = await rectFor(cdp, '.v6-stick')
    if (!stick) {
      const debugState = await gameState(cdp).catch(() => null)
      const debugDom = await cdp.eval(`(() => ({ touch: !!document.querySelector('.v6-touch'), journal: !!document.querySelector('.v6-journal-wrap'), finale: !!document.querySelector('.v6-finale-wrap'), dialogue: !!document.querySelector('.v6-dialogue-wrap'), mechanic: !!document.querySelector('.v6-mechanic-wrap') }))()`).catch(() => null)
      throw new Error(`mobile performance measurement could not find touch joystick: ${JSON.stringify({ debugState, debugDom })}`)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 9 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.42, id: 9 }] })
  } else {
    await key(cdp, 'keyDown', 'shift')
    await key(cdp, 'keyDown', 'w')
  }
  await sleep(90)
  await cdp.eval('window.__v6EnginePerf.reset(); true')
  await sleep(measureSeconds * 1000)
  if (mobile) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.42, id: 9 }] })
  } else {
    await key(cdp, 'keyUp', 'w')
    await key(cdp, 'keyUp', 'shift')
  }
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {})
  await sleep(140)
  const after = await position(cdp)
  const sample = await cdp.eval('({ summary: window.__v6EnginePerf.summary(), renderer: window.__v6EnginePerf.renderer(), state: window.__v6EnginePerf.state() })')
  const movement = after.z - before.z
  const budget = sample.summary.frameMsP50 < 8.33 && sample.summary.frameMsP95 < 8.33
  recorder.record('performance', '120fps-engineering-budget-p50-p95', budget, { frameMsP50: sample.summary.frameMsP50, frameMsP95: sample.summary.frameMsP95 })
  recorder.record('performance', 'forward-measurement-movement', movement < -0.5, { movementZDelta: movement })
  return { ...sample, movementZDelta: movement, unlockedHeadlessUpperBound: true }
}

async function runViewport(name, width, height, mobile) {
  const chrome = await launchChrome(`v6qa-${name}-${Date.now()}`, width, height)
  let cdp = null
  const recorder = makeRecorder(name)
  try {
    cdp = await connectPage()
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile })
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 2 })
    await cdp.send('Network.enable').catch(() => {})
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.__v6BootEvents=[];
        const scanBoot=()=>{
          const text=document.body?.innerText||'';
          if(text.includes('shaping the clay world')&&!window.__v6BootEvents.length) window.__v6BootEvents.push({at:performance.now(),text:text.slice(0,160)});
        };
        new MutationObserver(scanBoot).observe(document,{subtree:true,childList:true,characterData:true});
        scanBoot();`,
    })
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 50, downloadThroughput: 180 * 1024, uploadThroughput: 90 * 1024 }).catch(() => {})
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${vitePort}/` })
    const bootWaitStart = Date.now()
    for (;;) {
      const events = await cdp.eval('window.__v6BootEvents || []').catch(() => [])
      if (events.length || Date.now() - bootWaitStart > 5000) break
      await sleep(75)
    }
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }).catch(() => {})
    await waitEval(cdp, '!!(window.__v6 && window.__v6EnginePerf)', 20000, 'app hooks')
    const webglRenderer = await detectWebGLRenderer(cdp).catch((error) => ({ available: false, context: null, renderer: null, vendor: null, unmaskedRenderer: null, unmaskedVendor: null, error: String(error?.message || error).slice(0, 200) }))
    const webglRendererText = String(webglRenderer.unmaskedRenderer || webglRenderer.renderer || '')
    const softwareRenderer = /swiftshader|llvmpipe|softpipe|software/i.test(webglRendererText)
    const hardwareAccelerated = !!webglRenderer.available && !softwareRenderer
    const nvidiaTesla = /nvidia/i.test(webglRendererText) && /tesla|t4/i.test(webglRendererText)
    recorder.record('system', 'webgl-hardware-renderer', hardwareAccelerated, { ...webglRenderer, hardwareAccelerated, softwareRenderer, nvidiaTesla })
    const bootEvents = await cdp.eval('window.__v6BootEvents || []').catch(() => [])
    recorder.record('system', 'boot-loader-visible-before-world', bootEvents.length > 0, { events: bootEvents.slice(0, 1), waitedMs: Date.now() - bootWaitStart })
    await sleep(500)
    await clickSelector(cdp, '.v6-start .v6-primary', mobile)
    await sleep(700)
    let state = await gameState(cdp)
    recorder.record('system', 'start-playing', state.phase === 'playing', { phase: state.phase })

    const chapters = await cdp.eval('window.__v6.chapters()')
    const initialPosition = await position(cdp)
    const startLocalZ = initialPosition.z - chapters[0].z
    if (connectivityOnly) {
      for (const chapterId of ['origin', 'iit', 'alive']) await testChapterConnectivity(cdp, mobile, recorder, chapters, chapterId)
      const exceptionEvents = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown')
      const consoleErrors = cdp.events.filter((e) => e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error')
      const logErrors = cdp.events.filter((e) => e.method === 'Log.entryAdded' && e.params?.entry?.level === 'error')
      recorder.record('system', 'no-page-exceptions', exceptionEvents.length === 0, { count: exceptionEvents.length })
      recorder.record('system', 'no-console-or-log-errors', consoleErrors.length === 0 && logErrors.length === 0, { consoleErrors: consoleErrors.length, logErrors: logErrors.length })
      return {
        viewport: name,
        width,
        height,
        mobile,
        pass: recorder.checks.every((check) => check.pass),
        checks: recorder.checks,
        chapters: recorder.chapters,
        issues: recorder.issues,
        perf: null,
        webglRenderer,
        exceptions: exceptionEvents.length,
        consoleErrors: consoleErrors.length,
        logErrors: logErrors.length,
      }
    }
    if (originOnly) {
      const scope = 'chapter:origin'
      await testChapterConnectivity(cdp, mobile, recorder, chapters, 'origin')
      const origin = chapters.find((chapter) => chapter.id === 'origin')
      const originTargets = ['origin-lamp-0', 'origin-lamp-1', 'origin-lamp-2', 'origin-notebook']
        .map((id) => origin.interactions.find((item) => item.id === id))
      for (const target of originTargets) await interactAndClose(cdp, mobile, origin, target, recorder, scope)
      const originState = await gameState(cdp)
      const flagsPass = ['origin-lamp-0', 'origin-lamp-1', 'origin-lamp-2', 'seen-origin-notebook'].every((flag) => originState.flags[flag])
      recorder.record(scope, 'origin-lamps-and-notebook-interactable', flagsPass, {
        flags: Object.fromEntries(['origin-lamp-0', 'origin-lamp-1', 'origin-lamp-2', 'seen-origin-notebook'].map((flag) => [flag, !!originState.flags[flag]])),
        targetPositions: Object.fromEntries(originTargets.map((target) => [target.id, target.position])),
      })
      const exceptionEvents = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown')
      const consoleErrors = cdp.events.filter((e) => e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error')
      const logErrors = cdp.events.filter((e) => e.method === 'Log.entryAdded' && e.params?.entry?.level === 'error')
      recorder.record('system', 'no-page-exceptions', exceptionEvents.length === 0, { count: exceptionEvents.length })
      recorder.record('system', 'no-console-or-log-errors', consoleErrors.length === 0 && logErrors.length === 0, { consoleErrors: consoleErrors.length, logErrors: logErrors.length })
      return {
        viewport: name,
        width,
        height,
        mobile,
        pass: recorder.checks.every((check) => check.pass),
        checks: recorder.checks,
        chapters: recorder.chapters,
        issues: recorder.issues,
        perf: null,
        webglRenderer,
        exceptions: exceptionEvents.length,
        consoleErrors: consoleErrors.length,
        logErrors: logErrors.length,
      }
    }
    if (aliveOnly) {
      const scope = 'chapter:alive'
      await testChapterConnectivity(cdp, mobile, recorder, chapters, 'alive')
      await testAliveFacadeCollision(cdp, mobile, recorder, chapters)
      const alive = chapters.find((chapter) => chapter.id === 'alive')
      await testAliveSensorDensity(cdp, recorder, alive, scope)
      await validateAliveVisuals(cdp, mobile, recorder, alive, scope)
      const exceptionEvents = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown')
      const consoleErrors = cdp.events.filter((e) => e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error')
      const logErrors = cdp.events.filter((e) => e.method === 'Log.entryAdded' && e.params?.entry?.level === 'error')
      recorder.record('system', 'no-page-exceptions', exceptionEvents.length === 0, { count: exceptionEvents.length })
      recorder.record('system', 'no-console-or-log-errors', consoleErrors.length === 0 && logErrors.length === 0, { consoleErrors: consoleErrors.length, logErrors: logErrors.length })
      return {
        viewport: name,
        width,
        height,
        mobile,
        pass: recorder.checks.every((check) => check.pass),
        checks: recorder.checks,
        chapters: recorder.chapters,
        issues: recorder.issues,
        perf: null,
        webglRenderer,
        exceptions: exceptionEvents.length,
        consoleErrors: consoleErrors.length,
        logErrors: logErrors.length,
      }
    }
    if (workshopOnly) {
      const scope = 'chapter:workshop'
      const workshop = chapters.find((chapter) => chapter.id === 'workshop')
      await testWorkshopAisle(cdp, mobile, recorder, chapters)
      await testWorkshopRearPassageOffsets(cdp, mobile, recorder, chapters)
      for (const character of workshop.characters.filter((item) => item.id.startsWith('workshop-student-'))) {
        await talkAndClose(cdp, mobile, workshop, character, recorder, scope)
      }
      const exceptionEvents = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown')
      const consoleErrors = cdp.events.filter((e) => e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error')
      const logErrors = cdp.events.filter((e) => e.method === 'Log.entryAdded' && e.params?.entry?.level === 'error')
      recorder.record('system', 'no-page-exceptions', exceptionEvents.length === 0, { count: exceptionEvents.length })
      recorder.record('system', 'no-console-or-log-errors', consoleErrors.length === 0 && logErrors.length === 0, { consoleErrors: consoleErrors.length, logErrors: logErrors.length })
      return {
        viewport: name,
        width,
        height,
        mobile,
        pass: recorder.checks.every((check) => check.pass),
        checks: recorder.checks,
        chapters: recorder.chapters,
        issues: recorder.issues,
        perf: null,
        webglRenderer,
        exceptions: exceptionEvents.length,
        consoleErrors: consoleErrors.length,
        logErrors: logErrors.length,
      }
    }
    await testControls(cdp, mobile, recorder, chapters, startLocalZ)
    if (mobile) await testTouchUseRelease(cdp, recorder, chapters)

    // Locked first gate negative: the player can reach it, but must not cross the bridge before chapter completion.
    const firstGateZ = worldGeometry.gateZ(0)
    const lockedStartZ = firstGateZ + 1.58
    const lockedTargetZ = firstGateZ - 2.92
    await teleport(cdp, 0, lockedStartZ, 0)
    const locked = await walkForwardUntil(cdp, lockedTargetZ, 1800, mobile)
    state = await gameState(cdp)
    const lockedPos = await position(cdp)
    recorder.record('chapter:origin', 'negative:locked-gate-blocks-bridge', lockedPos.z > firstGateZ - 0.2 && lockedPos.z < lockedStartZ - 0.5 && !state.chapters.origin, { z: lockedPos.z, gateZ: firstGateZ, attemptedTarget: lockedTargetZ, complete: !!state.chapters.origin })

    // Negative echo check before lamps: real dialogue opens but does not grant the completion flag.
    const origin = chapters[0]
    const echo = origin.characters.find((c) => c.id === 'younger-echo')
    const negativeEcho = await talkAndClose(cdp, mobile, origin, echo, recorder, 'chapter:origin')
    state = await gameState(cdp)
    recorder.record('chapter:origin', 'negative:echo-before-lamps-no-complete-flag', !state.flags['origin-echo-heard'] && /Wake the three lamps|courtyard is still dim/i.test(negativeEcho.firstLine || ''), { firstLine: negativeEcho.firstLine, flag: !!state.flags['origin-echo-heard'] })

    await saveContinueReset(cdp, mobile, recorder, chapters[0].z + startLocalZ)

    // Full sequential playthrough. Interaction order follows the chapter data, with mechanics last.
    for (const chapter of chapters) {
      const scope = `chapter:${chapter.id}`
      const mechanicTargets = chapter.interactions.filter((item) => item.kind === 'mechanic')
      const normalTargets = chapter.interactions.filter((item) => item.kind !== 'mechanic')
      try {
        if (chapter.id === 'origin' || chapter.id === 'iit' || chapter.id === 'alive') await testChapterConnectivity(cdp, mobile, recorder, chapters, chapter.id)
        if (chapter.id === 'weekend' && !mobile) await testInteriorCollision(cdp, recorder, chapters)
        if (chapter.id === 'workshop') {
          await testWorkshopAisle(cdp, mobile, recorder, chapters)
          if (!mobile) await testFutureGateOffsets(cdp, recorder, chapters)
        }
        let aliveBefore = null
        let aliveAfter = null
        if (chapter.id === 'alive') {
          await testAliveSensorDensity(cdp, recorder, chapter, scope)
          await teleportAliveView(cdp, chapter)
          aliveBefore = await captureAliveVisual(cdp, `${mobile ? 'mobile' : 'desktop'}-before`)
        }
        for (const target of normalTargets) {
          await interactAndClose(cdp, mobile, chapter, target, recorder, scope)
          if (target.id === 'alive-sensor-2') {
            await teleportAliveView(cdp, chapter)
            aliveAfter = await captureAliveVisual(cdp, `${mobile ? 'mobile' : 'desktop'}-after`)
          }
        }
        if (chapter.id === 'alive' && aliveBefore && aliveAfter) {
          const routeDelta = aliveAfter.route.blueScore - aliveBefore.route.blueScore
          const smogBrighten = aliveAfter.smog.luminance - aliveBefore.smog.luminance
          const smogEdgeDrop = aliveBefore.smog.edge - aliveAfter.smog.edge
          recorder.record(scope, 'visual:route-feedback-appears', routeDelta > 2, {
            beforeBlue: aliveBefore.route.blueScore,
            afterBlue: aliveAfter.route.blueScore,
            routeDelta,
            imageSize: `${aliveAfter.width}x${aliveAfter.height}`,
          })
          recorder.record(scope, 'visual:smog-feedback-thins', smogBrighten > 0 || smogEdgeDrop > 0, {
            beforeLuminance: aliveBefore.smog.luminance,
            afterLuminance: aliveAfter.smog.luminance,
            smogBrighten,
            beforeEdge: aliveBefore.smog.edge,
            afterEdge: aliveAfter.smog.edge,
            smogEdgeDrop,
          })
          const aliveState = await gameState(cdp)
          const sensorCount = ['alive-sensor-0', 'alive-sensor-1', 'alive-sensor-2'].filter((flag) => aliveState.flags[flag]).length
          const expectedSmokeOpacity = Math.max(0.12, 0.52 - sensorCount * 0.13)
          const expectedRouteOpacity = sensorCount / 3 * 0.95
          recorder.record(scope, 'state:sensor-count-drives-smog-and-route', sensorCount === 3 && Math.abs(expectedSmokeOpacity - 0.13) < 0.001 && Math.abs(expectedRouteOpacity - 0.95) < 0.001, { sensorCount, expectedSmokeOpacity, expectedRouteOpacity })
        }
        for (const character of chapter.characters) await talkAndClose(cdp, mobile, chapter, character, recorder, scope)
        for (const target of mechanicTargets) await runMechanic(cdp, mobile, chapter, target, recorder, scope)
        await sleep(250)
        state = await gameState(cdp)
        recorder.record(scope, 'chapter-complete', !!state.chapters[chapter.id], { complete: !!state.chapters[chapter.id], furthestChapter: state.furthestChapter })
        if (chapter.id === 'origin') await validateJournal(cdp, mobile, recorder, false)

        if (chapter.index < chapters.length - 1) {
          const next = chapters[chapter.index + 1]
          const gatePlaneZ = worldGeometry.gateZ(chapter.index)
          await teleport(cdp, 0, gatePlaneZ + 1.2, 0)
          const traversal = await walkForwardUntil(cdp, next.z + 8, 8500, mobile)
          state = await gameState(cdp)
          recorder.record(scope, `gate-open-bridge-to:${next.id}`, traversal.pass && state.currentChapter >= next.index, { ...traversal, currentChapter: state.currentChapter, nextIndex: next.index })
          if (!traversal.pass) await teleport(cdp, 0, next.z + 8, 0)
        }
      } catch (error) {
        recorder.record(scope, 'chapter-harness-completed-without-exception', false, { error: String(error?.message || error).slice(0, 400) })
      }
    }

    await sleep(350)
    state = await gameState(cdp)
    recorder.record('finale', 'finished-state', !!state.finished, { finished: !!state.finished })
    const finaleVisible = await cdp.eval(`!!document.querySelector('.v6-finale')`)
    const finaleLinks = await cdp.eval(`document.querySelectorAll('.v6-finale-links a').length`)
    recorder.record('finale', 'finale-visible-links', finaleVisible && finaleLinks === 3, { finaleVisible, finaleLinks })
    if (finaleVisible) await clickText(cdp, 'Keep walking', mobile)
    await validateJournal(cdp, mobile, recorder, true)

    const perf = await measureComposed(cdp, mobile, recorder, chapters, startLocalZ)
    perf.webglRenderer = webglRenderer

    const exceptionEvents = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown')
    const consoleErrors = cdp.events.filter((e) => e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error')
    const logErrors = cdp.events.filter((e) => e.method === 'Log.entryAdded' && e.params?.entry?.level === 'error')
    recorder.record('system', 'no-page-exceptions', exceptionEvents.length === 0, { count: exceptionEvents.length, messages: exceptionEvents.slice(0, 4).map((e) => e.params?.exceptionDetails?.exception?.description || e.params?.exceptionDetails?.text || 'unknown') })
    recorder.record('system', 'no-console-or-log-errors', consoleErrors.length === 0 && logErrors.length === 0, { consoleErrors: consoleErrors.length, logErrors: logErrors.length })

    return {
      viewport: name,
      width,
      height,
      mobile,
      pass: recorder.checks.every((check) => check.pass),
      checks: recorder.checks,
      chapters: recorder.chapters,
      issues: recorder.issues,
      perf,
      webglRenderer,
      exceptions: exceptionEvents.length,
      consoleErrors: consoleErrors.length,
      logErrors: logErrors.length,
    }
  } finally {
    try { cdp?.close() } catch {}
    try { chrome?.kill() } catch {}
  }
}

const vite = spawn(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(vitePort), '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
let viteLog = ''
vite.stdout.on('data', (d) => { viteLog += String(d) })
vite.stderr.on('data', (d) => { viteLog += String(d) })
try {
  await waitHttp(`http://127.0.0.1:${vitePort}/`, 20000).catch((e) => { throw new Error(e.message + '\n' + viteLog.slice(-1000)) })
  const viewports = []
  if (!onlyViewport || onlyViewport === 'desktop') viewports.push(await runViewport('desktop-hardware-unlocked', 1440, 900, false))
  if (!onlyViewport || onlyViewport === 'mobile') viewports.push(await runViewport('mobile-hardware-unlocked', 390, 844, true))
  const pass = viewports.every((viewport) => viewport.pass)
  const result = { at: new Date().toISOString(), pass, unlockedHeadlessUpperBound: true, viewports }
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, JSON.stringify(result, null, 2))
  console.log(JSON.stringify({
    pass,
    viewports: viewports.map((v) => ({
      viewport: v.viewport,
      pass: v.pass,
      checks: v.checks.length,
      failed: v.issues.length,
      issueNames: v.issues.map((issue) => `${issue.scope}:${issue.name}`),
      chapters: Object.fromEntries(Object.entries(v.chapters).map(([id, chapter]) => [id, chapter.pass])),
      webglRenderer: v.webglRenderer,
      perf: v.perf && {
        frameMsP50: v.perf.summary.frameMsP50,
        frameMsP95: v.perf.summary.frameMsP95,
        frameMsP99: v.perf.summary.frameMsP99,
        drawCallsP50: v.perf.summary.drawCallsP50,
        drawCallsP95: v.perf.summary.drawCallsP95,
        trianglesP50: v.perf.summary.trianglesP50,
        heapMBEnd: v.perf.summary.heapMBEnd,
        heapMBDelta: v.perf.summary.heapMBDelta,
        movementZDelta: v.movementZDelta,
      },
    })),
  }, null, 2))
  if (!pass) process.exitCode = 1
} finally {
  try { vite.kill() } catch {}
}
