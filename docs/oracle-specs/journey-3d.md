# ORACLE SPEC 007 — govinda-journey — the playable 3D world of a life — "peak-SOTA orgasmic"
**Executable direction-level spec. Current state: placeholder shell (1073 bytes). This is the fleet's most ambitious surface — a 3D web world anyone can walk through a link. This spec defines the experience architecture, the visual language, and the hard technical floor. It is longer than the polish specs because there is nothing to polish — only to build.**

## 0. The concept in one breath

A first-person walk through Govinda's India: fifteen cities, mountain trails, and the work — a low-poly, flat-shaded, fog-lit world where each place holds one true story, told in a few lines of Newsreader italic when you stand still inside it. Not a game with objectives — a walk with memories. The feeling target: the first ten minutes of a quiet walking sim, compressed into a webpage that loads in seconds.

## 1. Hard technical floor — the decisions already made for the builder

- **Engine: three.js, no exceptions.** No Unity-webgl (multi-MB runtime, 20s+ loads — instant failure), no Babylon (heavier than needed). three.js r160+ via module import, tree-shaken.
- **Total initial download budget: ≤ 1.8MB gzipped including engine.** The world streams in chunks after first interaction. Engine ~600KB gz leaves ~1.2MB for the first zone's geometry+textures.
- **Visual language: low-poly flat-shaded diorama.** Not realism — REALISM IS THE ENEMY (uncanny valley + megabytes of textures). Reference register: the flat geometric warmth of a paper-craft model. Every mesh: flat shading, no PBR textures, vertex colors or 1–4 color palette materials.
- **Lighting: one hemisphere light (sky warm `#e8e0d0` / ground `#3a3230`) + one directional sun with shadows at 1024px cascade. Fog: `THREE.Fog` color-matched to sky, density tuned per zone — fog is the atmosphere AND the LOD hider.**
- **Frustum + fog + chunk streaming**: world split into zones of ~80×80m; only current + adjacent zones resident. The visitor never sees a loading bar after the first one.
- Device floor: 60fps on a 2020 mid-range Android (Mali-G57 class) at reduced pixel ratio (min(devicePixelRatio, 1.5) desktop, 1.25 mobile). Auto-degrade: if frame time > 22ms for 2s sustained, drop pixel ratio 0.25 steps until stable.

## 2. Controls — the walk must feel good in 3 seconds

- Desktop: WASD + mouse-look pointer-lock (click to enter). Shift = walk faster (never "run" — this is a walk). Space = small hop only if terrain demands it.
- Mobile: left half of screen = virtual stick (drag from first touch point, not fixed-position — fixed sticks fail every hand size), right half = drag look. No buttons beyond that. Test: completable one-handed on a 6.1" phone.
- Movement tuning: walk speed 3.2 m/s, acceleration/deceleration 300ms smoothing — instant-stop movement feels robotic; the glide IS the meditation. Camera: eye height 1.65m, subtle head-bob ±0.02m at step cadence (amplitude halved from game-default — nausea is the enemy), disabled under prefers-reduced-motion.
- Collision: simple capsule-vs-mesh against walkable geometry only. The visitor should never fight the world.

## 3. The world structure — chapters, not continents

Fifteen cities is content for months. Ship the spine first: **5 chapters, each one small enough to be hand-crafted with love**.
- Chapter format: a single diorama space (60–100m across), one dominant visual motif, one memory text.
- Canonical first five (builder verifies against the true biography — these are structure, the content must be true): (1) the mountain trail — zigzag path ascending through fog, prayer-flag-equivalent color accents; (2) the city of first code — a small room with a desk and a machine glowing; (3) the river city — water plane with the simplest possible animated shader (two scrolling noise-normal maps, nothing more); (4) the monastery conversation — two stone seats facing each other under one tree; (5) Delhi — the densest diorama, ending at the point where the work began.
- The walk between chapters: a simple path with a fog-gate transition (walk into dense fog, zone swap behind the whiteout — the oldest trick in games because it still works).

## 4. The memory system — where the design becomes editorial

- Each chapter has 1–3 memory points, marked by nothing more than subtle light: a slightly warmer pool of sun, a single floating dust-mote drift (one small particle system, ≤ 40 particles, additive faint).
- Standing inside a memory point for 1.2s: the memory appears — Newsreader italic, clamp(20px,3vw,28px), ink-dark text on a paper `#fbfbfd`-at-92%-opacity panel with the fleet torn-paper edge treatment (the SAME fragment language as the resume system — fleet coherence at the emotional climax), max 4 lines. It fades in over 600ms, stays while you stand, fades 400ms when you walk away.
- The copy law applies absolutely: true, first-person, measured where numbers exist, zero self-deprecation, zero yapping. Each memory written like the best line of his portfolio, not a diary.
- Audio: optional ambient layer (wind on the mountain, room tone in the city) at −24dB, off by default with a small mono `sound` toggle — auto-playing audio is violence.

## 5. The opening 10 seconds — where most 3D sites die

- t=0: paper background, the title in the fleet display type: `the journey` Newsreader 340 clamp(48px,7vw,96px) with a `-1deg` tilt (fleet signature), mono subline `a walk through fifteen cities — wasd or touch`.
- The FIRST zone begins loading instantly in background. A mono 11px progress line counts assets honestly: `loading the trail — 400kb of 1.1mb` — real numbers, not a spinning circle.
- Entry: the moment the first zone is ready, the title fades and the visitor is STANDING ON THE TRAIL — no menu, no "press start". The walk IS the menu.
- Total time-to-standing: target ≤ 4s on 4G, hard ceiling 6s.

## 6. Visual grammar — the rules that make it feel expensive

- Palette per zone: exactly 5–7 colors, flat. Mountain: slate blues + warm stone + one saffron accent. City: warm dusty ochres. The accent color discipline is the fleet law transposed to 3D.
- No texture maps on terrain: vertex-color gradients only. Detail comes from GEOMETRY DENSITY where the eye goes (the path), sparseness where it doesn't (the periphery dissolves in fog).
- The sun never moves. Moving light is a tech demo; fixed light is a painting.
- Sky: flat fog-color gradient dome, no skybox textures. Maybe — only in the mountain chapter — low flat-shaded geometric peaks as silhouettes in fog. The silhouette IS the Himalaya; detail would kill it.

## 7. The credits of truth

- Final chapter exit or world edge: a single mono line floating in fog: `fifteen cities, walked for real — this is the small version. govinda-01.vercel.app`
- That's the entire conversion ask. The journey doesn't sell; it lingers.

## 8. Performance & accessibility law

- FPS meter in dev only; ship with an auto-quality system as specced in §1.
- prefers-reduced-motion: teleport navigation replaces walking (click/tap memory points as nodes), no head-bob, no fog transitions.
- The entire walk must be completable in ≤ 12 minutes; a visitor's average completion ~4 minutes for chapter one alone is success. Measure real engagement honestly once live.

## Definition of done
1. Stranger test: handed the link with zero context, they are walking within 6 seconds and understand the memory mechanic within 30.
2. 60fps sustained on a 2020 mid-range Android through chapter one.
3. Every memory text true and in his voice — owner sign-off on copy, not builder's invention.
4. Zero loading screens after the first entry.
5. Someone screenshots a memory panel and shares it — the torn-paper-in-the-fog moment is the viral artifact.
