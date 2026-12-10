# V6 production real-user QA — `66bae62`

Date: 2026-12-10  
Target: <https://govinda-journey.vercel.app>  
Production deployment reported by parent: `dpl_HVXi1Q5b3NppSR1PQPxXCAgW9fDu` (`66bae62`)  
Harness: `scripts/v6/qa/production.mjs`  
Evidence JSON: `docs/v6/qa-evidence/production-66bae62-desktop.json`, `docs/v6/qa-evidence/production-66bae62-mobile.json`

## Method and mutation boundary

The production harness uses fresh Chrome profiles and raw CDP input. It does **not** call `window.__v6.teleport` or any game-state mutator. All movement is produced by real keyboard input on desktop or real touch joystick input on mobile. Route selection is only a QA-side planner over the same static collision data; the browser still performs the actual movement, collision, prompting, dialogue, mechanics, saving, and reloading.

Read-only production probes are limited to `window.__v6.state()`, `window.__v6.position()`, `window.__v6.chapters()`, `window.__v6.perf()`, `window.__v6EnginePerf.state()`, DOM state, and localStorage values. Desktop mouse look and mobile joystick/use/jump/lookpad input are real input events. Dialog confirmations are accepted through CDP's JavaScript-dialog handling, matching a user pressing OK.

## Exact results

| viewport | checks | passed | failed | chapters/mechanics | elapsed |
|---|---:|---:|---:|---:|---:|
| desktop 1440×900 | 61 | 60 | 1 | 28/28 checks, 8/8 chapters complete | 108.4s |
| mobile 390×844 | 61 | 60 | 1 | 28/28 checks, 8/8 chapters complete | 156.8s |
| combined | 122 | 120 | 2 | 56/56 checks, 8/8 chapters on both | — |

The same single production defect reproduces once per viewport; there are no other failures.

| area | desktop | mobile |
|---|---:|---:|
| production first load/boot | PASS | PASS |
| hardware WebGL renderer | PASS | PASS |
| first-load menu/control copy | PASS 3/3 | PASS 3/3 |
| movement/jump/look controls | PASS 3/3 | PASS 3/3 |
| continue/start-over positional save | PASS | PASS |
| pause/resume/reset | PASS | PASS |
| mute persistence/unmute | PASS 3/3 | PASS 3/3 |
| initial journal open/facts/links/close | PASS 3/3 | PASS 3/3 |
| all chapter prompts/mechanics/completion | PASS 28/28 | PASS 28/28 |
| final overlay visible/links/buttons/keep-walking | PASS 4/4 | PASS 4/4 |
| final journal facts/links/close | PASS 3/3 | PASS 3/3 |
| final chapter+position reload resume | PASS | PASS |
| finished overlay state after reload | **FAIL** | **FAIL** |
| console errors | 0 | 0 |
| page errors | 0 | 0 |

Production first-load app boot was 370ms desktop and 573ms mobile in these headless runs. Both viewports used the live game canvas with hardware WebGL2 renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`.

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

## Defect classification

### Major — completed-game `finished` state does not survive reload

**Status in live `66bae62`:** reproduced on desktop and mobile.  
**Impact:** chapter progress and position restore correctly, but the completion overlay is lost forever after a reload. The user can no longer see the finale buttons/links in that browser profile even though all eight chapters remain complete. This is not a blocker because the game remains playable and journal links remain available, but it violates reload-resume integrity for the completion state.

**Reproduction:**

1. Open the production URL in a fresh browser profile.
2. Complete all eight chapters through normal play.
3. Observe the finale overlay and choose **Keep walking** (overlay dismisses correctly).
4. Wait for the positional save interval, reload the page, and choose **Continue the journey**.
5. Expected: completed-game state is restored, or the finale remains reachable. Actual: `finished` becomes `false` and `.v6-finale` is absent.

**Observed evidence:**

- desktop: `finishedBefore=true`, `finishedAfter=false`, `finaleVisible=false`; 8/8 chapters restored and position restored exactly at `(x=-0.03623041434102311, z=-310.6843770083879)`;
- mobile: same state transition; 8/8 chapters restored and position restored exactly at `(x=-0.049924201277885105, z=-310.7352321854272)`.

**Source-level cause before the lane fix:** `src/v6/state.ts` initialized `finished: false` unconditionally even when the persisted save already contained `chapters.workshop`. `finished` is only set when the workshop mechanic completes in the current runtime session, so reloading after completion could never restore it.

**Tiny runtime fix applied in this lane:** initialize from the existing persisted completion invariant:

```ts
finished: !!initialSave.chapters.workshop,
```

No save-schema migration is needed because `workshop` completion is already persisted and `finished` is true exactly when workshop completion exists in a non-reset save.

## Validation after the fix

- `npx tsc -p . --noEmit`: PASS
- `npm run build`: PASS in 6.10s
- `node scripts/v6/perf/collision-contracts.mjs`: PASS — 14,000/14,000 exact samples, 4,009,709 resolutions/s
- Focused local reload proof with a persisted eight-chapter save: PASS — boot restored `finished=true`, all 8 chapters remained present, starting the journey showed `.v6-finale`, and phase was `playing`.

The production measurements above are intentionally attributed to live `66bae62`; the one-line runtime fix is committed in this QA lane but was not part of that live deployment when measured.

## Harness notes

- `window.__v6.perf()` currently returned `null` at boot, while `window.__v6EnginePerf.state()` was available and confirmed fixed-step state. This is diagnostic visibility only, not a user-facing failure.
- Mobile pause/journal hit targeting passed in production with real touch input.
- No interaction-density prompt blockage reproduced during the real no-teleport path.
