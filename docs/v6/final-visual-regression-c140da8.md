# Final visual regression — `c140da8`

Baseline: parent `origin/v6-life-game@c140da8` (`Stabilize production perf probe`), merged into `game-world-visual-audit` as `65be338`; QA-only parent follow-up `d3eb26d` was merged before push as `1c8c85f` and does not alter runtime visuals. Production cross-check used `https://govinda-journey-lugkscbyg-govindasince2004-6895s-projects.vercel.app/` (`dpl_CnUwnE15wFCmk44fdHi8RsbyuUfE`).

## Evidence

- Local focused sweep: `docs/v6/ux-sweep-final-c140da8/ux-sweep-metadata.json` — 27 real-browser screenshots, desktop 1440×900 and mobile 390×844.
- Ent post-fix focused sweep: `docs/v6/ux-sweep-final-c140da8-ent-fix/ux-sweep-metadata.json` — 8 screenshots.
- Production cross-check: `docs/v6/production-visual-c140da8/mobile-origin-natural-spawn.png`, `docs/v6/production-visual-c140da8/mobile-workshop-students.png`.

## Verdicts

- Workshop students: PASS. Students at ±1.1,-5.2 scale 0.78 are visible and flank the rear doorway in `desktop-ux-workshop-mechanic-closeup-students.png` and `mobile-ux-mobile-workshop-students.png`; production matches in `mobile-workshop-students.png`.
- Workshop rear exit: PASS. Real keyboard-sized movement probes cross at x 0, ±0.2, ±0.3, ending around z -323.03. Rear doorway reads clear in `desktop-ux-workshop-rear-door-continuity.png`.
- Workshop dialogue reachability: PASS. Student A prompts at x -0.3/-0.45/-0.55 around z -4.55 to -5.0; Student B prompts at mirrored positive-x positions. Mechanic prompt remains reachable at x 0,z -1.2.
- Mobile origin: PASS. Production natural spawn reports `{x:0,y:1.62,z:10.5,yaw:0.16}`; home, echo, path, and gate are readable in `mobile-origin-natural-spawn.png`.
- Ent plaque separation: lane-fixed. `EntComputeRoom` plaque moved from `[0.95,1.72,0.08]` to `[1.3,1.88,0.08]`; evidence `lane-ent-plaque-final-fix-desktop.png` and `lane-ent-plaque-final-fix-mobile.png` plus post-fix sweep.
- Co-Agent edge props: PASS. No intrusive clipping or duplicate edge props in `desktop-ux-coagent-mechanic-closeup.png` / `mobile-ux-mobile-coagent-mechanic.png`.
- Final horizon continuity: PASS after one lane fix. Horizon path/gate/sun continuity is clear in `desktop-ux-final-horizon-wide.png` and `mobile-ux-mobile-final-horizon-wide.png`; the previously tree-occluded `what next?` plaque was moved to `[-1.45,0.9,-0.65]`, evidence `lane-future-sign-fix-desktop.png` / `lane-future-sign-fix-mobile.png`.
- Reduced-motion/quality integration: PASS visually. No new clipping, duplicated characters/props, or HUD overlap was observed in the focused sweep.

## Measurements

- Local focused sweep runtime errors: 0.
- Positive mobile HUD overlap measurements: 0.
- Renderer workload range in focused sweep: 32–174 draw calls, 35,906–138,096 triangles. FPS range 11.2–47.7 is only a software-rasterizer floor in this browser environment, not a GPU target measurement.

## Remaining priority list

- P0: none.
- P1: none.
- P2: none.
- P3: on the narrow mobile finale frame, the `what next?` plaque remains mostly outside the camera edge even though it is fully readable in desktop and no longer tree-occluded. This is a framing tradeoff, not a blocking defect; further improvement would require parent-owned camera/spawn composition tuning rather than local art movement.

## Lane commits

- `9ee96f5` — Ent plaque/label separation.
- `22247f3` — Future horizon sign sightline.
