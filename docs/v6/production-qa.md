# V6 production real-user QA — `2066096`

Date: 2026-12-10  
Target: <https://govinda-journey.vercel.app>  
Observed production asset: `assets/index-BHoPzhI8.js`  
Harness: `scripts/v6/qa/production.mjs`  
Evidence JSON: `docs/v6/qa-evidence/production-2066096-desktop.json`, `docs/v6/qa-evidence/production-2066096-mobile.json`

## Method and mutation boundary

The production harness uses fresh Chrome profiles and raw CDP input. It does **not** call `window.__v6.teleport` or any game-state mutator, and it does not seed or edit localStorage. All movement is produced by real keyboard/pointer-lock mouse input on desktop or real touch joystick/lookpad input on mobile. Route selection is only a QA-side planner over the same static collision data; the browser still performs the actual movement, collision, prompting, dialogue, mechanics, saving, and reloading.

Read-only production probes are limited to `window.__v6.state()`, `window.__v6.position()`, `window.__v6.chapters()`, `window.__v6.perf()`, `window.__v6EnginePerf.state()`, DOM state, and localStorage values. Dialog confirmations are accepted through CDP's JavaScript-dialog handling, matching a user pressing OK.

## Exact results

| viewport | checks | passed | failed | chapters/mechanics | elapsed |
|---|---:|---:|---:|---:|---:|
| desktop 1440×900 | 62 | 60 | 2 | 28/28 checks, 8/8 chapters complete | 159.8s |
| mobile 390×844 | 61 | 61 | 0 | 28/28 checks, 8/8 chapters complete | 149.8s |
| combined | 123 | 121 | 2 | 56/56 checks, 8/8 chapters on both | — |

The two desktop failures are the same underlying minor pointer-lock defect: one explicit regression check plus the final zero-page-errors rollup. There are no mobile failures and no console errors on either viewport.

| area | desktop | mobile |
|---|---:|---:|
| production first load/boot | PASS | PASS |
| hardware WebGL renderer | PASS | PASS |
| first-load menu/control copy | PASS 3/3 | PASS 3/3 |
| movement/jump/look controls | PASS 3/3 | PASS 3/3 |
| immediate pointer-lock reacquisition error handling | **FAIL** | N/A |
| continue/start-over positional save | PASS 3/3 | PASS 3/3 |
| pause/resume/reset | PASS 3/3 | PASS 3/3 |
| mute persistence/unmute | PASS 3/3 | PASS 3/3 |
| initial journal open/facts/links/close | PASS 3/3 | PASS 3/3 |
| all chapter prompts/mechanics/completion | PASS 28/28 | PASS 28/28 |
| final overlay visible/links/buttons/keep-walking | PASS 4/4 | PASS 4/4 |
| final journal facts/links/close | PASS 3/3 | PASS 3/3 |
| final chapter+position reload resume | PASS | PASS |
| finished overlay state after reload | PASS | PASS |
| console errors | 0 | 0 |
| page errors | 3 same SecurityError | 0 |

Production first-load app boot was 1,037ms desktop and 268ms mobile in these fresh headless profiles. Both viewports used the live game canvas with hardware WebGL2 renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`.

## Real end-to-end path validation

Both fresh profiles completed the critical journey through real input:

- origin lamps 0/1/2 and younger echo,
- all three IIT artifacts,
- weekend build-order mechanic,
- all three ALive sensors,
- Sign-Flow sign/action matching,
- Ent shard balancing,
- Co-Agent evidence drafting,
- workshop question completion,
- final completion overlay and final journal.

This also exercises real bridge/gate traversal because the harness never teleports: after each chapter completes, subsequent movement must physically cross the newly opened bridge into the next zone.

## Reload-resume integrity

Completion-state restoration is fixed in the live `2066096` production asset and passes on both viewports.

- desktop: 8/8 chapters restored exactly at `(x=-0.04452350141866143, z=-310.8882098266014)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload;
- mobile: 8/8 chapters restored exactly at `(x=-0.04999996316308455, z=-311.01903441978277)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload.

## Defect classification

### Minor — immediate pointer-lock reacquisition creates an unhandled SecurityError

**Status in live `2066096`:** reproduced deterministically on desktop.  
**Impact:** if a user clicks the canvas immediately after browser pointer lock is released, Chrome rejects the acquisition promise and the game logs `SecurityError: Pointer lock cannot be acquired immediately after the user has exited the lock.` The browser still refuses that immediate acquisition for security reasons, so catching the promise cannot make that first click succeed; the user clicks again after a short interval. This is not a blocker or major gameplay defect, but it is real console/page-error noise and can confuse automation that never retries.

**Deterministic reproduction:**

1. Start the game on desktop and acquire pointer lock.
2. Press Escape; confirm `document.pointerLockElement` becomes null.
3. Click the canvas within about 100ms.
4. Observe the unhandled `SecurityError` promise rejection.

**Exact evidence:** `lockedBeforeEscape=true`, `exitedPointerLock=true`, error `SecurityError: Pointer lock cannot be acquired immediately after the user has exited the lock.` The final desktop rollup recorded three instances of this same error because the harness correctly retried pointer-lock acquisition like a user clicking again.

**Tiny runtime fix applied in this lane:** catch the best-effort pointer-lock promise in `src/v6/engine/FirstPersonPlayer.tsx`:

```ts
const request = dom.requestPointerLock?.()
request?.catch?.(() => {})
```

This intentionally does not retry automatically or suppress other errors; it only prevents the expected browser security rejection from becoming an unhandled page exception.

**Focused local proof after the fix:** PASS — real CDP input acquired pointer lock, real Escape exited it, an immediate canvas click produced zero page exceptions (`immediateErrors=[]`). TypeScript and production build also pass.

## Harness fixes in this lane

These were harness/documentation fixes, not runtime behavior changes:

- mobile menu control-copy validation now expects the mobile-specific copy (`Left stick`, `Drag right side`, `Journal`) instead of desktop Shift/J copy;
- production boot evidence records the deployed asset URL;
- desktop navigation now retries pointer-lock acquisition like a real user clicking again, preventing one expected browser rejection from cascading into false navigation failures;
- interaction failures now retain navigation endpoint/remaining-distance diagnostics;
- an explicit deterministic immediate-reacquisition regression check was added so the real minor issue remains covered even though normal navigation retries.

## Lane validation

- `node --check scripts/v6/qa/production.mjs`: PASS
- `npx tsc -p . --noEmit`: PASS
- `npm run build`: PASS in 6.20s
- focused local real-CDP pointer-lock proof: PASS (`lockedBefore=true`, `exited=true`, `immediateErrors=[]`)

## Harness notes

- `window.__v6.perf()` currently returns `null` at boot, while `window.__v6EnginePerf.state()` is available and confirms fixed-step state. This is diagnostic visibility only, not a user-facing failure.
- Mobile pause/journal/use/jump/lookpad hit targeting passed in production with real touch input.
- No interaction-density prompt blockage reproduced during the real no-teleport path.
- Earlier `66bae62` evidence remains in `production-66bae62-*.json`; its major completion-restore defect is fixed and passing in the current `2066096` asset.
