# Visual P2 implementation follow-up

Baseline: `v6-life-game@66bae62` on `game-world-visual-audit`.
Focused validation output: `docs/v6/ux-sweep-focused/` — 27 shots across 1440×900 desktop and 390×844 mobile, zero runtime errors, zero positive mobile HUD overlaps.

## Implemented lane-owned fixes

### Ent plaque/label collision — fixed in `5822a5a`

The physical Ent plaque is non-colliding presentation art, so it was safely moved within `src/v6/art/environments/EntComputeRoom.tsx` from local `[0.25,1.65,0.08]` at size `[1.25,0.44]` to `[0.95,1.72,0.08]` at size `[1.05,0.4]`. In the mounted continuous scene this separates it from the parent-owned floating `shared across machines` label without changing the doorway, collision, route, or chapter composition.

Evidence:
- `docs/v6/ux-sweep/screenshots/lane-ent-plaque-fix-desktop.png`
- `docs/v6/ux-sweep/screenshots/lane-ent-plaque-fix-mobile.png`
- `docs/v6/ux-sweep-focused/screenshots/desktop-ux-ent-mechanic-closeup.png`
- `docs/v6/ux-sweep-focused/screenshots/mobile-ux-mobile-ent-mechanic.png`

Status: fixed. No remaining overlap in either viewport.

### Mobile origin composition — partially improved in `e99976a`

The central courtyard tree in `src/v6/art/environments/HomeOrigin.tsx` was reduced from height `1.35` to `0.95` while preserving its x/z position and therefore its existing collision relationship. This opens more of the left home/planter/lamp cluster on mobile and keeps the desktop composition acceptable.

Evidence:
- `docs/v6/ux-sweep/screenshots/lane-origin-mobile-composition-fix-desktop.png`
- `docs/v6/ux-sweep/screenshots/lane-origin-mobile-composition-fix-mobile.png`
- `docs/v6/ux-sweep-focused/screenshots/mobile-ux-mobile-origin-entrance-hud.png`

Status: fixed by parent after the lane's art-only mitigation. Mobile spawn yaw is now biased left by `0.16` radians only on coarse-pointer devices, with reset and journal-return preserving the same origin entrance framing. Desktop yaw remains `0`. A real mobile emulation check confirmed the player spawns at `(0,10.5)` with yaw `0.16`; the younger echo, home face, courtyard tree, and forward path all read in one composition without moving lamps, collision proxies, or interaction positions.

Evidence:
- `docs/v6/ux-sweep-focused/screenshots/mobile-ux-mobile-origin-spawn-yaw-parent-fix.png`

### Co-Agent edge props — polished in `9147711`

The right automation monitor and left studio lamp in `src/v6/art/environments/CoAgentStudio.tsx` were scaled to `0.86` and shifted deeper/outward. They remain intentionally visible as studio equipment but no longer read as large accidental cropped intrusions. These props are decorative and non-colliding.

Evidence:
- `docs/v6/ux-sweep/screenshots/lane-coagent-edge-props-fix-desktop.png`
- `docs/v6/ux-sweep/screenshots/lane-coagent-edge-props-fix-mobile.png`
- `docs/v6/ux-sweep-focused/screenshots/desktop-ux-coagent-mechanic-closeup.png`
- `docs/v6/ux-sweep-focused/screenshots/mobile-ux-mobile-coagent-mechanic.png`

Status: fixed within art scope. A small amount of left-edge lamp visibility remains intentional studio framing.

## Not lane-fixable: workshop student visibility

The workshop students are parent story characters rendered by `CharacterNode` at fixed positions `[-2.95,0,-2.2]` and `[2.95,0,-2.2]`; they are not part of `HackathonClassroom` because parent passes `includeCharacters={false}`. Their mobile invisibility is a camera-frustum/composition issue: from the mechanic entrance camera near `[0,0.45]`, those positions sit at large lateral angles outside the narrow mobile horizontal field of view.

No valid fix exists inside `src/v6/art/environments/`:

- moving classroom art cannot move the parent-rendered students;
- scaling or rearranging the room does not change their camera-relative screen positions;
- duplicating student mannequins inside the art scene would create duplicate/incorrect characters and violate the integration contract;
- moving them inward without touching parent collision/layout would place them inside or immediately beside the existing split judge/student table collision volumes.

Parent-side fix implemented: the two student character definitions moved inward/rearward to `[-0.95,0,-4.15]` and `[0.95,0,-4.15]`, with an added per-character scale of `0.78` so they read as school students rather than adult-sized foreground mannequins. They now flank the mechanic view inside the narrow mobile horizontal frustum while preserving the central aisle and staying inside the rear-wall collision boundary. TypeScript passes after the schema addition (`CharacterDef.scale`).

Evidence:
- `docs/v6/ux-sweep-focused/screenshots/mobile-ux-mobile-workshop-students-parent-fix.png`
- `docs/v6/ux-sweep-focused/screenshots/desktop-ux-workshop-students-parent-fix.png`

The collision oracle still passes exactly after the move: 14,000/14,000 exact samples with zero mismatches.

Status: fixed by parent pending the next full real-input regression.

## Remaining prioritized items after this lane pass

- P0: none.
- P1: none observed in this focused pass.
- P2: workshop rear exit is now visually readable but physically narrow after the scaled students move; see the `a5c860b` validation section below.
- P3: Ent plaque is slightly close to the floating label on desktop, but no longer collides or blocks the portal.
- P3: Co-Agent lamp still touches the desktop left edge, but now reads as intentional studio equipment.

## Focused sweep notes

The sweep harness now supports `UX_FOCUS` and `UX_OUT_DIR` for targeted regression runs. This pass used:

```bash
UX_FOCUS=origin,ent,coagent,workshop UX_OUT_DIR=docs/v6/ux-sweep-focused UX_BASELINE=v6-life-game@66bae62+lane-p2-fixes node scripts/v6/art/visual-ux-sweep.mjs
```

Measured focused workload range: 32–174 draw calls and 35,906–138,096 triangles. The high end remains the origin entrance, consistent with the earlier full sweep rather than a regression from these art edits.

## Post-parent-merge validation at `2066096`

Parent quality/mobile-control/shadow commits landed while this lane was in progress (`e3d69d3`, `e84f1b5`, `4519a27`, `2066096`). They were integrated into the public lane history as merges `a75d2c1` and `ed3b66d`; rebasing the long-lived public branch would have required rewriting already-pushed audit history. The three lane art fixes survived the merges unchanged.

Focused sweep rerun: `docs/v6/ux-sweep-focused-2066096/`.

- 27 shots: 16 desktop pass captures and 11 mobile pass captures.
- Runtime errors: 0.
- Positive mobile HUD overlap areas: 0 across 10 measurements.
- Renderer workload: 32–174 draw calls and 35,906–138,096 triangles, unchanged at the origin-entrance high end.
- Ent plaque/label separation remains fixed after dynamic-shadow changes.
- Co-Agent edge-prop composition remains improved.
- Mobile start copy is improved by parent and no longer reads as desktop keyboard-first instructions.
- Workshop students remain invisible in the same mobile mechanic view; this is unchanged and still parent-owned.
- Mobile origin still crops the younger echo and leftmost home detail; the lane tree mitigation keeps the facade/study cluster readable but remains partial.

Representative post-merge evidence:
- `docs/v6/ux-sweep-focused-2066096/screenshots/desktop-ux-ent-mechanic-closeup.png`
- `docs/v6/ux-sweep-focused-2066096/screenshots/desktop-ux-coagent-mechanic-closeup.png`
- `docs/v6/ux-sweep-focused-2066096/screenshots/mobile-ux-mobile-origin-entrance-hud.png`
- `docs/v6/ux-sweep-focused-2066096/screenshots/mobile-ux-mobile-workshop-students.png`
- `docs/v6/ux-sweep-focused-2066096/screenshots/mobile-ux-start-menu.png`

Final parent commit `ec2fa5b` was also merged (`48fbd16`) and the same focused sweep was rerun locally: 27 shots, zero runtime errors, zero positive mobile HUD overlaps, and unchanged 32–174 draw calls / 35,906–138,096 triangles. That commit affects completion-state feedback rather than lane art composition, so the committed `2066096` evidence above remains representative.

## Lane validation at `a5c860b`

The lane dropped its temporary duplicated composition edits after parent implemented the mobile-origin and workshop-student fixes, then validated the merged parent head visually. No additional runtime/source/art change was needed.

Focused output: `docs/v6/ux-sweep-focused-a5c860b/`.

- 15 focused desktop/mobile sweep shots, zero runtime errors.
- Positive mobile HUD overlap areas: 0.
- Renderer workload: 32–174 draw calls and 50,342–112,642 triangles; FPS remains a software-rasterizer floor rather than a GPU measurement.
- Natural spawn validation: desktop yaw `0` with `(pointer: fine)`; mobile yaw `0.16` with `(pointer: coarse)`.
- Natural mobile spawn now reads the younger echo, facade, planter/tree, courtyard path, and gate in one frame while desktop remains unchanged.
- Workshop students are visible in both desktop and mobile mechanic views at the parent positions `[-0.95,0,-4.15]` / `[0.95,0,-4.15]` with scale `0.78`.

Key evidence:

- `docs/v6/ux-sweep-focused-a5c860b/screenshots/mobile-origin-natural-spawn.png`
- `docs/v6/ux-sweep-focused-a5c860b/screenshots/desktop-origin-natural-spawn.png`
- `docs/v6/ux-sweep-focused-a5c860b/screenshots/mobile-ux-mobile-workshop-students.png`
- `docs/v6/ux-sweep-focused-a5c860b/screenshots/desktop-ux-workshop-mechanic-closeup-students.png`

Real-input workshop checks:

- Rear crossing passes at x `0`, `0.12`, and `-0.12` (all reach approximately global z `-323.04`).
- Rear crossing is blocked at x `±0.25` around global z `-311.72`.
- Student prompts are reachable: `workshop-student-a` at `[-0.12,-4.35]` and `workshop-student-b` at `[0.12,-4.35]` local positions.
- Mechanic prompt remains reachable at `[0,-1.2]` local position.

Residual parent-owned P2: the students flank the rear opening closely enough that the center route is only about `0.24` units of straight-line lateral tolerance. This is especially tight on mobile because the characters are visually scaled to `0.78` while collision still uses the unscaled character radius `0.48`. Minimal parent-side fix: scale character collision radius by `character.scale ?? 1`, or otherwise widen the center gap slightly after repeating the mobile framing check.

Superseded lane experiment: before parent landed its implementation, the lane had validated students at `[-1.25,0,-4.05]` / `[1.25,0,-4.05]` as visible with a wider center gap. That experiment was not kept because parent implemented the composition fix separately.
