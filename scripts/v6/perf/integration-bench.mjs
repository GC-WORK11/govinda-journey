#!/usr/bin/env node
// Real composed-world V6 browser QA. Uses raw Chrome DevTools Protocol; no puppeteer dependency.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const outPath = process.argv[2] || '/tmp/v6-integration-perf.json'
const seconds = Number(process.argv[3] || 5)
const vitePort = Number(process.env.V6_VITE_PORT || 5194)
const debugPort = Number(process.env.V6_CDP_PORT || 9228)
const gpuMode = process.env.V6_CHROME_GPU || 'hardware'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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
      } else if (msg.method) this.events.push(msg)
    }
  }
  async send(method, params = {}) {
    await this.opened
    const id = ++this.id
    const promise = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }))
    this.ws.send(JSON.stringify({ id, method, params }))
    try { return await promise } catch (error) {
      console.error('CDP failure', method, JSON.stringify(params), error?.message || error)
      throw error
    }
  }
  async eval(expression, awaitPromise = false) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise })
    if (r.exceptionDetails) throw new Error('browser eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 300))
    return r.result?.value
  }
  close() { try { this.ws.close() } catch {} }
}

async function launchChrome() {
  const gpuArgs = gpuMode === 'swiftshader'
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=gl-egl']
  const chrome = spawn('google-chrome', [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio',
    `--remote-debugging-port=${debugPort}`, '--remote-allow-origins=*', '--window-size=1440,900',
    '--disable-frame-rate-limit', '--disable-gpu-vsync', ...gpuArgs, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  let stderr = ''
  chrome.stderr.on('data', (d) => { stderr += String(d) })
  await waitHttp(`http://127.0.0.1:${debugPort}/json/version`, 15000).catch((e) => { chrome.kill(); throw new Error(e.message + '\n' + stderr.slice(-600)) })
  return chrome
}

async function clickSelector(cdp, selector, mobileTouch = false) {
  const rect = await cdp.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height } })()`)
  if (!rect) return null
  if (mobileTouch) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x, y: rect.y, id: 1 }] })
    await sleep(35)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: rect.x, y: rect.y, id: 1 }] })
  } else {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y, button: 'none' })
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 })
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 })
  }
  return rect
}

async function resetPlayer(cdp) {
  await cdp.eval('window.__v6.teleport(4, 10.5, 0); true')
  await sleep(170)
}

async function key(cdp, type, code = 'KeyW', keyName = 'w', vkey = 87) {
  await cdp.send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: vkey, nativeVirtualKeyCode: vkey })
}

async function controlEvidence(cdp, mobile) {
  await resetPlayer(cdp)
  const beforeKey = await cdp.eval('window.__v6.position()')
  await key(cdp, 'keyDown')
  await sleep(430)
  await key(cdp, 'keyUp')
  await sleep(130)
  const afterKey = await cdp.eval('window.__v6.position()')
  const keyboardZDelta = afterKey.z - beforeKey.z
  const keyboardPass = keyboardZDelta < -0.35

  await resetPlayer(cdp)
  const beforeQuick = await cdp.eval('window.__v6.position()')
  await key(cdp, 'keyDown')
  await key(cdp, 'keyUp')
  await sleep(230)
  const afterQuick = await cdp.eval('window.__v6.position()')
  const quickTapZDelta = afterQuick.z - beforeQuick.z
  const quickTapPass = quickTapZDelta < -0.05

  await cdp.eval('window.__v6.teleport(-8.3, -1.4, 0); true')
  await sleep(180)
  await key(cdp, 'keyDown')
  await sleep(760)
  await key(cdp, 'keyUp')
  await sleep(100)
  const blocked = await cdp.eval('window.__v6.position()')
  await key(cdp, 'keyDown', 'KeyD', 'd', 68)
  await sleep(420)
  await key(cdp, 'keyUp', 'KeyD', 'd', 68)
  await sleep(100)
  const slid = await cdp.eval('window.__v6.position()')
  const collisionZ = blocked.z
  const collisionXDelta = slid.x - blocked.x
  const collisionPass = collisionZ > -2.48 && collisionZ < -1.75 && collisionXDelta > 0.15

  await cdp.eval('window.__v6.teleport(4, 8.5, 0); true')
  await sleep(220)
  const promptId = await cdp.eval('window.__v6.state().prompt?.id || null')
  await key(cdp, 'keyDown', 'KeyE', 'e', 69)
  await key(cdp, 'keyUp', 'KeyE', 'e', 69)
  await sleep(180)
  const dialogueOpened = await cdp.eval('!!window.__v6.state().dialogue')
  const interactionFlag = await cdp.eval(`!!window.__v6.state().flags['origin-lamp-1']`)
  await clickSelector(cdp, '.v6-dialogue', mobile)
  await sleep(140)
  const dialogueClosed = await cdp.eval('!window.__v6.state().dialogue')
  const interactionPass = promptId === 'origin-lamp-1' && dialogueOpened && interactionFlag && dialogueClosed
  const interactionDetails = { promptId, dialogueOpened, interactionFlag, dialogueClosed }

  await resetPlayer(cdp)
  await key(cdp, 'keyDown', 'Space', ' ', 32)
  await key(cdp, 'keyUp', 'Space', ' ', 32)
  await sleep(210)
  const jumpMid = await cdp.eval('window.__v6EnginePerf.state()')
  await sleep(650)
  const jumpEnd = await cdp.eval('window.__v6EnginePerf.state()')
  const jumpRise = jumpMid.y - 1.62
  const jumpPass = jumpRise > 0.2 && jumpEnd.grounded && Math.abs(jumpEnd.y - 1.62) < 0.02

  let mouseYawDelta = null, pointerLocked = null, mouseLookPass = null
  if (!mobile) {
    await resetPlayer(cdp)
    const canvas = await clickSelector(cdp, '.v6-canvas canvas', false)
    await sleep(180)
    const beforeLook = await cdp.eval('window.__v6EnginePerf.state()')
    const x = canvas?.x ?? 100
    const y = canvas?.y ?? 100
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + 40, y, button: 'none' })
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + 80, y, button: 'none' })
    await sleep(170)
    const afterLook = await cdp.eval('window.__v6EnginePerf.state()')
    mouseYawDelta = afterLook.yaw - beforeLook.yaw
    pointerLocked = !!afterLook.pointerLocked
    mouseLookPass = pointerLocked && Math.abs(mouseYawDelta) > 0.01
  }

  let touchPass = null, touchZDelta = null
  if (mobile) {
    await resetPlayer(cdp)
    const stick = await cdp.eval(`(() => { const e = document.querySelector('.v6-stick'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height } })()`)
    const beforeTouch = await cdp.eval('window.__v6.position()')
    if (stick) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 1 }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.32, id: 1 }] })
      await sleep(430)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: stick.x, y: stick.y - stick.height * 0.32, id: 1 }] })
      await sleep(140)
    }
    const afterTouch = await cdp.eval('window.__v6.position()')
    touchZDelta = afterTouch.z - beforeTouch.z
    touchPass = !!stick && touchZDelta < -0.2
  }
  return { keyboardZDelta, keyboardPass, quickTapZDelta, quickTapPass, collisionZ, collisionXDelta, collisionPass, promptId, interactionPass, interactionDetails, jumpRise, jumpPass, mouseYawDelta, pointerLocked, mouseLookPass, touchZDelta, touchPass }
}

async function measureViewport(cdp, name, width, height, mobile) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile })
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 2 })
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${vitePort}/` })
  const t0 = Date.now()
  for (;;) {
    const ready = await cdp.eval('!!(window.__v6 && window.__v6EnginePerf)').catch(() => false)
    if (ready) break
    if (Date.now() - t0 > 20000) throw new Error('composed v6 app did not expose __v6/__v6EnginePerf')
    await sleep(250)
  }
  await sleep(450)
  await clickSelector(cdp, '.v6-start .v6-primary', mobile)
  await sleep(650)
  const phase = await cdp.eval('window.__v6.state().phase')
  const controls = await controlEvidence(cdp, mobile)

  await resetPlayer(cdp)
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {})
  const beforeMeasure = await cdp.eval('window.__v6.position()')
  await key(cdp, 'keyDown')
  await sleep(80)
  await cdp.eval('window.__v6EnginePerf.reset(); true')
  await sleep(seconds * 1000)
  await key(cdp, 'keyUp')
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {})
  await sleep(140)
  const afterMeasure = await cdp.eval('window.__v6.position()')
  const movementZDelta = afterMeasure.z - beforeMeasure.z
  const sample = await cdp.eval('({summary: window.__v6EnginePerf.summary(), renderer: window.__v6EnginePerf.renderer(), state: window.__v6EnginePerf.state(), game: { quality: window.__v6.state().quality, currentChapter: window.__v6.state().currentChapter }, nav: { dpr: devicePixelRatio, ua: navigator.userAgent }})')
  return { name, width, height, mobile, phase, controls, movementZDelta, ...sample }
}

const vite = spawn(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(vitePort), '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
let viteLog = ''
vite.stdout.on('data', (d) => { viteLog += String(d) })
vite.stderr.on('data', (d) => { viteLog += String(d) })
let chrome = null
let cdp = null
try {
  await waitHttp(`http://127.0.0.1:${vitePort}/`, 20000).catch((e) => { throw new Error(e.message + '\n' + viteLog.slice(-800)) })
  chrome = await launchChrome()
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()
  const page = targets.find((t) => t.type === 'page')
  if (!page) throw new Error('no Chrome page target')
  cdp = new CDP(page.webSocketDebuggerUrl)
  await cdp.send('Runtime.enable')
  await cdp.send('Page.enable')
  await cdp.send('Log.enable')
  const desktop = await measureViewport(cdp, 'desktop-composed-unlocked', 1440, 900, false)
  const mobile = await measureViewport(cdp, 'mobile-composed-unlocked', 390, 844, true)
  const exceptionEvents = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown')
  const exceptions = exceptionEvents.length
  const exceptionMessages = exceptionEvents.slice(0, 5).map((e) => e.params?.exceptionDetails?.exception?.description || e.params?.exceptionDetails?.text || 'unknown')
  const consoleErrors = cdp.events.filter((e) => e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error').length
  const result = {
    at: new Date().toISOString(), gpuMode, seconds, desktop, mobile, exceptions, exceptionMessages, consoleErrors,
    pass: exceptions === 0 && consoleErrors === 0 &&
      desktop.phase === 'playing' && mobile.phase === 'playing' &&
      desktop.summary.frames > 100 && mobile.summary.frames > 100 &&
      desktop.summary.frameMsP95 < 8.33 && mobile.summary.frameMsP95 < 8.33 &&
      desktop.summary.drawCallsP50 > 0 && mobile.summary.drawCallsP50 > 0 &&
      desktop.movementZDelta < -0.5 && mobile.movementZDelta < -0.5 &&
      desktop.controls.keyboardPass && desktop.controls.quickTapPass && desktop.controls.collisionPass && desktop.controls.interactionPass && desktop.controls.jumpPass && desktop.controls.mouseLookPass &&
      mobile.controls.keyboardPass && mobile.controls.quickTapPass && mobile.controls.collisionPass && mobile.controls.interactionPass && mobile.controls.jumpPass && mobile.controls.touchPass,
  }
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result, null, 2))
  if (!result.pass) process.exitCode = 1
} finally {
  try { cdp?.close() } catch {}
  try { chrome?.kill() } catch {}
  try { vite.kill() } catch {}
}
