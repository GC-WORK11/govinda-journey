#!/usr/bin/env node
/** Tiny dependency-free Chrome DevTools Protocol client used by the v6 visual audit lane. */

export async function connectPage({ port = 29229, preferLocalhost = true } = {}) {
  const targets = await fetch(`http://localhost:${port}/json/list`).then((res) => res.json())
  const pages = targets.filter((target) => target.type === 'page')
  const target = (preferLocalhost && pages.find((page) => page.url.includes('localhost:5190'))) || pages[0]
  if (!target) throw new Error('no Chrome page target found')
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.onopen = resolve
    ws.onerror = reject
  })
  return new CdpPage(ws, target)
}

export class CdpPage {
  constructor(ws, target) {
    this.ws = ws
    this.target = target
    this.id = 0
    this.pending = new Map()
    this.listeners = new Map()
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id)
        clearTimeout(timer)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(JSON.stringify(msg.error)))
        else resolve(msg.result)
      } else if (msg.method) {
        const listeners = this.listeners.get(msg.method) || []
        for (const listener of listeners.splice(0)) listener(msg.params)
        if (listeners.length) this.listeners.set(msg.method, listeners)
        else this.listeners.delete(msg.method)
      }
    }
  }

  send(method, params = {}, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      const callId = ++this.id
      const timer = setTimeout(() => {
        if (this.pending.has(callId)) {
          this.pending.delete(callId)
          reject(new Error(`CDP timeout: ${method}`))
        }
      }, timeoutMs)
      this.pending.set(callId, { resolve, reject, timer })
      this.ws.send(JSON.stringify({ id: callId, method, params }))
    })
  }

  once(method, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`CDP event timeout: ${method}`)), timeoutMs)
      const listeners = this.listeners.get(method) || []
      listeners.push((params) => {
        clearTimeout(timer)
        resolve(params)
      })
      this.listeners.set(method, listeners)
    })
  }

  async init() {
    await this.send('Page.enable')
    await this.send('Runtime.enable')
    await this.send('Input.setIgnoreInputEvents', { ignore: false }).catch(() => {})
  }

  async navigate(url) {
    const loaded = this.once('Page.loadEventFired', 25000)
    await this.send('Page.navigate', { url })
    await loaded
  }

  async evaluate(expression, { awaitPromise = false, timeout = 20000 } = {}) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true,
      timeout,
    }, timeout + 3000)
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'page evaluation failed')
    return res.result?.value
  }

  async screenshot(path) {
    const shot = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, 30000)
    const { writeFileSync } = await import('node:fs')
    writeFileSync(path, Buffer.from(shot.data, 'base64'))
  }

  async setViewport({ width, height, mobile = false, deviceScaleFactor = 1, touch = false }) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile,
    })
    await this.send('Emulation.setTouchEmulationEnabled', {
      enabled: touch,
      maxTouchPoints: touch ? 5 : 1,
    }).catch(() => {})
  }

  async clearViewport() {
    await this.send('Emulation.clearDeviceMetricsOverride').catch(() => {})
    await this.send('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(() => {})
  }

  async keyDown(key) {
    const spec = keySpec(key)
    await this.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...spec })
  }

  async keyUp(key) {
    const spec = keySpec(key)
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...spec })
  }

  async holdKey(key, ms) {
    await this.keyDown(key)
    await sleep(ms)
    await this.keyUp(key)
  }

  close() {
    try { this.ws.close() } catch { /* already closed */ }
  }
}

function keySpec(key) {
  const normalized = key.length === 1 ? key.toLowerCase() : key
  const codes = {
    w: ['KeyW', 87], a: ['KeyA', 65], s: ['KeyS', 83], d: ['KeyD', 68],
    e: ['KeyE', 69], j: ['KeyJ', 74], shift: ['ShiftLeft', 16], ' ': ['Space', 32],
  }
  const [code, windowsVirtualKeyCode] = codes[normalized] || [normalized, normalized.charCodeAt(0)]
  return { key: normalized, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode }
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
