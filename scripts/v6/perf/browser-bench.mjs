#!/usr/bin/env node
// Browser perf QA for the isolated V6 engine harness. Uses Chrome DevTools Protocol directly;
// no puppeteer dependency and no changes to shared app files.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const outPath = process.argv[2] || '/tmp/v6-engine-browser-perf.json'
const seconds = Number(process.argv[3] || 6)
const vitePort = Number(process.env.V6_VITE_PORT || 5193)
const debugPort = Number(process.env.V6_CDP_PORT || 9227)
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
    return promise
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

async function controlEvidence(cdp, mobile) {
  await cdp.eval('window.__v6Perf.autopilot(false); window.__v6Perf.resetPlayer(); true')
  await sleep(150)
  const beforeKey = await cdp.eval('window.__v6Perf.state().pos')
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87 })
  await sleep(420)
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87 })
  await sleep(120)
  const afterKey = await cdp.eval('window.__v6Perf.state().pos')
  const keyboardZDelta = afterKey.z - beforeKey.z
  const keyboardPass = keyboardZDelta < -0.35

  await cdp.eval('window.__v6Perf.resetPlayer(); true')
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87 })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 })
  await sleep(220)
  const afterQuick = await cdp.eval('window.__v6Perf.state().pos')
  const quickTapZDelta = afterQuick.z - 10
  const quickTapPass = quickTapZDelta < -0.05

  let mouseYawDelta = null, pointerLocked = null, mouseLookPass = null
  if (!mobile) {
    await cdp.eval('window.__v6Perf.resetPlayer(); true')
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 100, y: 100, button: 'left', clickCount: 1 })
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 100, y: 100, button: 'left', clickCount: 1 })
    await sleep(180)
    const beforeLook = await cdp.eval('window.__v6Perf.state()')
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 140, y: 100, button: 'none' })
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 180, y: 100, button: 'none' })
    await sleep(160)
    const afterLook = await cdp.eval('window.__v6Perf.state()')
    mouseYawDelta = afterLook.yaw - beforeLook.yaw
    pointerLocked = !!afterLook.pointerLocked
    mouseLookPass = pointerLocked && Math.abs(mouseYawDelta) > 0.01
  }

  let touchPass = null, touchZDelta = null
  if (mobile) {
    await cdp.eval('window.__v6Perf.resetPlayer(); true')
    await sleep(120)
    const beforeTouch = await cdp.eval('window.__v6Perf.state().pos')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 80, y: 700, id: 1 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 80, y: 640, id: 1 }] })
    await sleep(420)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await sleep(120)
    const afterTouch = await cdp.eval('window.__v6Perf.state().pos')
    touchZDelta = afterTouch.z - beforeTouch.z
    touchPass = touchZDelta < -0.25
  }
  await cdp.eval('window.__v6Perf.resetPlayer(); window.__v6Perf.autopilot(true); true')
  return { keyboardZDelta, keyboardPass, quickTapZDelta, quickTapPass, mouseYawDelta, pointerLocked, mouseLookPass, touchZDelta, touchPass }
}

async function measureViewport(cdp, name, width, height, mobile) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile })
  if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${vitePort}/src/v6/perf/index.html` })
  const t0 = Date.now()
  for (;;) {
    const ready = await cdp.eval('!!window.__v6Perf').catch(() => false)
    if (ready) break
    if (Date.now() - t0 > 15000) throw new Error('v6 harness did not expose __v6Perf')
    await sleep(250)
  }
  await sleep(500)
  const qualityTest = await cdp.eval('window.__v6Perf.qualityTest()')
  const qualityPass = qualityTest.degraded === 'balanced' && qualityTest.recovered === 'high'
  const controls = await controlEvidence(cdp, mobile)
  await sleep(180)
  await cdp.eval('window.__v6Perf.autopilot(true); window.__v6Perf.reset(); true')
  await sleep(seconds * 1000)
  const sample = await cdp.eval('({summary: window.__v6Perf.summary(), renderer: window.__v6Perf.renderer(), state: window.__v6Perf.state(), nav: {dpr: devicePixelRatio, ua: navigator.userAgent}})')
  return { name, width, height, mobile, qualityTest, qualityPass, controls, ...sample }
}

const vite = spawn(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(vitePort), '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
let viteLog = ''
vite.stdout.on('data', (d) => { viteLog += String(d) })
vite.stderr.on('data', (d) => { viteLog += String(d) })
let chrome = null
let cdp = null
try {
  await waitHttp(`http://127.0.0.1:${vitePort}/src/v6/perf/index.html`, 20000).catch((e) => { throw new Error(e.message + '\n' + viteLog.slice(-800)) })
  chrome = await launchChrome()
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()
  const page = targets.find((t) => t.type === 'page')
  if (!page) throw new Error('no Chrome page target')
  cdp = new CDP(page.webSocketDebuggerUrl)
  await cdp.send('Runtime.enable')
  await cdp.send('Page.enable')
  const desktop = await measureViewport(cdp, 'desktop-unlocked', 1440, 900, false)
  const mobile = await measureViewport(cdp, 'mobile-unlocked', 390, 844, true)
  const consoleErrors = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length
  const result = {
    at: new Date().toISOString(), gpuMode, seconds, desktop, mobile, consoleErrors,
    pass: !consoleErrors && desktop.summary.frameMsP95 < 8.33 && desktop.summary.drawCallsP50 > 0 && desktop.state.step > 0 && desktop.controls.keyboardPass && desktop.controls.quickTapPass && desktop.controls.mouseLookPass && mobile.controls.keyboardPass && mobile.controls.quickTapPass && mobile.controls.touchPass && desktop.state.interactionSeen === 'perf-node' && mobile.state.interactionSeen === 'perf-node',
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
