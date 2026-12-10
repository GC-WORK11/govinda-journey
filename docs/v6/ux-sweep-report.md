# v6 real-browser visual UX sweep

Baseline: `v6-life-game@66bae62` (`Resolve reactive immersion audit findings`) plus lane art fixes `adaa50d` (`Separate ALive commuter from street tree`) and `fe6d102` (`Refine campus and Sign-Flow landmark framing`). Evidence generated on 2026-12-11 with the reusable CDP harness at `scripts/v6/art/visual-ux-sweep.mjs`.

Coordinates below are chapter-local `(x,z)` unless explicitly marked otherwise. Camera yaw is `0` unless a target is listed.

## Harness and coverage

- Real Chrome/CDP captures, not code guesses: desktop `1440x900`, mobile `390x844`, mobile coarse-pointer emulation enabled.
- Captures: **46 total** — 29 desktop, 17 mobile, including open mechanic UI captures.
- Runtime errors: **0**.
- Mobile HUD DOM measurements: **15** samples; joystick rect `(24,688,112x112)`, touch buttons rect `(296,682,72x114)`, objective rect starts `(23.4,62)`; **zero positive overlap areas** for objective/topline, prompt/joystick, prompt/buttons, objective/chapter-card.
- Renderer samples: 44 perf-bearing captures. Draw calls ranged **32–174**; triangles ranged **35,186–138,096**. Highest draw-call captures were origin entrance **174/112,642** and ALive entrance **172/109,732**. FPS numbers are not meaningful as GPU evidence because this audit browser is software-rasterized; use draw calls/triangles.
- Metadata: `docs/v6/ux-sweep/ux-sweep-metadata.json`; screenshots: `docs/v6/ux-sweep/screenshots/`.
- Validation: TypeScript passed; production `corepack pnpm build` passed in **15.59s**.

Re-run locally with the Vite dev server on `http://localhost:5190` and Chrome CDP on `http://localhost:29229`:

```sh
UX_BASELINE=v6-life-game@66bae62+adaa50d+fe6d102 node scripts/v6/art/visual-ux-sweep.mjs
```

## Verification of parent immersion fixes from `66bae62`

| finding | verdict | evidence |
|---|---|---|
| two-sided ALive sensor indicator dots | **Resolved.** Inactive and active dots are visible from the approach face at camera `(0, alive-3.35)` targeting `(2.0, alive-6.8)`. | `docs/v6/visual-audit/screenshots/immersion-alive-sensor-one-inactive-detail.png`, `immersion-alive-sensor-one-active-detail.png` |
| stronger smog ramp | **Resolved enough for gameplay feedback.** No sensors shows scattered pale smog patches and no route; one sensor reveals a partial blue route; all sensors reveal a continuous blue route and visibly thinner smog. Residual square/paper flecks remain stylized but no longer hide the feedback. | `immersion-alive-haze-before.png`, `immersion-alive-haze-one-sensor.png`, `immersion-alive-haze-all-sensors.png` |
| relocated/quieted Sign-Flow and Co-Agent wisps | **Resolved.** Wisps now read as small handmade paper trails near the doorway/desk instead of obscuring mechanic plaques. Co-Agent dots are appropriately quiet. | `immersion-clean-signflow-wisps.png`, `immersion-clean-coagent-wisps.png` |
| commuter moved to `[-4,0,3.8]` | **Resolved after one lane art correction.** The parent move cleared the center, but exposed an existing lane-owned street tree overlap. The lane moved that tree from local `[-2.35,0.02,2.25]` to `[-2.55,0.02,1.35]` in `adaa50d`; mobile and desktop now frame the commuter without face/torso occlusion. | `mobile-ux-mobile-alive-entrance-commuter.png`, `lane-alive-commuter-tree-fix.png` |
| Ent rear portal/model-shard lane fix | **Still correct.** Portal and next-zone bridge read clearly through the rear doorway; shard stacks frame rather than block the portal. | `immersion-ent-rear-portal-fix-check.png` |
| AutoMerge animated-node carveout | **Pass.** Scene scan found 6 `noMerge` nodes and 0 incorrectly merged. | `docs/v6/visual-audit/immersion-audit-metadata.json` |

## UX pass highlights

- Start menu fits cleanly at both viewports; mobile is readable and the CTA is prominent (`desktop-ux-start-menu.png`, `mobile-ux-start-menu.png`).
- Mechanic modals are legible and correctly blur/cover the world at desktop and mobile. Mobile Sign-Flow and weekend cards are scrollable/readable without joystick interference (`desktop-ux-signflow-mechanic-closeup-open.png`, `mobile-ux-mobile-signflow-mechanic-open.png`).
- Rear-door continuity is strong in the corrected captures. Weekend shows a clear doorway, path stones, bridge, and next chapter beyond (`desktop-ux-weekend-rear-door-continuity.png`); workshop correctly frames the FutureHorizon gate at camera `(0,-2.65)` (`desktop-ux-workshop-rear-door-continuity.png`).
- Final horizon wide composition passes on both viewports: gate, sun rings, clouds, stepping stones, and path read clearly without lintel blockage (`desktop-ux-final-horizon-wide.png`, `mobile-ux-mobile-final-horizon-wide.png`).
- Direct character interaction framing is generally full-body and centered for younger echo, IIT student, signer, researcher, client/team member, and commuter. The large Future Echo close-up is interaction-focused rather than a cropping failure.

## Lane-owned art fixes applied during this sweep

- **ALive commuter/tree overlap fixed in `adaa50d`.** The street tree moved from local `[-2.35,0.02,2.25]` to `[-2.55,0.02,1.35]`, preserving the parent's commuter position `[-4,0,3.8]` while clearing the character silhouette. Evidence: `lane-alive-commuter-tree-fix.png`, final `mobile-ux-mobile-alive-entrance-commuter.png`.
- **Sign-Flow hand landmark reduced/repositioned in `fe6d102`.** The sculptural hand moved from local `[1.12,0,0.28]`, scale `0.78`, to `[1.25,0,0.05]`, scale `0.66`; it remains a readable landmark but no longer dominates the mechanic sightline. Evidence: before `before-desktop-ux-signflow-mechanic-closeup.png`, after `lane-signflow-hand-scale-fix.png`.
- **IIT campus lamp/plaque collision reduced in `fe6d102`.** Lamps moved inward to `x ±0.961` art-local and lowered from height `1.65` to `1.08`; the `IIT Patna` plaque is now legible from the entrance instead of being hidden behind the lamp/globe. Evidence: before `before-desktop-ux-iit-entrance-labels.png`, after `lane-iit-lamp-plaque-fix.png`.

## Prioritized remaining issues

### P1

None found. No runtime errors, no positive mobile HUD overlap, no rear-door continuity failure, and no mechanic modal usability blocker appeared in this sweep.

### P2

1. **Ent floating label collides with the physical Ent plaque — parent-owned.**  
   Evidence: `desktop-ux-ent-mechanic-closeup.png`, `immersion-clean-ent-wisps.png`; camera `(0,0.45)` yaw `0`. The `shared across machines` label at parent zone-local `[-3.25,2.48,-5.0]`, width `2.55`, visually overlaps the room's `Ent` plaque and is itself cropped at the left edge in the completion capture. Minimal parent fix: move this label farther left/down and slightly forward, e.g. around `[-4.35,2.28,-4.35]`, or reduce width to about `1.9` so it does not share the plaque sightline.

2. **Workshop students remain edge-cropped or invisible in the first mechanic composition — parent-owned.**  
   Evidence: `desktop-ux-workshop-mechanic-closeup-students.png`, `mobile-ux-mobile-workshop-students.png`; camera `(0,0.45)` yaw `0`. Students at story positions `[-2.95,0,-2.2]` and `[2.95,0,-2.2]` appear only as half-faces at the extreme desktop edges and are effectively absent on mobile. Minimal parent fix: move them inward to roughly `x ±2.35–2.5, z -2.05` and rotate them slightly toward the player/table, while keeping the center aisle collision clear.

3. **Mobile origin entrance crops away the home cluster and younger echo — parent-owned composition/spawn issue.**  
   Evidence: `mobile-ux-mobile-origin-entrance-hud.png`; camera `(0,8.2)` yaw `0`. The mobile first view is dominated by path/grass and the next-zone gate; the home, study props, and younger echo are mostly or entirely outside the left edge. Minimal parent fix: on coarse/mobile pointers use a slightly left-biased initial yaw around `+0.25` to `+0.35` radians, or shift the embedded origin hero cluster about `0.5–0.8` units toward center.

### P3

1. **Co-Agent side monitor and studio light intrude at the frame edges — lane-owned art-only.**  
   Evidence: `desktop-ux-coagent-mechanic-closeup.png`; camera `(0,0.45)` yaw `0`. Monitor art-local `[1.65,0.82,-0.82]` and studio lamp art-local `[-1.8,0.02,0.75]` create partial black shapes at the right/left edges. They do not block the mechanic or rear portal; optional lane polish only.

2. **Mobile start menu still leads with keyboard/mouse instructions — parent-owned UI copy.**  
   Evidence: `mobile-ux-start-menu.png`. The mobile menu shows `WASD / arrows`, `Mouse`, `Space`, `E`, and `J` before the touch note. It remains understandable because `Touch controls appear on mobile` is present, but adaptive copy would be cleaner.

3. **Renderer workload is worth watching, not a confirmed UX defect — mixed ownership.**  
   Highest samples: origin entrance `174` draw calls / `112,642` triangles; ALive entrance `172 / 109,732`; Co-Agent mechanic closeup `148 / 138,096`. These are integrated-world captures that include adjacent-zone visibility, so they are not directly comparable to the standalone 120-call environment budget. No action without hardware-GPU timing evidence.

## Non-defect classifications

- The pale horizontal band at the top of mobile rear-door captures is the interior wall/header inside the doorway frame, not a clipping seam; desktop continuity shows the full portal clearly.
- Future Echo filling much of the close interaction shot is intentional conversation framing; the body is readable and the prompt is unobstructed.
- Floating clay islands beyond bridges remain consistent with the established handmade diorama art direction because the bridges visually connect them.
