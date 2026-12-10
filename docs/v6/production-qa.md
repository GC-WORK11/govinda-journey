# V6 production real-user QA — live `_rYI8toB` → `DzGuctlt` assets

Date: 2026-12-10
Target: <https://govinda-journey.vercel.app>
Current observed production asset: `assets/index-DzGuctlt.js`, loading game chunk `assets/V6App-C17a7fTz.js`
Harness: `scripts/v6/qa/production.mjs`
Current evidence JSON: `docs/v6/qa-evidence/production-DzGuctlt-desktop.json`, `docs/v6/qa-evidence/production-DzGuctlt-mobile.json`, `docs/v6/qa-evidence/production-DzGuctlt-desktop-play-again.json`, `docs/v6/qa-evidence/production-DzGuctlt-mobile-play-again.json`

## Method and mutation boundary

The production harness uses fresh Chrome profiles and raw CDP input. It does **not** call `window.__v6.teleport` or any game-state mutator, and it does not seed or edit localStorage. All movement is produced by real keyboard/pointer-lock mouse input on desktop or real touch joystick/lookpad input on mobile. Route selection is only a QA-side planner over the same static collision data; the browser still performs the actual movement, collision, prompting, dialogue, mechanics, saving, and reloading.

Read-only production probes are limited to `window.__v6.state()`, `window.__v6.position()`, `window.__v6.chapters()`, `window.__v6.perf()`, `window.__v6EnginePerf.state()`, DOM state, and localStorage values. Dialog confirmations are accepted through CDP's JavaScript-dialog handling, matching a user pressing OK.

## Exact current-production results

| viewport and finale action | checks | passed | failed | chapters/mechanics | elapsed |
|---|---:|---:|---:|---:|---:|
| desktop 1440×900, keep-walking | 62 | 62 | 0 | 28/28 checks, 8/8 chapters complete | 191.0s |
| mobile 390×844, keep-walking | 61 | 61 | 0 | 28/28 checks, 8/8 chapters complete | 148.8s |
| desktop 1440×900, play-again | 57 | 57 | 0 | 28/28 checks, 8/8 chapters complete | 157.0s |
| mobile 390×844, play-again | 56 | 56 | 0 | 28/28 checks, 8/8 chapters complete | 147.1s |
| all current production runs | 236 | 236 | 0 | 112/112 chapter/mechanic checks | — |

Every check passes on the current live `DzGuctlt` asset. There are zero console errors and zero page errors in all four fresh-profile real-input runs.

| area | desktop | mobile |
|---|---:|---:|
| production first load/boot | PASS | PASS |
| hardware WebGL renderer | PASS | PASS |
| first-load menu/control copy | PASS 3/3 | PASS 3/3 |
| movement/jump/look controls | PASS 3/3 | PASS 3/3 |
| immediate pointer-lock reacquisition error handling | PASS | N/A |
| continue/start-over positional save | PASS 3/3 | PASS 3/3 |
| pause/resume/reset | PASS 3/3 | PASS 3/3 |
| mute persistence/unmute | PASS 3/3 | PASS 3/3 |
| initial journal open/facts/links/close | PASS 3/3 | PASS 3/3 |
| all chapter prompts/mechanics/completion | PASS 28/28 | PASS 28/28 |
| final overlay visible/links/buttons/keep-walking | PASS 4/4 | PASS 4/4 |
| final overlay destructive play-again reset | PASS | PASS |
| final journal facts/links/close | PASS 3/3 | PASS 3/3 |
| final chapter+position reload resume | PASS | PASS |
| finished overlay state after reload | PASS | PASS |
| console errors | 0 | 0 |
| page errors | 0 | 0 |

Production first-load app boot was 1,071ms desktop and 960ms mobile in the primary fresh-headless runs. Both viewports used the live game canvas with hardware WebGL2 renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`.

## Real end-to-end path validation

Every fresh profile completed the critical journey through real input:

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

## Finale buttons and reload-resume integrity

**Keep walking** passed on desktop and mobile. **Play again** also passed on desktop and mobile in the current live asset: after the real button click/tap, the overlay disappeared, phase returned to `playing`, `finished=false`, flags/chapters were both empty, and the player reset exactly to `(x=0, z=10.5)`.

Completion-state restoration passes on both viewports:

- desktop: 8/8 chapters restored exactly at `(x=-0.04511823030400473, z=-310.86622958138327)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload;
- mobile: 8/8 chapters restored exactly at `(x=-0.050000098322127796, z=-311.0190265319519)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload.

## Defect classification

### Open defects

None. No blocker, major, or minor defect remains open in the current live `DzGuctlt` asset.

### Fixed minor defect — immediate pointer-lock reacquisition SecurityError

The prior `_rYI8toB` live asset reproduced a deterministic minor desktop defect: clicking the canvas within about 100ms after pointer-lock exit produced an unhandled `SecurityError: Pointer lock cannot be acquired immediately after the user has exited the lock.` Direct inspection of that older game chunk confirmed unguarded `requestPointerLock` calls.

The current `DzGuctlt` asset contains guarded best-effort acquisition at both call sites:

```ts
const request = dom.requestPointerLock?.()
request?.catch?.(() => {})
```

The deterministic real-input production regression now passes exactly: `lockedBeforeEscape=true`, `exitedPointerLock=true`, `errors=[]`; final zero-console-error and zero-page-error rollups also pass on desktop and mobile.

## Harness fixes in this lane

These were harness/documentation fixes, not production-behavior changes:

- mobile menu control-copy validation now expects the mobile-specific copy (`Left stick`, `Drag right side`, `Journal`) instead of desktop Shift/J copy;
- production boot evidence records the deployed asset URL;
- desktop navigation retries pointer-lock acquisition like a real user clicking again, preventing one expected browser rejection from cascading into false navigation failures;
- interaction failures retain navigation endpoint/remaining-distance diagnostics;
- an explicit deterministic immediate-reacquisition regression check keeps the pointer-lock issue covered;
- the engine performance probe waits briefly for first render instead of racing application startup.

## Lane validation

- `node --check scripts/v6/qa/production.mjs`: PASS
- `npx tsc -p . --noEmit`: PASS
- `npm run build`: PASS in 6.39s after rebasing onto `11b3962`
- `node scripts/v6/perf/collision-contracts.mjs`: PASS — 14,000/14,000 exact samples, 2,921,940 resolutions/s while parallel production browser QA was active
- focused local real-CDP pointer-lock proof before deployment: PASS (`lockedBefore=true`, `exited=true`, `immediateErrors=[]`); current production now proves the same behavior live

## Harness notes and baseline gap

- `window.__v6.perf()` is still `null` during the first instant after boot because `PerfGovernor` publishes only after its first sampling window; `window.__v6EnginePerf.state()` is available and confirms fixed-step state. This is diagnostic visibility only, not a user-facing failure.
- Mobile pause/journal/use/jump/lookpad hit targeting passed in production with real touch input.
- No interaction-density prompt blockage reproduced during the real no-teleport path.
- Exact upstream commit for the `DzGuctlt` asset is not confirmed from the hash alone. Direct asset inspection confirms guarded pointer-lock acquisition, mobile affordance copy (`Tap Use`, `Tap to close`), and pause copy including `P — pause`.
- `origin/v6-life-game` is at `11b3962` (`Honor reduced camera motion`), which was committed after the observed production deployment timestamp; whether equivalent reduced-motion behavior is in the asset is not asserted. The evidence above is an exact measurement of the live asset, not a claim about the newest undeployed upstream commit.
- Historical `_rYI8toB` evidence remains in `production-rYI8toB-*.json`: those runs were 232/236 with the four failures all caused by the now-fixed pointer-lock defect. Earlier `66bae62`/`2066096` evidence also remains; the former major completion-restore defect is fixed and passing in the current live asset.
