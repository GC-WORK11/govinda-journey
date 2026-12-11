# V6 production pacing audit — `index-DBUAVggE`

Date: 2026-12-11

- Production URL: <https://govinda-journey.vercel.app/>
- Deployment: `dpl_H2z6VzVmRXxi5XJChKTSKmxgTNo8`
- Exact entry asset: `assets/index-DBUAVggE.js`
- V6 chunk: `assets/V6App-qWHH9Yf7.js`
- Evidence JSON: `docs/v6/qa-evidence/production-pacing-DBUAVggE.json`, `production-headed60-DBUAVggE.json`, and `production-headed60-DBUAVggE-second.json` under `docs/v6/qa-evidence/`

## Scope and method

This was a narrow desktop performance/pacing audit of the exact live production asset. The browser completed normal gameplay with real keyboard/pointer-lock mouse input; no teleport or game-state debug mutation was used. A measurement-only rAF observer was attached over CDP and segmented frames by the live current chapter. Target zones were Ent (`chapter=5`), Co-Agent (`chapter=6`), and workshop/finale (`chapter=7`).

The unlocked-headless browser was launched with GPU rendering plus `--disable-frame-rate-limit --disable-gpu-vsync`. This measures engine/render pacing headroom rather than a normal vsynced user display. A separate headed-browser run checked refresh-cap classification on the same production asset.

Measurement caveat: the rAF observer drained data over CDP during gameplay. Rare long frames may therefore include automation/observation overhead as well as game work; they are not proof of a user-visible runtime-only hitch. The median/p95/p99 values remain useful upper-bound pacing evidence.

## Unlocked-headless heavy-zone results

| zone | frame set | frames | avg fps | frame p50 | frame p95 | frame p99 | max | frames >16.7ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Ent | all | 12,531 | 740.7 | 1.20ms | 2.00ms | 3.10ms | 245.70ms | 10 (0.0798%) |
| Ent | sustained walking/looking | 11,065 | 770.9 | 1.20ms | 1.80ms | 2.80ms | 245.70ms | 8 (0.0723%) |
| Co-Agent | all | 11,977 | 778.8 | 1.20ms | 1.90ms | 3.50ms | 133.20ms | 4 (0.0334%) |
| Co-Agent | sustained walking/looking | 11,171 | 793.5 | 1.20ms | 1.80ms | 3.10ms | 133.20ms | 4 (0.0358%) |
| workshop/finale | all | 8,076 | 781.0 | 1.10ms | 2.00ms | 6.30ms | 163.20ms | 10 (0.1238%) |
| workshop/finale | sustained walking/looking | 5,346 | 864.8 | 1.00ms | 1.80ms | 3.90ms | 17.80ms | 3 (0.0561%) |
| **combined heavy zones** | all | **32,584** | **764.2** | **1.20ms** | **1.90ms** | **3.80ms** | **245.70ms** | **24 (0.0737%)** |

Answer to the exact frame question: **yes, rare frames exceeded 16.7ms in the unlocked instrumented run** — 24 of 32,584 heavy-zone frames. They are very rare, and p99 stayed at or below 6.3ms in every target zone, so the evidence does **not** show a sustained pacing problem. The largest spikes coincided with governor sample windows whose worst frame rose during zone-entry/visibility/complexity transitions, but CDP observation overhead means they should not be attributed solely to runtime rendering.

## DPR behavior

Unlocked-headless heavy-zone evidence shows only one renderer pixel-ratio sample:

| mode | devicePixelRatio | renderer pixelRatio | canvas | DPR changes |
|---|---:|---:|---|---|
| desktop unlocked headless | 1 | 1 | 1440×813 | none |

Because unlocked FPS stayed far above both fixed high-refresh thresholds and low-refresh recovery thresholds, the absence of DPR degradation is justified. No unnecessary or oscillating DPR change was observed.

## Headed 60Hz classification check

Two headed desktop checks used the exact live `index-DBUAVggE.js` asset, clicked Begin with real mouse input, and sampled the governor for about 14 seconds each.

Evidence:

- Run 1 first published startup sample: `fps=44.9`, `frameMs=22.26`, `worstMs=322.4`, `refreshHz=144`; all later steady samples were `fps=60`, `frameMs=16.68`, `refreshHz=60`.
- Run 2 startup sample: `fps=46.2`, then every published classification was `refreshHz=60`; steady samples were `fps=60`.
- Renderer pixel ratio stayed `1` throughout both runs.
- Canvas stayed `1432×809` throughout both runs (the headed window viewport is slightly below the requested 1440×900 because browser window chrome is included in the outer window size).

Conclusion: the fixed logic does **not persistently misclassify** the headed 60Hz browser; steady-state classification is correct at `refreshHz:60` and full initial DPR is preserved. One of two runs transiently reported `refreshHz:144` in its first startup sampling window before correcting to 60, while the second run never misclassified. No DPR reduction or user-facing degradation followed in either run. Treat this as a minor nondeterministic startup-classification edge/diagnostic finding, not a demonstrated pacing defect.

## Assessment

- Heavy-zone sustained walking/looking pacing is strong in unlocked headless: p95 ≤1.8ms and p99 ≤3.9ms in the sustained subsets.
- Rare >16.7ms frames exist under instrumentation, but they are isolated enough that p99 remains far below the 16.7ms 60Hz budget and far below the 8.33ms 120Hz budget.
- DPR behavior was justified: no degradation occurred in a high-headless-headroom run, and no degradation occurred in the headed 60Hz run.
- No runtime change was made in this lane.
