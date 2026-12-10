# v6 reactive-world immersion audit

Baseline: parent `v6-life-game@c8c28be` (`Add reactive world feedback and visual polish`), merged into `game-world-visual-audit` at `23fdd45`, plus lane art commit `d77b6e3` (`Soften Delhi haze veils`).

Evidence: `docs/v6/visual-audit/immersion-audit-metadata.json` and `docs/v6/visual-audit/screenshots/immersion-*.png` captured through the real first-person browser build at 1440×900. Runtime errors: zero. AutoMerge check: `6` `noMerge` nodes, `0` incorrectly merged; scene stats `191` visible meshes / `84` merged meshes.

## Verdicts

| Area | Verdict | Evidence |
|---|---|---|
| Origin lamp state | **Pass / helpful** | Unlit globes read stone-gray; activated lamps read warm yellow. The change is visible in both wide and close views without duplicate floating lamp poles. |
| Lamp base markers | **Pass / helpful** | Ground rings plus small sparks are cleaner than the old duplicated lamp-post markers. The knee-height white spark is slightly bead-like up close, but still legible and not noise. |
| Ent rear portal lane fix | **Pass** | The rear bridge/portal is visible through the center; copper/blue shard stacks now frame the opening instead of sealing it. |
| ALive sensor/tree lane fix | **Pass** | Sensors remain visible at the road edges; trees now sit behind/outside them instead of occluding the sensor heads. |
| AutoMerge ambient-motion carveout | **Pass** | Runtime traversal found `mergedNoMergeNodes: 0`, so animated no-merge subtrees are not being flattened away. |
| Completion wisps overall | **Mostly handmade/helpful, with two noisy chapters** | Weekend, Ent and Workshop work. Sign-Flow and Co-Agent need relocation/toning down; details below. |
| ALive smog thinning | **Technically reactive but still under-read** | The blue route is clear; the haze itself remains too subtle in a static first-person view. |
| Sensor indicator dots | **Not visible from the natural approach direction** | They are on the sensor’s far/back face from the player’s forward path. |

## Completion-wisp classification

| Chapter | Classification | Why |
|---|---|---|
| Weekend | **Helpful / handmade** | The paper-slip pieces and orange dots read like small released notes around the desk. They do not cover the laptop, product cards, mechanic prompt, or rear doorway. |
| Sign-Flow | **Visual noise** | The wisps at `[[1.0,1.82,-1.8],[1.9,2.18,-2.1],[0.0,1.86,-2.75]]` overlap the `type / control / your sign` plaque area, and the blue dots duplicate the hand sculpture/sign palette. They read as extra sign chips rather than completion feedback. |
| Ent | **Helpful / handmade** | Sparse blue paper pieces frame the rear portal and reinforce the distributed-machine chapter without hiding the table or shard metaphor. |
| Co-Agent | **Visual noise** | Purple dots float among the already dense sticky-note/source-card wall and look like unpinned evidence markers. The paper pieces are attractive, but the detached dots are ambiguous at `[[-1.9,1.72,-3.55],[0,2.02,-4.2],[1.9,1.72,-3.55]]`. |
| Workshop | **Helpful / handmade** | Near the exit/horizon the pieces read like paper notes or small kites. They do not block the widened gate or the sun medallion. |

The workshop finale modal itself is intentional and warm; it is not classified as noise.

## Lane-owned art fix applied

`src/v6/art/props.tsx` now gives `HazeVeil` a deterministic handmade alpha texture: soft irregular edges plus subtle grain instead of a hard rectangular transparent plane. This is an art-only change and adds no meshes or draw calls.

Honest limitation: this improves the material quality, but it does **not** fully solve smog-feedback readability because the parent opacity ramp still starts too faint.

## Remaining parent-side issues

### P1 — ALive sensor feedback detail faces away from the player

In `immersion-alive-sensor-one-inactive-detail.png` and `immersion-alive-sensor-one-active-detail.png`, the three tiny indicator dots are not visible from the road approach. `SensorVisual` places them at local `z=-0.096`, while the player naturally approaches from positive z and sees the positive-z face.

Minimal parent fix in `src/v6/world/primitives.tsx`: duplicate the three-dot row on both faces, or move one row to `z=+0.096`. Doubling both sides costs only three tiny spheres per sensor and preserves the design from either direction.

### P1 — Smog thinning is still too subtle despite dynamic opacity

`immersion-alive-haze-before.png`, `immersion-alive-haze-one-sensor.png`, and `immersion-alive-haze-all-sensors.png` show the route ribbon clearly, but the haze difference is easy to miss. The copy says “watch the smog thin,” so the visual change should be obvious.

Current parent logic in `ZoneEnvironment.tsx`:

```tsx
const hazeScale = Math.max(0.25, 1 - placed * 0.25)
<HazeVeil width={10.5} height={1.9} opacity={0.16 * hazeScale} position={[0, 1.15, -8.2]} />
<HazeVeil width={9.0} height={1.45} opacity={0.11 * hazeScale} position={[0, 1.05, 4.2]} />
```

Minimal parent fix: raise the starting opacities rather than the final ones, for example `0.24 * hazeScale` and `0.17 * hazeScale`, or animate opacity over roughly a second after each sensor placement so the temporal change is visible. The lane alpha texture makes this safe because the veil edges are no longer rectangular.

### P2 — Sign-Flow wisps overlap meaning-bearing sign chips

Exact current points: `[[1.0,1.82,-1.8],[1.9,2.18,-2.1],[0.0,1.86,-2.75]]`.

Minimal parent fix: move them wider/back toward the portal, for example approximately `[[-1.8,1.78,-3.2],[0,2.05,-3.8],[1.8,1.78,-3.2]]`, or lower the colored-dot opacity there. The paper pieces can stay; the overlap is the problem.

### P2 — Co-Agent wisps blend with evidence cards

Exact current points: `[[-1.9,1.72,-3.55],[0,2.02,-4.2],[1.9,1.72,-3.55]]`.

Minimal parent fix: anchor the paper pieces closer to the rear doorway/frame and reduce or remove the detached purple dots. Co-Agent already has many purple evidence accents; completion feedback should read as paper motion, not extra data points.

### P2 — ALive commuter still looms/crops at the chapter entrance

The commuter archetype at `src/v6/story/chapters.ts` position `[-2.8, 0, 5.2]` is very close to the natural entrance view and crops heavily at the left edge in `immersion-alive-haze-before.png`.

Minimal parent fix: move the commuter farther off-axis and slightly deeper, around `[-4.0, 0, 3.8]`, or scale only this archetype down. Do not shrink all characters globally; the scale problem is view-dependent.

## Renderer workload

FPS remains a software-rasterizer floor in this audit browser, not a valid GPU measurement. Draw calls/triangles are the useful signal:

| Capture | Draw calls | Triangles |
|---|---:|---:|
| Origin lamps | 65 | 52,800 |
| ALive wide/haze | 162 | 108,932–109,636 |
| Ent rear portal | 115 | 85,118 |
| Weekend completion | 155 | 118,282 |
| Sign-Flow completion | 138 | 105,526 |
| Ent completion | 135 | 96,544 |
| Co-Agent completion | 152 | 138,692 |
| Workshop/future completion | 50 | 72,430 |

No new runtime errors appeared after the reactive-world integration or the lane haze-texture change.

## Parent follow-up after the audit

The parent-side findings above were applied in the next integration batch:

- sensor indicator dots now render on both faces, so the detail is visible from either approach direction;
- ALive haze starts stronger (`0.24`/`0.17` before scaling) so the thinning is legible while still clearing after all three sensors;
- Sign-Flow wisps moved wider/back away from the meaning-bearing sign plaques;
- Co-Agent wisps moved closer to the rear doorway and their purple dots were reduced to quiet accents;
- the ALive commuter archetype moved from `[-2.8,0,5.2]` to `[-4.0,0,3.8]` so the chapter entrance no longer crops it heavily;
- the lane-owned Future Horizon gate/depth and weekend chair-composition improvements were integrated;
- the lane-owned handmade HazeVeil alpha texture was integrated.

Focused follow-up validation on the parent tree: ALive PASS 23/23 desktop and PASS 23/23 mobile with zero errors; full composed playthrough PASS 232/232 desktop and PASS 221/221 mobile; `npm run build` PASS in 8.20s. Renderer remained hardware WebGL2 on `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`.
>>>>>>> origin/v6-life-game
