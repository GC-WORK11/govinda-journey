# V6 production real-user QA — release candidate `index-DBUAVggE`

- Date: 2026-12-11
- Production URL: <https://govinda-journey.vercel.app/>
- Deployment: `dpl_H2z6VzVmRXxi5XJChKTSKmxgTNo8`
- Observed entry asset in every final run: `assets/index-DBUAVggE.js`
- V6 chunk: `assets/V6App-qWHH9Yf7.js`
- QA harness: `scripts/v6/qa/production.mjs`
- Final evidence: `production-DBUAVggE-desktop.json`, `production-DBUAVggE-mobile.json`, and `production-DBUAVggE-desktop-play-again.json` under `docs/v6/qa-evidence/`
- Companion pacing audit: `docs/v6/production-pacing-qa.md`

## Mutation boundary

Final validation used fresh Chrome profiles, production only, raw CDP keyboard/pointer-lock input on desktop, and raw CDP touch joystick/lookpad input on mobile. It did **not** call `window.__v6.teleport`, seed localStorage, or mutate game state through debug APIs. Route selection is QA-side planning over static collision data only; the browser performs the real movement, collision, prompts, mechanics, save writes, and reloads.

Read-only probes were limited to `window.__v6.state()`, `position()`, `chapters()`, `perf()`, `window.__v6EnginePerf.state()`, DOM state, localStorage values, and CDP network events. Confirm dialogs were accepted through CDP, matching a user pressing OK.

The desktop primary run was also used for the unlocked-headless pacing audit, so Chrome was launched with frame-rate limit/vsync disabled. Its functional input, collision, save, chapter, and finale evidence remains real-input production evidence. Mobile primary and desktop play-again used the standard headless browser configuration.

## Exact release-candidate results

| viewport and finale action | checks | passed | failed | chapters/mechanics | elapsed |
|---|---:|---:|---:|---:|---:|
| desktop 1440×900, keep-walking | 66 | 66 | 0 | 28/28 checks, 8/8 chapters | 159.938s |
| mobile 390×844, keep-walking | 65 | 65 | 0 | 28/28 checks, 8/8 chapters | 151.202s |
| desktop 1440×900, play-again | 61 | 61 | 0 | 28/28 checks, 8/8 chapters | 188.392s |
| **all exact-asset final runs** | **192** | **192** | **0** | **84/84 chapter/mechanic checks** | — |

Every executed check passes on exact asset `index-DBUAVggE.js`. There are zero console errors and zero page errors in all three fresh-profile no-teleport runs.

Mobile play-again was not duplicated on this copy-only bundle. The exact same runtime logic passed mobile play-again 60/60 on `index-CA7V1019.js`; the DBU delta is five text/copy substitutions only. That historical result is not counted in the exact-asset total above.

## System matrix

| area | desktop primary | mobile primary | desktop play-again |
|---|---:|---:|---:|
| production first load/boot | PASS | PASS | PASS |
| no `student.glb` request | PASS | PASS | PASS |
| V6/Three parallel request start | PASS | PASS | PASS |
| `/og.jpg` static asset | PASS | PASS | PASS |
| hardware WebGL renderer | PASS | PASS | PASS |
| engine perf/fixed-step probe | PASS | PASS | PASS |
| perf governor sample | PASS | PASS | PASS |
| first-load menu/control copy | PASS 3/3 | PASS 3/3 | PASS 3/3 |
| movement/jump/look controls | PASS 3/3 | PASS 3/3 | PASS 3/3 |
| immediate pointer-lock reacquisition error handling | PASS | N/A | PASS |
| continue/start-over positional save | PASS 3/3 | PASS 3/3 | PASS 3/3 |
| pause/resume/reset | PASS 3/3 | PASS 3/3 | PASS 3/3 |
| mute persistence/unmute | PASS 3/3 | PASS 3/3 | PASS 3/3 |
| initial journal open/facts/links/close | PASS 3/3 | PASS 3/3 | PASS 3/3 |
| all chapter prompts/mechanics/completion | PASS 28/28 | PASS 28/28 | PASS 28/28 |
| final overlay visible/links/buttons | PASS 3/3 | PASS 3/3 | PASS 3/3 |
| keep-walking dismissal | PASS | PASS | N/A |
| destructive play-again reset | N/A | N/A | PASS |
| final journal facts/links/close | PASS 3/3 | PASS 3/3 | N/A |
| final chapter+position reload resume | PASS | PASS | N/A |
| finished overlay state after reload | PASS | PASS | N/A |
| console errors | 0 | 0 | 0 |
| page errors | 0 | 0 | 0 |

## Boot, network, and static asset evidence

- `student.glb` requests on default V6 load: **0** in every final run.
- V6 chunk `assets/V6App-qWHH9Yf7.js` and Three chunk `assets/three-h7NrvzCW.js` are script-initiated and start in parallel.
- V6/Three request-start deltas: **0.458ms desktop primary**, **0.516ms mobile primary**, **0.488ms desktop play-again**.
- `/og.jpg`: **200**, `image/jpeg`, **52,366 bytes** in every final run.
- Primary first-load app boot: **175ms desktop**, **693ms mobile**; desktop play-again boot was **1,024ms**.

## Finale buttons and reload-resume integrity

**Keep walking** passed on desktop and mobile. **Play again** passed on the focused desktop exact-asset run: after the real click, the overlay disappeared, phase returned to `playing`, `finished=false`, flags/chapters were both empty, and the player reset exactly to `(x=0, z=10.5)`.

Completion-state restoration passes on both primary runs:

- desktop: 8/8 chapters restored exactly at `(x=-0.04352112123379511, z=-310.9147414645142, yaw=131.94675)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload;
- mobile: 8/8 chapters restored exactly at `(x=-0.04999998596894452, z=-311.019657871378, yaw=-0.06585394668579092)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload.

## Perf governor and pacing summary

Primary governor samples passed:

- desktop primary, unlocked headless post-reload: `fps=384.4`, `refreshHz=null`, canvas `1440×813`, DPR 1;
- mobile primary: `fps=46.8`, `refreshHz=60`, canvas `585×1266`, device DPR 2;
- desktop play-again settled standard-headless sample: `fps=60`, `frameMs=16.68`, `worstMs=17.5`, `refreshHz=60`, canvas `1440×813`, DPR 1.

The narrow heavy-zone pacing audit is in `docs/v6/production-pacing-qa.md`. In unlocked instrumented desktop evidence, heavy-zone sustained walking/looking stayed at p95 ≤1.8ms and p99 ≤3.9ms; 24 of 32,584 all heavy-zone frames exceeded 16.7ms, with observation overhead caveat. DPR never changed in the unlocked run.

## Renderer evidence

Both final primary viewports used the live game canvas with hardware WebGL2 renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`, not SwiftShader/software rendering.

## Copy-only delta verification

The diff from `5e990b5` through final upstream `7d215d1` touches five `src/v6` lines, all user-visible text/copy substitutions:

- Ent plaque copy,
- workshop notice-board title,
- Sign-Flow paper copy,
- classroom capitalization,
- Sign-Flow completion sentence.

No runtime logic, collision, save, input, mechanic, art-layout, or performance code changed in that diff.

## Defect classification

### Blocker/major defects

None.

### Minor diagnostic finding

In one of two headed 60Hz checks, the first startup sampling window transiently reported `refreshHz:144` before all later samples corrected to `refreshHz:60`; the second headed run reported only `refreshHz:60`. Renderer pixel ratio stayed 1 and canvas size did not degrade in either run. This is documented as a nondeterministic startup-classification edge in `docs/v6/production-pacing-qa.md`, not as a demonstrated user-facing pacing defect.

### Open gameplay/release defects

None found in the exact-asset validation.

## Historical evidence

- `index-CA7V1019.js`: exact final evidence passed **252/252** across desktop/mobile keep-walking and desktop/mobile play-again runs.
- `index-CzqF_ZCL.js`: primary desktop/mobile evidence passed **65/65 desktop** and **64/64 mobile**; no play-again signoff is claimed.
- `index-BBPBhECF.js`: green final evidence totaled **244/244** after standalone rerun; the contended concurrent-run navigation cascade is preserved separately as automation diagnostics.
- Older `index-BZMSOKAQ.js` and `index-DzGuctlt.js` evidence remains in `docs/v6/qa-evidence/` for historical comparison only.

## Lane validation

- `node --check scripts/v6/qa/production.mjs`: PASS
- `npx tsc -p . --noEmit`: PASS
- `npm run build`: PASS in **6.80s**
- `node scripts/v6/perf/collision-contracts.mjs`: PASS — 14,000/14,000 exact samples, zero mismatches, **3,992,113 resolutions/s**, **0.250µs/resolution**

Final signoff applies only to exact production asset `assets/index-DBUAVggE.js` at deployment `dpl_H2z6VzVmRXxi5XJChKTSKmxgTNo8`.
