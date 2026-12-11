# V6 production real-user QA — release candidate `index-CA7V1019`

- Date: 2026-12-11
- Production URL: <https://govinda-journey.vercel.app/>
- Deployment: `dpl_EmntgEngRKXRqCFWRw52FwsCf9by`
- Observed entry asset in every final run: `assets/index-CA7V1019.js`
- Upstream parent: `5e990b5` (`Require repeated fast frames for refresh override`)
- QA harness: `scripts/v6/qa/production.mjs`
- Final evidence: `production-CA7V1019-desktop.json`, `production-CA7V1019-mobile.json`, `production-CA7V1019-desktop-play-again.json`, `production-CA7V1019-mobile-play-again.json` under `docs/v6/qa-evidence/`

## Mutation boundary

Final validation used fresh Chrome profiles, production only, raw CDP keyboard/pointer-lock input on desktop, and raw CDP touch joystick/lookpad input on mobile. It did **not** call `window.__v6.teleport`, seed localStorage, or mutate game state through debug APIs. Route selection is QA-side planning over static collision data only; the browser performs the real movement, collision, prompts, mechanics, save writes, and reloads.

Read-only probes were limited to `window.__v6.state()`, `position()`, `chapters()`, `perf()`, `window.__v6EnginePerf.state()`, DOM state, localStorage values, and CDP network events. Confirm dialogs were accepted through CDP, matching a user pressing OK.

## Exact release-candidate results

| viewport and finale action | checks | passed | failed | chapters/mechanics | elapsed |
|---|---:|---:|---:|---:|---:|
| desktop 1440×900, keep-walking | 66 | 66 | 0 | 28/28 checks, 8/8 chapters | 159.449s |
| mobile 390×844, keep-walking | 65 | 65 | 0 | 28/28 checks, 8/8 chapters | 150.950s |
| desktop 1440×900, play-again | 61 | 61 | 0 | 28/28 checks, 8/8 chapters | 156.337s |
| mobile 390×844, play-again | 60 | 60 | 0 | 28/28 checks, 8/8 chapters | 147.142s |
| **all final release-candidate runs** | **252** | **252** | **0** | **112/112 chapter/mechanic checks** | — |

Every check passes on exact asset `index-CA7V1019.js`. There are zero console errors and zero page errors in all four fresh-profile no-teleport runs.

| area | desktop | mobile |
|---|---:|---:|
| production first load/boot | PASS | PASS |
| no `student.glb` request | PASS | PASS |
| V6/Three parallel request start | PASS | PASS |
| `/og.jpg` static asset | PASS | PASS |
| hardware WebGL renderer | PASS | PASS |
| engine perf/fixed-step probe | PASS | PASS |
| perf governor sample | PASS | PASS |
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

## Boot, network, and static asset evidence

- `student.glb` requests on default V6 load: **0** in every final run.
- V6 chunk `assets/V6App-C85Ydb8S.js` and Three chunk `assets/three-h7NrvzCW.js` are script-initiated and start in parallel.
- Primary V6/Three request-start deltas: **0.724ms desktop**, **0.519ms mobile**.
- Play-again V6/Three request-start deltas: **0.510ms desktop**, **0.483ms mobile**.
- `/og.jpg`: **200**, `image/jpeg`, **52,366 bytes** in every final run.
- Primary first-load app boot: **1,036ms desktop**, **174ms mobile**.

## Perf governor evidence

The final governor samples classify this headless browser correctly as `refreshHz:60`, not false high-refresh. Canvas backing sizes remain at the initial auto-quality DPR rather than the degraded 0.85 path:

| run | fps | frame avg/worst | draw calls | refreshHz | canvas |
|---|---:|---:|---:|---:|---|
| desktop keep-walking post-reload sample | 42.2 | 23.67ms / 285.9ms | 97 | 60 | 1440×813, DPR 1 |
| mobile keep-walking post-reload sample | 46.6 | 21.47ms / 254.8ms | 65 | 60 | 585×1266, DPR 2 |
| desktop play-again settled sample | 56.0 | 17.86ms / 125.9ms | 46 | 60 | 1440×813, DPR 1 |
| mobile play-again settled sample | 55.4 | 18.05ms / 140.3ms | 67 | 60 | 585×1266, DPR 2 |

The post-reload samples include reload/startup transient frames and are not steady-state benchmarks; they are evidence that the refresh-cap heuristic now classifies the 60Hz environment correctly. The settled play-again samples are closer to steady state and still show full initial backing resolution.

## Real end-to-end production path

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

Because production QA never teleports, this also proves gate/bridge traversal after each chapter on the exact production runtime.

## Finale buttons and reload-resume integrity

**Keep walking** passed on desktop and mobile. **Play again** also passed on desktop and mobile: after the real click/tap, the overlay disappeared, phase returned to `playing`, `finished=false`, flags/chapters were both empty, and the player reset exactly to `(x=0, z=10.5)`.

Completion-state restoration passes on both primary runs:

- desktop: 8/8 chapters restored exactly at `(x=-0.053570845964094976, z=-310.8591663686899, yaw=131.94900000000007)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload;
- mobile: 8/8 chapters restored exactly at `(x=-0.04999993839994671, z=-311.0141406461735, yaw=2.670288087869288e-08)`; `finishedBefore=true`, `finishedAfter=true`, finale visible after reload.

## Renderer evidence

Both final viewports used the live game canvas with hardware WebGL2 renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`, not SwiftShader/software rendering.

## Defect classification

### Open defects

None. No blocker, major, or minor production defect remains open in `index-CA7V1019.js`.

### Harness-only corrections made in this lane

- The production QA planner was corrected to use runtime-scaled character collision radius `0.48 * (character.scale ?? 1)`.
- Navigation failure diagnostics now retain per-candidate positions and navigation attempts.
- Boot network capture was added for `student.glb` absence and V6/Three request ordering.
- `/og.jpg` static validation was added.
- A governor sample check was added, plus a wait for the post-reload sampling window. The wait was a harness fix, not a game fix.

## Historical evidence

- `index-BBPBhECF.js`: green final evidence totaled **244/244** across desktop/mobile keep-walking plus standalone desktop/mobile play-again runs. One earlier desktop play-again attempt under four concurrent automation browsers failed 13 checks in a navigation cascade (`46/59`) with zero console/page errors; standalone rerun passed **59/59**. That contended attempt is preserved as diagnostic evidence, not counted as a final runtime defect or green run.
- `index-CzqF_ZCL.js`: primary desktop/mobile evidence passed **65/65 desktop** and **64/64 mobile**. Play-again reruns were stopped early when `CA7V1019` superseded the asset; no Czq play-again signoff is claimed.
- `index-BEtUsGK9.js`: superseded before a QA run started; no BEt evidence is claimed.
- `index-D9E0jogL.js`: superseded during early validation; no D9 signoff is claimed.
- Older `index-BZMSOKAQ.js` and `index-DzGuctlt.js` evidence remains in `docs/v6/qa-evidence/` for historical comparison only.

## Lane validation

- `node --check scripts/v6/qa/production.mjs`: PASS
- `npx tsc -p . --noEmit`: PASS
- `npm run build`: PASS in **6.51s**
- `node scripts/v6/perf/collision-contracts.mjs`: PASS — 14,000/14,000 exact samples, zero mismatches, **3,930,615 resolutions/s**, **0.254µs/resolution**

Final signoff applies only to exact production asset `assets/index-CA7V1019.js` at deployment `dpl_EmntgEngRKXRqCFWRw52FwsCf9by`.
