let installed = false

/**
 * Touch overlay lanes call setPointerCapture directly. Some mobile/headless browser paths
 * reject capture even though the gesture remains fully usable without it. Capture is an
 * optimization, not a correctness requirement, so install one narrow guard that preserves
 * normal behavior and turns only that optional failure into a no-op.
 */
export function installPointerCaptureGuard() {
  if (installed || typeof Element === 'undefined') return
  installed = true
  const original = Element.prototype.setPointerCapture
  if (!original) return
  Element.prototype.setPointerCapture = function guardedSetPointerCapture(pointerId: number) {
    try { original.call(this, pointerId) } catch { /* capture is optional for touch controls */ }
  }
}
