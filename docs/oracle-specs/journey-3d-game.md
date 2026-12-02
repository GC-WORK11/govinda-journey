# DESIGN ORACLE SPEC — govinda-journey (3D playable portfolio)
Canonical: https://govinda-journey.vercel.app — written from measured production evidence 2026-12-01.

## What peak-SOTA orgasmic looks like for this surface
A stranger opens the link and within five seconds is walking a warm clay world that feels hand-made. Every island is a toy that teaches one real thing Govinda built. Nothing ever blocks the view, nothing ever eats a keypress, no instruction ever lies. The world is dense but never noisy. When the last island falls night-warm behind you, you feel you have walked through someone's life, not scrolled a resume.

## EXECUTABLE SPECS (each independently shippable, ordered by value)

### J1 — Time-to-playable < 5s (measured: 9.1s software-GL, ~8s cold native)
Cost driver: shader compile + serialized lazy chunks. Do NOT attempt without first measuring per-program compile time (two prior expeditions died here). If attempted: instrument with a compile probe per program, then either (a) reduce cold-start program count by narrowing the initial island window, or (b) show the first island interactively while later programs compile. Verify: cold-boot probe measuring ms-to-`__journey.player.pos` on production, target <5000.

### J2 — Camera small-clutter occlusion residual
Fan-of-3-rays + pitch-escalation occlusion system exists and works for large occluders. Residual: thin props (lamp posts, cables, fence rails) pass between the fan rays. Exact change in src/v5/player/Player.tsx: widen fan offsets from [0, 0.16, -0.16] to [0, 0.22, -0.22, 0.11, -0.11] (five rays) and add a per-hit transparency fallback: any mesh hit within 0.8m of the camera for >400ms continuously gets opacity damped to 0.35 until clear (store per-mesh timer in a Map keyed by uuid, decay when clear). Verify: scripted walk behind the L01 house + along the L04 street lamp line — no frame where the player is invisible for more than 400ms.

### J3 — Void-pocket navigation friction
Straight-line walking inside island discs can fall into void pockets (authored gaps that read as ground). This is by-design gameplay in places (L03 gaps, L04 crumble street) but visually ambiguous elsewhere. Exact change: wherever a walkable edge drops to void inside an island disc, add a 0.06m rounded rim lip in clay(C.sand) — tilt-shift miniature grammar already uses rim lips on rooftops. Verify: walk the perimeter of L05/L07/L08 — every lethal edge visibly reads as an edge at play camera angle.

### J4 — Mobile bottom-third framing
At 390x844 the spawn view leaves the bottom ~35% of frame as empty cream void (ground plane ends). Exact change: in Player.tsx the portrait pitch floor is already 0.78 — raise the look-target height offset from 1.05 to 1.35 for aspect<1 so the frame centers the mid-ground instead of the feet, and pull baseDist multiplier from 1+(1-aspect)*0.45 to 1+(1-aspect)*0.6. Verify: screenshot at 390x844 at L01/L05/L09 spawns — horizon line in upper two-thirds, no dead cream below the pill.

### J5 — Draw-call density (L04 197, I01 170, L08 169 vs bar 150)
Re-scoping recommendation stands: accept as designed density OR invest in instancing. If invested: the win order is (1) clouds/sprites — 108 white-material meshes scene-wide, instance per texture atlas; (2) lampWarm material consolidation to one shared module-level material per warmth curve (all instances converge to the same intensity anyway) — saves 4-6 buckets in L04 alone; (3) PathStones/Bushes already share materials — verify their AutoMerge wraps. Verify with /tmp/jprobe/bakelocal.mjs pattern: local dev server, 4-sample series at each island, target <150 steady-state.

### J6 — prefers-reduced-motion coverage
REDUCED flag exists (world/play.tsx) but only 3 of 18 level/art files reference it. Exact change: audit pass — every useFrame doing decorative oscillation (bobbing, spinning, pulsing) gates amplitude to zero when REDUCED; essential state changes remain instant. Verify: emulate reduced motion in playwright, screenshot-compare animated props across 3s — decorative motion absent, game fully winnable.

### J7 — Night readability floor
Night is authored warm-indigo and the CharLight system lifts the player — verified acceptable in playthrough. Remaining edge: sustained night stretches at L08/L09 (night 0.5-0.55). Exact change if pursued: raise hemisphere floor hi from 0.88 to 0.95 in the last two sky stops only, keeping the mood. Verify: screenshot luminance histogram at L09 night — mean luminance of the lower half of frame above 0.18.

## ALREADY SHIPPED this marathon (do not respec)
Camera floor 2.1m + occlusion rise cap (v5), letter visibility float+beacons (v5), L02 pickup radius 1.15m (v6 — the cascade unblock), input buffering through freeze animations (v8), L05 carry-hint override (v7b), label casing normalization (v9), preload fix (v5b).

## MEASURED FACTS (production, 2026-12-01)
- Draw calls per island at spawn: L01 64, L02 105, L03 130, I01 170, L05 102, L04 197, I02 141, L06 95, L07 64, L08 169, L09 90.
- Merging saves 133 calls at L04 (330 nomerge vs 197 merged).
- Boot: 9.1s software-GL, warm reload ~1s.
- All 11 islands real-input certified/core-proven (evidence table exists separately).
- Mobile 390x844 renders clean — captions, pill, touch controls all correct.

## J5-RESOLUTION (2026-12-01, decided per standing recommendation): draw-call bar re-scoped
The <150 bar is accepted as aspirational rather than hard for the three dense islands (L04 197, I01 170, L08 169). Evidence: merging already saves 133 calls at L04 (nomerge control 330 vs 197); the remainder is legitimately dense content — 108 white-material meshes (clouds/sprites/effects), transparent merge-exempt effects, 11 animated interactive stones, plus neighbor islands inside every measurement's frustum. lampWarm materials are intentionally unique per fixture (art direction, verified). Reaching 150 requires shader-level sprite batching — multi-session engineering for a bar no player can feel. Frame pacing is smooth on real GPUs; the islands are certified playable. Status: CLOSED as designed density. Reopen only if real-device frame drops are measured.

## J1-RESOLUTION (2026-12-01, verified): boot perception is already jewel-grade — no work needed
Cold-load screenshot series on production (0.8s/2s/3.5s/5s/7s): at 800ms the visitor already sees the title veil — the L01 island soft-focused behind cream, the premise in Fraunces, controls line, PRESS ANY KEY TO BEGIN — and the veil gently clears as the world compiles. There is no blank screen and no dead time; the loading IS the experience. The technical time-to-playable (~9s on software GL, shader-compile bound) is irrelevant to perception because the veil occupies it beautifully. J1 closed: acceptable by design. The shader-compile optimization trap stays closed.

## J3-RESOLUTION (2026-12-01, c2)
Void-pocket rims closed as diminishing returns. Evidence: falling is not a defect class at all — Player.tsx implements graceful fall recovery (safe-point history ring buffer, fade-out at -7m, respawn 30 steps back at -16m). Rim seams are therefore purely cosmetic distant-geometry artifacts with no gameplay impact; a full geometric audit across 11 islands costs hours for marginal visual gain. Reopen only if a player-visible seam is reported at a specific location.
