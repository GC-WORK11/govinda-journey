#!/usr/bin/env node
// Production real-user QA for the live V6 deployment. This harness never calls
// game-state mutators or teleport: navigation uses real keyboard/mouse/touch input.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadWorldGeometry } from './worldGeometry.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const cliArgs = process.argv.slice(2)
let outPath = '/tmp/v6-production-qa.json'
let cliViewport = 'both'
let finaleAction = 'keep-walking'
let url = process.env.V6_PRODUCTION_URL || 'https://govinda-journey.vercel.app'
for (const arg of cliArgs) {
  if (arg.startsWith('--out=')) outPath = arg.slice('--out='.length)
  else if (arg.startsWith('--mode=')) cliViewport = arg.slice('--mode='.length)
  else if (arg.startsWith('--url=')) url = arg.slice('--url='.length)
  else if (arg.startsWith('--finale-action=')) finaleAction = arg.slice('--finale-action='.length)
}
const baseDebugPort = Number(process.env.V6_CDP_PORT || 9330)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const worldGeometry = await loadWorldGeometry(root)
const PLAYER_RADIUS = 0.38

function nowIso() { return new Date().toISOString() }

function makeRecorder(viewport) {
  const checks = []
  return {
    viewport,
    checks,
    record(scope, name, pass, details = {}) {
      const check = { viewport, scope, name, pass: !!pass, details, at: nowIso() }
      checks.push(check)
      console.error(`[${viewport}] ${pass ? 'PASS' : 'FAIL'} ${scope}:${name}`)
    },
    summary() {
      return { total: checks.length, passed: checks.filter((check) => check.pass).length, failed: checks.filter((check) => !check.pass).length }
    },
  }
}

async function waitHttp(target, timeoutMs = 20000) {
  const t0 = Date.now()
  for (;;) {
    try { const r = await fetch(target); if (r.ok) return true } catch {}
    if (Date.now() - t0 > timeoutMs) throw new Error(`timed out waiting for ${target}`)
    await sleep(250)
  }
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl)
    this.id = 0
    this.pending = new Map()
    this.consoleErrors = []
    this.pageErrors = []
    this.dialogs = []
    this.networkRequests = []
    this.opened = new Promise((resolvePromise, reject) => {
      this.ws.onopen = resolvePromise
      this.ws.onerror = reject
    })
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && this.pending.has(msg.id)) {
        const pending = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) pending.reject(new Error(msg.error.message)); else pending.resolve(msg.result)
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const details = msg.params?.exceptionDetails
        this.pageErrors.push(details?.exception?.description || details?.exception?.value || details?.text || 'exception')
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        this.consoleErrors.push((msg.params.args || []).map((arg) => arg.value ?? arg.description ?? '').join(' '))
      } else if (msg.method === 'Network.requestWillBeSent') {
        this.networkRequests.push({
          requestId: msg.params.requestId,
          url: msg.params.request?.url || '',
          type: msg.params.type || null,
          timestamp: msg.params.timestamp,
          wallTime: msg.params.wallTime,
          initiatorType: msg.params.initiator?.type || null,
        })
      } else if (msg.method === 'Page.javascriptDialogOpening') {
        this.dialogs.push({ type: msg.params.type, message: msg.params.message })
        this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {})
      }
    }
  }
  async send(method, params = {}) {
    await this.opened
    const id = ++this.id
    const promise = new Promise((resolvePromise, reject) => this.pending.set(id, { resolve: resolvePromise, reject }))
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

async function launchChrome(profile, width, height, debugPort) {
  rmSync(profile, { recursive: true, force: true })
  mkdirSync(profile, { recursive: true })
  const chrome = spawn('google-chrome', [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-angle=gl-egl',
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    '--window-size=' + width + ',' + height,
    '--remote-debugging-port=' + debugPort,
    '--user-data-dir=' + profile,
    'about:blank',
  ], { stdio: 'ignore' })
  await waitHttp(`http://127.0.0.1:${debugPort}/json/version`, 25000)
  return chrome
}

async function stopChrome(chrome, profile) {
  if (chrome.exitCode === null) {
    try { chrome.kill('SIGTERM') } catch {}
    await Promise.race([
      new Promise((resolvePromise) => chrome.once('exit', resolvePromise)),
      sleep(1600),
    ])
  }
  if (chrome.exitCode === null) {
    try { chrome.kill('SIGKILL') } catch {}
    await Promise.race([
      new Promise((resolvePromise) => chrome.once('exit', resolvePromise)),
      sleep(800),
    ])
  }
  rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 })
}

async function connectPage(debugPort) {
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()
  const page = targets.find((target) => target.type === 'page')
  if (!page) throw new Error('no CDP page target')
  const cdp = new CDP(page.webSocketDebuggerUrl)
  await cdp.opened
  await cdp.send('Runtime.enable')
  await cdp.send('Page.enable')
  await cdp.send('Network.enable')
  return cdp
}

function bootNetworkFacts(requests) {
  const assetRequests = requests.filter((request) => request.url.includes('/assets/')).sort((a, b) => a.timestamp - b.timestamp)
  const v6 = assetRequests.find((request) => /\/assets\/V6App-[^/]+\.js(?:\?|$)/.test(request.url))
  const three = assetRequests.find((request) => /\/assets\/three-[^/]+\.js(?:\?|$)/.test(request.url))
  const studentGlb = requests.filter((request) => request.url.includes('student.glb'))
  const startDeltaMs = v6 && three ? Math.abs(v6.timestamp - three.timestamp) * 1000 : null
  return {
    studentGlbCount: studentGlb.length,
    studentGlbUrls: studentGlb.map((request) => request.url).slice(0, 4),
    v6Request: v6 ? { url: v6.url, timestamp: v6.timestamp, type: v6.type, initiatorType: v6.initiatorType } : null,
    threeRequest: three ? { url: three.url, timestamp: three.timestamp, type: three.type, initiatorType: three.initiatorType } : null,
    startDeltaMs,
    firstAssetRequests: assetRequests.slice(0, 10).map((request) => ({ url: request.url, timestamp: request.timestamp, type: request.type, initiatorType: request.initiatorType })),
  }
}

function keyInfo(key) {
  const table = {
    w: { code: 'KeyW', key: 'w', vk: 87 },
    a: { code: 'KeyA', key: 'a', vk: 65 },
    s: { code: 'KeyS', key: 's', vk: 83 },
    d: { code: 'KeyD', key: 'd', vk: 68 },
    e: { code: 'KeyE', key: 'e', vk: 69 },
    j: { code: 'KeyJ', key: 'j', vk: 74 },
    shift: { code: 'ShiftLeft', key: 'Shift', vk: 16 },
    space: { code: 'Space', key: ' ', vk: 32 },
    escape: { code: 'Escape', key: 'Escape', vk: 27 },
  }
  return table[key] || table.w
}

async function key(cdp, type, keyName = 'w') {
  const k = keyInfo(keyName)
  await cdp.send('Input.dispatchKeyEvent', { type, code: k.code, key: k.key, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk })
}
async function pressKey(cdp, keyName = 'e', holdMs = 34) {
  await key(cdp, 'keyDown', keyName)
  await sleep(holdMs)
  await key(cdp, 'keyUp', keyName)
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
    const visible = (item) => {
      const cs = getComputedStyle(item)
      const r = item.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
    }
    const e = els.find((item) => visible(item) && (item.textContent || '').replace(/\\s+/g, ' ').trim() === needle)
      || els.find((item) => visible(item) && (item.textContent || '').replace(/\\s+/g, ' ').trim().includes(needle))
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
    return { tag: e.tagName, className: typeof e.className === 'string' ? e.className : '', text: (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100) }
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
async function clickSelector(cdp, selector, mobile = false) { return clickRect(cdp, await rectFor(cdp, selector), mobile) }
async function clickText(cdp, text, mobile = false, selector = 'button') { return clickRect(cdp, await rectForText(cdp, text, selector), mobile) }

async function waitEval(cdp, expression, timeoutMs = 8000, label = expression) {
  const t0 = Date.now()
  for (;;) {
    const value = await cdp.eval(expression).catch(() => false)
    if (value) return value
    if (Date.now() - t0 > timeoutMs) throw new Error(`timed out waiting for ${label}`)
    await sleep(100)
  }
}
async function waitPlaying(cdp, timeoutMs = 8000) {
  return waitEval(cdp, `window.__v6?.state?.()?.phase === 'playing'`, timeoutMs, 'playing phase')
}
async function gameState(cdp) {
  return cdp.eval(`(() => { const s = window.__v6?.state?.(); return s ? { phase: s.phase, flags: s.flags, chapters: s.chapters, currentChapter: s.currentChapter, furthestChapter: s.furthestChapter, prompt: s.prompt, dialogue: s.dialogue, hint: s.hint, mechanic: s.mechanic, mechanicChapter: s.mechanicChapter, journalOpen: s.journalOpen, finished: s.finished, quality: s.quality } : null })()`)
}
async function position(cdp) {
  return cdp.eval('window.__v6?.position?.()')
}
async function perfState(cdp) {
  return cdp.eval('window.__v6EnginePerf?.state?.()').catch(() => null)
}

function compileSolids() {
  return worldGeometry.CHAPTERS.map((chapter) => {
    const cz = worldGeometry.chapterZ(chapter.index)
    const solids = []
    for (const obstacle of worldGeometry.OBSTACLES) {
      if (obstacle.chapter !== chapter.id) continue
      if (obstacle.kind === 'circle') solids.push({ kind: 'circle', x: obstacle.x, z: cz + obstacle.z, r: obstacle.r })
      else solids.push({ kind: 'box', x: obstacle.x, z: cz + obstacle.z, hx: obstacle.hx, hz: obstacle.hz })
    }
    for (const character of chapter.characters) solids.push({ kind: 'circle', x: character.position[0], z: cz + character.position[2], r: 0.48 * (character.scale ?? 1) })
    return solids
  })
}
const SOLIDS_BY_CHAPTER = compileSolids()

function obstacleBlocks(x, z, radius) {
  const nearest = worldGeometry.nearestChapterIndex(z)
  for (let index = Math.max(0, nearest - 1); index <= Math.min(SOLIDS_BY_CHAPTER.length - 1, nearest + 1); index++) {
    for (const obstacle of SOLIDS_BY_CHAPTER[index]) {
      if (obstacle.kind === 'circle') {
        const dx = x - obstacle.x
        const dz = z - obstacle.z
        const rr = obstacle.r + radius
        if (dx * dx + dz * dz < rr * rr) return true
      } else if (Math.abs(x - obstacle.x) < obstacle.hx + radius && Math.abs(z - obstacle.z) < obstacle.hz + radius) return true
    }
  }
  return false
}
function clearAt(x, z, radius, chapters) {
  return worldGeometry.isWalkable(x, z, chapters) && !obstacleBlocks(x, z, radius)
}

const GRID_STEP = 0.25
const X_LIMIT = worldGeometry.ZONE_RX * 0.94 + 0.2
const Z_MAX = worldGeometry.ZONE_RZ + 1.2
const Z_MIN = worldGeometry.chapterZ(worldGeometry.CHAPTERS.length - 1) - worldGeometry.ZONE_RZ - 1.2
const X_COUNT = Math.floor((X_LIMIT * 2) / GRID_STEP) + 1
const Z_COUNT = Math.floor((Z_MAX - Z_MIN) / GRID_STEP) + 1
function gridPoint(ix, iz) { return { x: -X_LIMIT + ix * GRID_STEP, z: Z_MIN + iz * GRID_STEP } }
function gridIndex(x, z) {
  const ix = Math.max(0, Math.min(X_COUNT - 1, Math.round((x + X_LIMIT) / GRID_STEP)))
  const iz = Math.max(0, Math.min(Z_COUNT - 1, Math.round((z - Z_MIN) / GRID_STEP)))
  return iz * X_COUNT + ix
}
function gridCoords(index) { return { ix: index % X_COUNT, iz: Math.floor(index / X_COUNT) } }
function nearestClear(x, z, radius, chapters, maxRadius = 2.25) {
  if (clearAt(x, z, radius, chapters)) return { x, z }
  for (let ring = GRID_STEP; ring <= maxRadius; ring += GRID_STEP) {
    const count = Math.max(10, Math.ceil((Math.PI * 2 * ring) / GRID_STEP))
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const px = x + Math.cos(angle) * ring
      const pz = z + Math.sin(angle) * ring
      if (clearAt(px, pz, radius, chapters)) return { x: px, z: pz }
    }
  }
  return null
}
function lineClear(x0, z0, x1, z1, radius, chapters) {
  const distance = Math.hypot(x1 - x0, z1 - z0)
  const steps = Math.max(1, Math.ceil(distance / 0.15))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    if (!clearAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, radius, chapters)) return false
  }
  return true
}
function planWorldRoute(start, end, chapters, radius = PLAYER_RADIUS) {
  const clearStart = nearestClear(start.x, start.z, radius, chapters)
  const clearEnd = nearestClear(end.x, end.z, radius, chapters)
  if (!clearStart || !clearEnd) return { pass: false, reason: 'no-clear-endpoint', clearStart, clearEnd }
  const startIndex = gridIndex(clearStart.x, clearStart.z)
  const endIndex = gridIndex(clearEnd.x, clearEnd.z)
  const blocked = new Uint8Array(X_COUNT * Z_COUNT)
  for (let iz = 0; iz < Z_COUNT; iz++) {
    for (let ix = 0; ix < X_COUNT; ix++) {
      const point = gridPoint(ix, iz)
      blocked[iz * X_COUNT + ix] = clearAt(point.x, point.z, radius, chapters) ? 0 : 1
    }
  }
  blocked[startIndex] = 0
  blocked[endIndex] = 0
  const previous = new Int32Array(X_COUNT * Z_COUNT).fill(-1)
  const queue = new Int32Array(X_COUNT * Z_COUNT)
  let head = 0
  let tail = 0
  queue[tail++] = startIndex
  previous[startIndex] = startIndex
  let found = false
  while (head < tail) {
    const current = queue[head++]
    if (current === endIndex) { found = true; break }
    const { ix, iz } = gridCoords(current)
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = ix + dx
      const nz = iz + dz
      if (nx < 0 || nx >= X_COUNT || nz < 0 || nz >= Z_COUNT) continue
      const next = nz * X_COUNT + nx
      if (previous[next] !== -1 || blocked[next]) continue
      previous[next] = current
      queue[tail++] = next
    }
  }
  if (!found) return { pass: false, reason: 'no-grid-path', clearStart, clearEnd }
  const cells = []
  for (let at = endIndex; at !== startIndex; at = previous[at]) cells.push(at)
  cells.push(startIndex)
  cells.reverse()
  const points = cells.map((cell) => {
    const { ix, iz } = gridCoords(cell)
    return gridPoint(ix, iz)
  })
  const simplified = [points[0]]
  let anchor = 0
  for (let i = 2; i < points.length; i++) {
    if (!lineClear(points[anchor].x, points[anchor].z, points[i].x, points[i].z, radius, chapters)) {
      simplified.push(points[i - 1])
      anchor = i - 1
    }
  }
  simplified.push(points[points.length - 1])
  const dense = [simplified[0]]
  for (let i = 1; i < simplified.length; i++) {
    const from = simplified[i - 1]
    const to = simplified[i]
    const distance = Math.hypot(to.x - from.x, to.z - from.z)
    const pieces = Math.max(1, Math.ceil(distance / 2.0))
    for (let piece = 1; piece <= pieces; piece++) {
      dense.push({ x: from.x + (to.x - from.x) * (piece / pieces), z: from.z + (to.z - from.z) * (piece / pieces) })
    }
  }
  return { pass: true, waypoints: dense, clearStart, clearEnd, rawCells: points.length }
}

function inputVectorForWorld(dx, dz, yaw) {
  const length = Math.hypot(dx, dz) || 1
  const ux = dx / length
  const uz = dz / length
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  return {
    x: ux * cos - uz * sin,
    z: -ux * sin - uz * cos,
  }
}

async function releaseDesktopKeys(cdp, active) {
  for (const name of ['w', 'a', 's', 'd', 'shift']) {
    if (active[name]) {
      await key(cdp, 'keyUp', name).catch(() => {})
      active[name] = false
    }
  }
}

function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}
function yawToward(dx, dz) {
  return Math.atan2(-dx, -dz)
}
const desktopMouse = { x: 720, y: 450 }
async function ensureDesktopPointerLock(cdp) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const state = await perfState(cdp)
    if (state?.pointerLocked) return true
    await clickSelector(cdp, '.v6-canvas canvas', false)
    await sleep(180)
    if ((await perfState(cdp))?.pointerLocked) return true
    await sleep(620)
  }
  return !!(await perfState(cdp))?.pointerLocked
}
async function mouseLookStep(cdp, mouse, error, limit = 72) {
  const pixels = Math.max(-limit, Math.min(limit, -error / 0.00225))
  mouse.x += pixels
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mouse.x, y: mouse.y, button: 'none' })
}
async function rotateDesktopToward(cdp, mouse, targetYaw, tolerance = 0.07, timeoutMs = 1800) {
  const t0 = Date.now()
  for (;;) {
    const pos = await position(cdp)
    const error = normalizeAngle(targetYaw - (pos.yaw || 0))
    if (Math.abs(error) <= tolerance) return { pass: true, yaw: pos.yaw, error }
    if (Date.now() - t0 > timeoutMs) return { pass: false, yaw: pos.yaw, error }
    await mouseLookStep(cdp, mouse, error, 86)
    await sleep(38)
  }
}

async function driveDesktop(cdp, target, tolerance = 0.28, timeoutMs = 12000) {
  const active = { w: false, a: false, s: false, d: false, shift: false }
  const mouse = desktopMouse
  const t0 = Date.now()
  let best = Infinity
  let lastImprove = t0
  let pos = await position(cdp)
  try {
    await ensureDesktopPointerLock(cdp)
    let dx = target.x - pos.x
    let dz = target.z - pos.z
    await rotateDesktopToward(cdp, mouse, yawToward(dx, dz))
    await key(cdp, 'keyDown', 'w')
    active.w = true
    for (;;) {
      pos = await position(cdp)
      dx = target.x - pos.x
      dz = target.z - pos.z
      const distance = Math.hypot(dx, dz)
      if (distance <= tolerance) return { pass: true, x: pos.x, z: pos.z, distance, elapsedMs: Date.now() - t0 }
      if (Date.now() - t0 > timeoutMs) return { pass: false, reason: 'timeout', x: pos.x, z: pos.z, distance, elapsedMs: Date.now() - t0 }
      if (distance < best - 0.035) {
        best = distance
        lastImprove = Date.now()
      } else if (Date.now() - lastImprove > 2600) {
        return { pass: false, reason: 'stalled', x: pos.x, z: pos.z, distance, elapsedMs: Date.now() - t0 }
      }
      const yawError = normalizeAngle(yawToward(dx, dz) - (pos.yaw || 0))
      if (Math.abs(yawError) > 0.025) await mouseLookStep(cdp, mouse, yawError, 58)
      const wantShift = distance > 3.0
      if (wantShift !== active.shift) {
        await key(cdp, wantShift ? 'keyDown' : 'keyUp', 'shift')
        active.shift = wantShift
      }
      await sleep(62)
    }
  } finally {
    await releaseDesktopKeys(cdp, active)
  }
}

async function driveMobile(cdp, target, tolerance = 0.3, timeoutMs = 15000) {
  const stick = await rectFor(cdp, '.v6-stick')
  if (!stick) return { pass: false, reason: 'missing-joystick' }
  const max = stick.width * 0.36
  const touchId = 77
  let lastPoint = { x: stick.x, y: stick.y }
  const t0 = Date.now()
  let best = Infinity
  let lastImprove = t0
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: touchId }] })
  try {
    for (;;) {
      const pos = await position(cdp)
      const dx = target.x - pos.x
      const dz = target.z - pos.z
      const distance = Math.hypot(dx, dz)
      if (distance <= tolerance) return { pass: true, x: pos.x, z: pos.z, distance, elapsedMs: Date.now() - t0 }
      if (Date.now() - t0 > timeoutMs) return { pass: false, reason: 'timeout', x: pos.x, z: pos.z, distance, elapsedMs: Date.now() - t0 }
      if (distance < best - 0.035) {
        best = distance
        lastImprove = Date.now()
      } else if (Date.now() - lastImprove > 3200) {
        return { pass: false, reason: 'stalled', x: pos.x, z: pos.z, distance, elapsedMs: Date.now() - t0 }
      }
      const vector = inputVectorForWorld(dx, dz, pos.yaw || 0)
      const magnitude = Math.max(0.32, Math.min(1, distance / 1.1))
      lastPoint = {
        x: stick.x + vector.x * max * 0.9 * magnitude,
        y: stick.y - vector.z * max * 0.9 * magnitude,
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lastPoint.x, y: lastPoint.y, id: touchId }] })
      await sleep(85)
    }
  } finally {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: lastPoint.x, y: lastPoint.y, id: touchId }] }).catch(() => {})
  }
}

async function driveToPoint(cdp, mobile, target, tolerance, timeoutMs) {
  return mobile ? driveMobile(cdp, target, tolerance, timeoutMs) : driveDesktop(cdp, target, tolerance, timeoutMs)
}

async function navigateTo(cdp, mobile, target, recorder, scope, label) {
  const attempts = []
  for (let attempt = 1; attempt <= 3; attempt++) {
    const start = await position(cdp)
    const state = await gameState(cdp)
    const plan = planWorldRoute({ x: start.x, z: start.z }, target, state?.chapters || {})
    if (!plan.pass) {
      attempts.push({ attempt, plan: plan.reason, start, target })
      continue
    }
    let segmentFailure = null
    for (let i = 1; i < plan.waypoints.length; i++) {
      const waypoint = plan.waypoints[i]
      const current = await position(cdp)
      const distance = Math.hypot(waypoint.x - current.x, waypoint.z - current.z)
      if (distance < 0.22) continue
      const timeoutMs = 1500 + distance * (mobile ? 560 : 390) + attempt * 700
      const driven = await driveToPoint(cdp, mobile, waypoint, i === plan.waypoints.length - 1 ? 0.34 : 0.25, timeoutMs)
      if (!driven.pass) {
        segmentFailure = { segment: i, waypoint, driven }
        break
      }
    }
    const end = await position(cdp)
    const remaining = Math.hypot(target.x - end.x, target.z - end.z)
    const clearRemaining = plan.clearEnd ? Math.hypot(plan.clearEnd.x - end.x, plan.clearEnd.z - end.z) : remaining
    attempts.push({ attempt, plan: 'pass', rawCells: plan.rawCells, simplified: plan.waypoints.length, segmentFailure, end, remaining, clearRemaining, clearEnd: plan.clearEnd })
    if (!segmentFailure && (clearRemaining < 0.42 || remaining < 0.82)) return { pass: true, attempts, end, remaining, clearRemaining }
    await sleep(180)
  }
  return { pass: false, attempts, target, label }
}

function targetWorld(chapter, target) {
  return { x: target.position[0], z: chapter.z + target.position[2] }
}
function approachCandidates(chapter, target) {
  const center = targetWorld(chapter, target)
  return [
    { x: center.x, z: center.z + 0.84, side: 'north-close' },
    { x: center.x, z: center.z + 1.34, side: 'north' },
    { x: center.x + 0.95, z: center.z + 0.65, side: 'north-east' },
    { x: center.x - 0.95, z: center.z + 0.65, side: 'north-west' },
    { x: center.x, z: center.z - 0.84, side: 'south-close' },
    { x: center.x + 0.95, z: center.z, side: 'east' },
    { x: center.x - 0.95, z: center.z, side: 'west' },
    { x: center.x, z: center.z + 1.9, side: 'north-far' },
  ].map((point) => ({ ...point, target: center }))
}

async function rotateMobileToward(cdp, targetYaw, tolerance = 0.08, timeoutMs = 1900) {
  const touchId = 55
  let x = 320
  const y = 420
  const t0 = Date.now()
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: touchId }] })
  try {
    for (;;) {
      const pos = await position(cdp)
      const error = normalizeAngle(targetYaw - (pos.yaw || 0))
      if (Math.abs(error) <= tolerance) return { pass: true, yaw: pos.yaw, error }
      if (Date.now() - t0 > timeoutMs) return { pass: false, yaw: pos.yaw, error }
      const pixels = Math.max(-42, Math.min(42, -error / 0.00495))
      x += pixels
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: touchId }] })
      await sleep(42)
    }
  } finally {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x, y, id: touchId }] }).catch(() => {})
  }
}

async function faceWorldPoint(cdp, mobile, point) {
  const pos = await position(cdp)
  const targetYaw = yawToward(point.x - pos.x, point.z - pos.z)
  if (mobile) return rotateMobileToward(cdp, targetYaw)
  await ensureDesktopPointerLock(cdp)
  return rotateDesktopToward(cdp, desktopMouse, targetYaw)
}

async function useCurrentTarget(cdp, mobile) {
  if (mobile) await clickText(cdp, 'Use', true)
  else await pressKey(cdp, 'e')
}
async function closeDialogue(cdp, mobile) {
  for (let i = 0; i < 14; i++) {
    const state = await gameState(cdp)
    if (!state?.dialogue) return true
    if (mobile) await clickSelector(cdp, '.v6-dialogue', true)
    else await pressKey(cdp, 'e')
    await sleep(100)
  }
  return !(await gameState(cdp))?.dialogue
}

async function interactTarget(cdp, mobile, chapter, target, recorder, scope, options = {}) {
  const center = targetWorld(chapter, target)
  const attempts = []
  for (const candidate of approachCandidates(chapter, target)) {
    const nav = await navigateTo(cdp, mobile, candidate, recorder, scope, `${target.id}:${candidate.side}`)
    if (!nav.pass) {
      attempts.push({ side: candidate.side, nav: false, navDetails: { end: nav.end, remaining: nav.remaining, clearRemaining: nav.clearRemaining, reason: nav.reason || null, navigationAttempts: nav.attempts || null } })
      continue
    }
    await faceWorldPoint(cdp, mobile, center)
    await sleep(170)
    let state = await gameState(cdp)
    const pos = await position(cdp)
    const distance = Math.hypot(center.x - pos.x, center.z - pos.z)
    attempts.push({ side: candidate.side, nav: true, prompt: state?.prompt?.id || null, x: pos.x, z: pos.z, distance, yaw: pos.yaw })
    if (state?.prompt?.id !== target.id) continue
    await useCurrentTarget(cdp, mobile)
    await sleep(260)
    state = await gameState(cdp)
    if (target.mechanic) {
      const pass = state?.mechanic === target.mechanic && state?.mechanicChapter === chapter.id
      recorder.record(scope, `mechanic-open:${target.id}`, pass, { attempts, mechanic: state?.mechanic, mechanicChapter: state?.mechanicChapter })
      return pass
    }
    const lightweightFeedback = target.kind === 'lamp' || target.kind === 'sensor' || target.kind === 'artifact'
    const feedbackShown = lightweightFeedback ? !!state?.hint : !!state?.dialogue
    const closed = lightweightFeedback ? true : await closeDialogue(cdp, mobile)
    state = await gameState(cdp)
    const trackingFlag = target.flag || `seen-${target.id}`
    const expectedFlag = target.id === 'younger-echo' ? 'origin-echo-heard' : trackingFlag
    const pass = feedbackShown && closed && (!expectedFlag || !!state?.flags?.[expectedFlag])
    recorder.record(scope, `interact:${target.id}`, pass, { attempts, feedbackShown, lightweightFeedback, closed, flag: expectedFlag, flagSet: !!state?.flags?.[expectedFlag] })
    return pass
  }
  recorder.record(scope, `${target.mechanic ? 'mechanic-open' : 'interact'}:${target.id}`, false, { attempts, reason: 'prompt-not-found', target: center })
  return false
}

async function clickSequence(cdp, mobile, labels, delayMs = 85) {
  for (const label of labels) {
    const clicked = await clickText(cdp, label, mobile)
    if (!clicked) return false
    await sleep(delayMs)
  }
  return true
}

async function finishMechanic(cdp, mobile, chapterId, label, recorder, scope) {
  await sleep(220)
  const clicked = await clickText(cdp, label, mobile)
  await sleep(360)
  const state = await gameState(cdp)
  const pass = clicked && !!state?.chapters?.[chapterId] && !state?.mechanic
  recorder.record(scope, 'mechanic-complete', pass, { clicked, complete: !!state?.chapters?.[chapterId], mechanicOpen: !!state?.mechanic })
  return pass
}

async function solveMechanic(cdp, mobile, chapter, target, recorder, scope) {
  if (!await interactTarget(cdp, mobile, chapter, target, recorder, scope)) return false
  let sequencePass = true
  if (target.mechanic === 'build-order') {
    sequencePass = await clickSequence(cdp, mobile, ['Understand the person', 'Cut the smallest useful shape', 'Build the working path', 'Measure the real result', 'Release it online'])
    return (await finishMechanic(cdp, mobile, chapter.id, 'Release the build', recorder, scope)) && sequencePass
  }
  if (target.mechanic === 'sign-match') {
    for (const [sign, action] of [['Open palm', 'Type a word'], ['Pinch', 'Click a small target'], ['Closed fist', 'Hold the pointer still']]) {
      sequencePass = (await clickText(cdp, sign, mobile)) && sequencePass
      await sleep(75)
      sequencePass = (await clickText(cdp, action, mobile)) && sequencePass
      await sleep(100)
    }
    return (await finishMechanic(cdp, mobile, chapter.id, 'Let the signs carry meaning', recorder, scope)) && sequencePass
  }
  if (target.mechanic === 'shard-balance') {
    const assignments = [
      ['Middle layers', 'Windows GPU'],
      ['Early layers', 'Linux CPU'],
      ['Late layers', 'Linux GPU'],
      ['Router state', 'Linux CPU'],
      ['Token stream', 'Linux GPU'],
      ['Input embedding', 'Windows CPU'],
      ['Output head', 'Windows CPU'],
      ['Consensus check', 'Windows CPU'],
    ]
    for (const [part, machine] of assignments) {
      sequencePass = (await clickText(cdp, part, mobile)) && sequencePass
      await sleep(70)
      sequencePass = (await clickText(cdp, machine, mobile)) && sequencePass
      await sleep(95)
    }
    return (await finishMechanic(cdp, mobile, chapter.id, 'Run the distributed model', recorder, scope)) && sequencePass
  }
  if (target.mechanic === 'evidence-post') {
    sequencePass = await clickSequence(cdp, mobile, ['A real market change with a named source', 'A customer pain observed this week', 'A clear point of view in the team’s voice'], 100)
    return (await finishMechanic(cdp, mobile, chapter.id, 'Save the draft for review', recorder, scope)) && sequencePass
  }
  if (target.mechanic === 'workshop-questions') {
    sequencePass = await clickSequence(cdp, mobile, [
      'No. It is software that can learn patterns and help with tasks.',
      'Yes. Start with one small problem, one tool, and one person who needs it.',
      'Use it, but check the important parts before acting.',
    ], 900)
    return (await finishMechanic(cdp, mobile, chapter.id, 'Open the horizon', recorder, scope)) && sequencePass
  }
  return false
}

async function escapePointerLock(cdp, mobile) {
  if (!mobile) {
    await pressKey(cdp, 'escape')
    await sleep(220)
  }
}

async function openCloseJournal(cdp, mobile, recorder, final = false) {
  if (mobile) await clickText(cdp, 'Journal', true)
  else await pressKey(cdp, 'j')
  await sleep(260)
  const open = !!(await cdp.eval(`!!document.querySelector('.v6-journal')`))
  recorder.record('journal', final ? 'final-open' : 'initial-open', open)
  if (!open) return false
  const stats = await cdp.eval(`(() => ({
    sections: document.querySelectorAll('.v6-journal section').length,
    complete: document.querySelectorAll('.v6-journal section.complete').length,
    locked: document.querySelectorAll('.v6-journal section.locked').length,
    facts: document.querySelectorAll('.v6-journal li').length,
    links: [...document.querySelectorAll('.v6-journal-links a')].map((a) => ({ href: a.href, target: a.target, rel: a.rel })),
  }))()`)
  const linkPass = stats.links.length > 0 && stats.links.every((link) => link.href.startsWith('http') && link.target === '_blank' && link.rel.includes('noreferrer'))
  recorder.record('journal', final ? 'final-facts-links' : 'initial-facts-links', stats.sections === 8 && linkPass && (final ? stats.complete === 8 && stats.facts >= 24 : stats.facts > 0), { ...stats, linkCount: stats.links.length, links: stats.links.slice(0, 5) })
  if (mobile) await clickSelector(cdp, '.v6-journal-close', true)
  else await pressKey(cdp, 'j')
  await sleep(220)
  const closed = !(await cdp.eval(`!!document.querySelector('.v6-journal')`))
  recorder.record('journal', final ? 'final-close' : 'initial-close', closed)
  return closed
}

async function startFromMenu(cdp, mobile) {
  await waitEval(cdp, `!!document.querySelector('.v6-start') && !!window.__v6?.state`, 20000, 'production menu')
  return clickSelector(cdp, '.v6-start-actions .v6-primary', mobile)
}

async function testInitialMenuAndControls(cdp, mobile, recorder) {
  const menu = await cdp.eval(`(() => ({
    visible: !!document.querySelector('.v6-start.ready'),
    primary: (document.querySelector('.v6-start-actions .v6-primary')?.textContent || '').trim(),
    startOver: !!(document.querySelector('.v6-start-actions button:not(.v6-primary)')),
    controls: [...document.querySelectorAll('.v6-controls span')].map((e) => e.textContent.trim()),
    qualityButtons: [...document.querySelectorAll('.v6-quality-row button')].map((e) => e.textContent.trim()),
  }))()`)
  recorder.record('menu', 'first-load-menu', menu.visible && menu.primary === 'Begin walking' && !menu.startOver, menu)
  const controlCopyPass = mobile
    ? menu.controls.some((line) => line.includes('Left stick')) && menu.controls.some((line) => line.includes('Drag right side')) && menu.controls.some((line) => line.includes('Journal'))
    : menu.controls.some((line) => line.includes('Shift')) && menu.controls.some((line) => line.includes('J — journal'))
  recorder.record('menu', 'control-copy-complete', controlCopyPass, { controls: menu.controls, mobile })
  await startFromMenu(cdp, mobile)
  await waitPlaying(cdp)
  const startPos = await position(cdp)
  recorder.record('menu', 'begin-starts-at-origin', Math.abs(startPos.x) < 0.08 && Math.abs(startPos.z - 10.5) < 0.08, startPos)

  if (mobile) {
    const before = await position(cdp)
    const stick = await rectFor(cdp, '.v6-stick')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 3 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x, y: stick.y - stick.width * 0.31, id: 3 }] })
    await sleep(390)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: stick.x, y: stick.y - stick.width * 0.31, id: 3 }] })
    await sleep(130)
    const after = await position(cdp)
    recorder.record('controls', 'mobile-joystick-forward', !!stick && after.z - before.z < -0.2, { zDelta: after.z - before.z })

    const beforeJump = await position(cdp)
    await clickText(cdp, 'Jump', true)
    let peakY = beforeJump.y
    for (let i = 0; i < 8; i++) {
      await sleep(65)
      peakY = Math.max(peakY, (await position(cdp)).y)
    }
    await sleep(500)
    const landed = await position(cdp)
    recorder.record('controls', 'mobile-jump-button', peakY - beforeJump.y > 0.25 && Math.abs(landed.y - 1.62) < 0.04, { rise: peakY - beforeJump.y, endY: landed.y })

    const beforeLook = await perfState(cdp)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 290, y: 410, id: 4 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 336, y: 410, id: 4 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: 336, y: 410, id: 4 }] })
    await sleep(200)
    const afterLook = await perfState(cdp)
    recorder.record('controls', 'mobile-lookpad-swipe', !!beforeLook && !!afterLook && Math.abs(afterLook.yaw - beforeLook.yaw) > 0.01, { yawDelta: afterLook?.yaw - beforeLook?.yaw, usingTouch: afterLook?.usingTouch })
  } else {
    const before = await position(cdp)
    await key(cdp, 'keyDown', 'w')
    await sleep(390)
    await key(cdp, 'keyUp', 'w')
    await sleep(130)
    const after = await position(cdp)
    recorder.record('controls', 'desktop-keyboard-forward', after.z - before.z < -0.25, { zDelta: after.z - before.z })

    const beforeJump = await position(cdp)
    await pressKey(cdp, 'space')
    let peakY = beforeJump.y
    for (let i = 0; i < 8; i++) {
      await sleep(65)
      peakY = Math.max(peakY, (await position(cdp)).y)
    }
    await sleep(500)
    const landed = await position(cdp)
    recorder.record('controls', 'desktop-space-jump', peakY - beforeJump.y > 0.25 && Math.abs(landed.y - 1.62) < 0.04, { rise: peakY - beforeJump.y, endY: landed.y })

    await clickSelector(cdp, '.v6-canvas canvas', false)
    await sleep(180)
    const beforeLook = await perfState(cdp)
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 720, y: 450, button: 'none' })
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 738, y: 450, button: 'none' })
    await sleep(180)
    const afterLook = await perfState(cdp)
    recorder.record('controls', 'desktop-pointer-lock-mouse-look', !!afterLook?.pointerLocked && Math.abs(afterLook.yaw - beforeLook.yaw) > 0.008, { yawDelta: afterLook?.yaw - beforeLook?.yaw, pointerLocked: afterLook?.pointerLocked })

    const errorsBeforeReacquire = cdp.pageErrors.length
    const lockedBeforeEscape = await cdp.eval(`!!document.pointerLockElement`)
    await pressKey(cdp, 'escape')
    await sleep(90)
    const exitedPointerLock = !(await cdp.eval(`!!document.pointerLockElement`))
    await clickSelector(cdp, '.v6-canvas canvas', false)
    await sleep(260)
    const reacquireErrors = cdp.pageErrors.slice(errorsBeforeReacquire).filter((error) => String(error).includes('Pointer lock'))
    recorder.record('controls', 'pointer-lock-immediate-reacquire-no-page-error', lockedBeforeEscape && exitedPointerLock && reacquireErrors.length === 0, { lockedBeforeEscape, exitedPointerLock, errors: reacquireErrors })
    await sleep(720)
    await ensureDesktopPointerLock(cdp)
  }
}

async function testSavePauseResetMute(cdp, mobile, recorder) {
  await sleep(1750)
  const beforeReload = await position(cdp)
  await cdp.send('Page.reload', { ignoreCache: false })
  await waitEval(cdp, `!!document.querySelector('.v6-start') && !!window.__v6?.state`, 20000, 'menu after reload')
  const continueMenu = await cdp.eval(`(() => ({
    primary: (document.querySelector('.v6-start-actions .v6-primary')?.textContent || '').trim(),
    startOver: !!(document.querySelector('.v6-start-actions button:not(.v6-primary)')),
  }))()`)
  recorder.record('save', 'reload-offers-continue-and-start-over', continueMenu.primary === 'Continue the journey' && continueMenu.startOver, continueMenu)
  await startFromMenu(cdp, mobile)
  await waitPlaying(cdp)
  const resumed = await position(cdp)
  recorder.record('save', 'continue-restores-position', Math.hypot(resumed.x - beforeReload.x, resumed.z - beforeReload.z) < 0.28, { beforeReload, resumed })

  await cdp.send('Page.reload', { ignoreCache: false })
  await waitEval(cdp, `!!document.querySelector('.v6-start')`, 20000, 'menu for start over')
  await clickText(cdp, 'Start over', mobile)
  await waitPlaying(cdp)
  const afterStartOver = await gameState(cdp)
  const posStartOver = await position(cdp)
  recorder.record('save', 'start-over-clears-save-and-restores-origin', afterStartOver.phase === 'playing' && Object.keys(afterStartOver.flags).length === 0 && Object.keys(afterStartOver.chapters).length === 0 && Math.abs(posStartOver.x) < 0.05 && Math.abs(posStartOver.z - 10.5) < 0.05, { flags: Object.keys(afterStartOver.flags).length, chapters: Object.keys(afterStartOver.chapters).length, x: posStartOver.x, z: posStartOver.z, dialogsSeen: cdp.dialogs })

  await escapePointerLock(cdp, mobile)
  const pauseRect = await rectForText(cdp, 'Pause')
  const pauseHit = pauseRect ? await hitTargetAt(cdp, pauseRect.x, pauseRect.y) : null
  await clickRect(cdp, pauseRect, mobile)
  await sleep(230)
  let state = await gameState(cdp)
  recorder.record('system', 'pause-opens', state.phase === 'paused', { phase: state.phase, pauseHit })
  await clickText(cdp, 'Resume', mobile)
  await sleep(220)
  state = await gameState(cdp)
  recorder.record('system', 'resume-works', state.phase === 'playing', { phase: state.phase })
  await clickText(cdp, 'Pause', mobile)
  await sleep(190)
  await clickText(cdp, 'Reset journey', mobile)
  await sleep(420)
  state = await gameState(cdp)
  const resetPos = await position(cdp)
  recorder.record('system', 'reset-clears-and-restores', state.phase === 'playing' && Object.keys(state.flags).length === 0 && Object.keys(state.chapters).length === 0 && Math.abs(resetPos.x) < 0.05 && Math.abs(resetPos.z - 10.5) < 0.05, { phase: state.phase, x: resetPos.x, z: resetPos.z, dialogsSeen: cdp.dialogs })

  await escapePointerLock(cdp, mobile)
  const soundBefore = await rectForText(cdp, 'Sound')
  await clickRect(cdp, soundBefore, mobile)
  await sleep(180)
  const mutedDom = await cdp.eval(`({ text: [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Muted')?.textContent.trim() || null, stored: localStorage.getItem('govinda-journey-v6-muted') })`)
  recorder.record('audio', 'mute-button-persists-localstorage', mutedDom.text === 'Muted' && mutedDom.stored === '1', mutedDom)
  await cdp.send('Page.reload', { ignoreCache: false })
  await waitEval(cdp, `!!document.querySelector('.v6-start')`, 20000, 'menu after mute reload')
  await startFromMenu(cdp, mobile)
  await waitPlaying(cdp)
  const mutedAfterReload = await cdp.eval(`({ mutedButton: !![...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Muted'), stored: localStorage.getItem('govinda-journey-v6-muted') })`)
  recorder.record('audio', 'mute-survives-reload', mutedAfterReload.mutedButton && mutedAfterReload.stored === '1', mutedAfterReload)
  await escapePointerLock(cdp, mobile)
  await clickText(cdp, 'Muted', mobile)
  await sleep(160)
  const unmuted = await cdp.eval(`({ soundButton: !![...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Sound'), stored: localStorage.getItem('govinda-journey-v6-muted') })`)
  recorder.record('audio', 'unmute-restores-sound-state', unmuted.soundButton && unmuted.stored === '0', unmuted)

  await openCloseJournal(cdp, mobile, recorder, false)
}

async function playCriticalPath(cdp, mobile, recorder) {
  const chapters = await cdp.eval('window.__v6.chapters()')
  recorder.record('world', 'chapter-data-available', chapters.length === 8, { count: chapters.length })
  for (const chapter of chapters) {
    const scope = `chapter:${chapter.id}`
    let ok = true
    if (chapter.id === 'origin') {
      for (const id of ['origin-lamp-0', 'origin-lamp-1', 'origin-lamp-2']) {
        const target = chapter.interactions.find((item) => item.id === id)
        ok = (await interactTarget(cdp, mobile, chapter, target, recorder, scope)) && ok
      }
      const echo = chapter.characters.find((item) => item.id === 'younger-echo')
      ok = (await interactTarget(cdp, mobile, chapter, echo, recorder, scope)) && ok
    } else if (chapter.id === 'iit') {
      for (const id of ['iit-artifact-0', 'iit-artifact-1', 'iit-artifact-2']) {
        const target = chapter.interactions.find((item) => item.id === id)
        ok = (await interactTarget(cdp, mobile, chapter, target, recorder, scope)) && ok
      }
    } else if (chapter.id === 'alive') {
      for (const id of ['alive-sensor-0', 'alive-sensor-1', 'alive-sensor-2']) {
        const target = chapter.interactions.find((item) => item.id === id)
        ok = (await interactTarget(cdp, mobile, chapter, target, recorder, scope)) && ok
      }
    } else {
      const target = chapter.interactions.find((item) => item.kind === 'mechanic')
      ok = target ? (await solveMechanic(cdp, mobile, chapter, target, recorder, scope)) && ok : false
    }
    const state = await gameState(cdp)
    recorder.record(scope, 'chapter-complete', !!state.chapters[chapter.id], { interactionsOk: ok, chapter: chapter.id })
  }
  return gameState(cdp)
}

async function testFinaleAndFinalJournal(cdp, mobile, recorder) {
  await sleep(500)
  const finale = await cdp.eval(`(() => ({
    visible: !!document.querySelector('.v6-finale'),
    links: [...document.querySelectorAll('.v6-finale-links a')].map((a) => ({ text: a.textContent.trim(), href: a.href, target: a.target, rel: a.rel })),
    buttons: [...document.querySelectorAll('.v6-finale button')].map((b) => b.textContent.trim()),
  }))()`)
  const expectedHrefs = ['https://govinda-01.vercel.app/', 'https://govinda-01.vercel.app/Govinda_Chauhan_Resume_Variant_B2.pdf', 'https://github.com/GC-WORK11']
  recorder.record('finale', 'overlay-visible', finale.visible, finale)
  recorder.record('finale', 'overlay-links', finale.links.length === 3 && finale.links.every((link) => link.target === '_blank' && link.rel.includes('noreferrer')) && finale.links.some((link) => link.href === expectedHrefs[0]) && finale.links.some((link) => link.href === expectedHrefs[1]) && finale.links.some((link) => link.href === expectedHrefs[2]), finale)
  recorder.record('finale', 'overlay-buttons-present', finale.buttons.includes('Keep walking') && finale.buttons.includes('Play again'), finale)
  if (finale.visible && finaleAction === 'play-again') {
    await clickText(cdp, 'Play again', mobile)
    await sleep(360)
    const state = await gameState(cdp)
    const pos = await position(cdp)
    const overlayGone = !(await cdp.eval(`!!document.querySelector('.v6-finale')`))
    recorder.record('finale', 'play-again-resets-journey', overlayGone && state.phase === 'playing' && state.finished === false && Object.keys(state.flags).length === 0 && Object.keys(state.chapters).length === 0 && Math.abs(pos.x) < 0.05 && Math.abs(pos.z - 10.5) < 0.05, { overlayGone, phase: state.phase, finished: state.finished, flags: Object.keys(state.flags).length, chapters: Object.keys(state.chapters).length, x: pos.x, z: pos.z })
    return
  }
  if (finale.visible) {
    await clickText(cdp, 'Keep walking', mobile)
    await sleep(300)
    const state = await gameState(cdp)
    const dismissed = !(await cdp.eval(`!!document.querySelector('.v6-finale')`))
    recorder.record('finale', 'keep-walking-dismisses-overlay', dismissed && state.finished === true, { dismissed, finished: state.finished })
  }
  await openCloseJournal(cdp, mobile, recorder, true)
  await sleep(1750)
  const beforeReload = await position(cdp)
  const beforeState = await gameState(cdp)
  await cdp.send('Page.reload', { ignoreCache: false })
  await waitEval(cdp, `!!document.querySelector('.v6-start')`, 20000, 'final reload menu')
  await startFromMenu(cdp, mobile)
  await waitPlaying(cdp)
  const afterState = await gameState(cdp)
  const afterPos = await position(cdp)
  const chaptersRestored = Object.keys(beforeState.chapters).every((id) => afterState.chapters[id])
  recorder.record('save', 'final-reload-restores-chapters-and-position', chaptersRestored && Math.hypot(afterPos.x - beforeReload.x, afterPos.z - beforeReload.z) < 0.35, { chaptersBefore: Object.keys(beforeState.chapters).length, chaptersAfter: Object.keys(afterState.chapters).length, beforeReload, afterPos, finishedBefore: beforeState.finished, finishedAfter: afterState.finished })
  recorder.record('save', 'finished-overlay-state-survives-reload', afterState.finished === true, { finishedBefore: beforeState.finished, finishedAfter: afterState.finished, finaleVisible: !!(await cdp.eval(`!!document.querySelector('.v6-finale')`)) })
}

async function testWebGLAndPerf(cdp, recorder) {
  const renderer = await cdp.eval(`(() => {
    const canvas = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]
    if (!canvas) return null
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return null
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return { renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), context: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext ? 'webgl2' : 'webgl' }
  })()`)
  recorder.record('system', 'hardware-webgl-renderer', !!renderer && /nvidia/i.test(renderer.renderer) && /tesla|t4/i.test(renderer.renderer), renderer)
  await waitEval(cdp, `!!window.__v6EnginePerf?.state`, 4000, 'engine performance probe').catch(() => false)
  const perf = await cdp.eval('window.__v6?.perf?.() || null').catch(() => null)
  const engine = await perfState(cdp)
  recorder.record('system', 'perf-read-api-available', !!engine && typeof engine.fixedDt === 'number', { perf, engine })
}

async function runViewport(viewport, debugPortOffset = 0) {
  const mobile = viewport === 'mobile'
  const width = mobile ? 390 : 1440
  const height = mobile ? 844 : 900
  const debugPort = baseDebugPort + debugPortOffset
  const profile = `/tmp/v6-production-profile-${viewport}-${process.pid}`
  const recorder = makeRecorder(viewport)
  const chrome = await launchChrome(profile, width, height, debugPort)
  const startedAt = Date.now()
  let cdp = null
  try {
    cdp = await connectPage(debugPort)
    if (mobile) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true })
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    }
    const navStart = Date.now()
    await cdp.send('Page.navigate', { url })
    await waitEval(cdp, `document.readyState !== 'loading'`, 25000, 'document ready')
    await waitEval(cdp, `!!window.__v6?.state && !!document.querySelector('.v6-start')`, 25000, 'production app boot')
    const bootAsset = await cdp.eval(`document.querySelector('script[type="module"]')?.src || null`).catch(() => null)
    recorder.record('boot', 'production-first-load', true, { elapsedMs: Date.now() - navStart, url, asset: bootAsset })
    const networkFacts = bootNetworkFacts(cdp.networkRequests)
    recorder.record('boot', 'no-student-glb-request-on-default-v6-load', networkFacts.studentGlbCount === 0, networkFacts)
    recorder.record('boot', 'v6-three-requests-start-in-parallel', !!networkFacts.v6Request && !!networkFacts.threeRequest && networkFacts.startDeltaMs <= 100, networkFacts)
    const ogUrl = new URL('/og.jpg', url).href
    const ogResponse = await fetch(ogUrl, { cache: 'no-store' }).catch((error) => ({ error: String(error?.message || error) }))
    const ogBytes = ogResponse?.arrayBuffer ? Buffer.from(await ogResponse.arrayBuffer()) : null
    const ogContentType = ogResponse?.headers?.get?.('content-type') || null
    recorder.record('boot', 'og-image-static-asset', !!ogBytes && ogResponse.status === 200 && /image\/jpe?g/i.test(ogContentType || '') && ogBytes.byteLength > 10000, { url: ogUrl, status: ogResponse?.status || null, contentType: ogContentType, bytes: ogBytes?.byteLength || 0, error: ogResponse?.error || null })
    await testWebGLAndPerf(cdp, recorder)
    await testInitialMenuAndControls(cdp, mobile, recorder)
    await testSavePauseResetMute(cdp, mobile, recorder)
    await playCriticalPath(cdp, mobile, recorder)
    await testFinaleAndFinalJournal(cdp, mobile, recorder)
    await waitEval(cdp, `!!window.__v6?.perf?.()`, 5000, 'perf governor sample').catch(() => false)
    const governor = await cdp.eval(`(() => {
      const perf = window.__v6?.perf?.() || null
      const canvas = document.querySelector('.v6-canvas canvas')
      return perf && { ...perf, canvasWidth: canvas?.width || null, canvasHeight: canvas?.height || null, devicePixelRatio: window.devicePixelRatio || 1 }
    })()`).catch(() => null)
    const knownRefresh = [60, 75, 90, 120, 144, 165, 240]
    recorder.record('system', 'perf-governor-sample-valid', !!governor && typeof governor.fps === 'number' && typeof governor.drawCalls === 'number' && (governor.refreshHz === null || knownRefresh.includes(governor.refreshHz)), governor || { perf: null })
    recorder.record('system', 'zero-console-errors', cdp.consoleErrors.length === 0, { consoleErrors: cdp.consoleErrors.slice(0, 10) })
    recorder.record('system', 'zero-page-errors', cdp.pageErrors.length === 0, { pageErrors: cdp.pageErrors.slice(0, 10) })
  } catch (error) {
    recorder.record('harness', 'unhandled-production-qa-error', false, { message: String(error?.message || error).slice(0, 600) })
  } finally {
    try { cdp?.close() } catch {}
    await stopChrome(chrome, profile).catch(() => {})
  }
  return {
    viewport,
    mobile,
    url,
    elapsedMs: Date.now() - startedAt,
    ...recorder.summary(),
    checks: recorder.checks,
  }
}

const requested = cliViewport === 'both' ? ['desktop', 'mobile'] : [cliViewport]
const results = []
for (let i = 0; i < requested.length; i++) {
  results.push(await runViewport(requested[i], i * 10))
}
const output = {
  url,
  startedAt: nowIso(),
  results,
  totals: {
    checks: results.reduce((sum, result) => sum + result.total, 0),
    passed: results.reduce((sum, result) => sum + result.passed, 0),
    failed: results.reduce((sum, result) => sum + result.failed, 0),
  },
}
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, JSON.stringify(output, null, 2))
console.log(JSON.stringify({ outPath, totals: output.totals, results: results.map((result) => ({ viewport: result.viewport, total: result.total, passed: result.passed, failed: result.failed, elapsedMs: result.elapsedMs })) }, null, 2))
process.exit(output.totals.failed ? 1 : 0)
