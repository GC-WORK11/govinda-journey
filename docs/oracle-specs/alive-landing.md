# ORACLE SPEC 003 — ALive (delhi-is-alive.vercel.app) — "peak-SOTA orgasmic" for the air instrument
**Executable verbatim. Current state: strong scrollytelling copy already exists ("The air is the story" / "AQI shows the air. Not what it does to you." / live app embed). The copy is the product's best asset — do not rewrite it. This spec is about making the instrument FEEL like an instrument: live, measured, atmospheric.**

Product truth: ALive is a measurement instrument wearing a consumer app's clothes. Its beauty must be the beauty of a precision gauge — the thermometer you trust, not the weather app you glance at. The emotional core: invisible threat made visible = the design must make air feel like a substance.

## 1. The atmospheric canvas — the signature move competitors can't copy

The page background is not flat. It is a **live generative particle field of the actual current Delhi air**, rendered in a fixed full-viewport canvas behind everything, opacity max 0.14:
- Particle count and turbidity driven by the live NCR mean µg/m³ — bad air day = denser, slower-drifting haze particles; good day = sparse, quick.
- Particles: 1–2px dots, ink `#161616` at 4–8% opacity on paper `#fbfbfd`, gentle brownian drift via simplex noise field, FPS-capped at 30, paused when tab hidden, disabled entirely under `prefers-reduced-motion` or `save-data`.
- Implementation: single `<canvas>` + vanilla JS, ≤ 6KB. No three.js for this — the restraint IS the design.
- Hard truth check: the particle density MUST bind to real live data (the same feed the app uses), not a random number. If the feed is down, the canvas hides — never fake the atmosphere.

## 2. Type system — the instrument panel

- Display/serif: Newsreader Variable (fleet coherence) for the emotional narrative lines — "The air is the story."
- **The numbers — the soul of this product — are ui-monospace, always, everywhere.** µg/m³ readings, cell counts, minutes, doses. Mono is the visual signature of measurement. Never set a live reading in a proportional face.
- Scale: 12px mono meta · 16px body · 19px narrative lead · clamp(36px,5.5vw,64px) section displays · clamp(72px,11vw,140px) for exactly ONE number: the live NCR mean when it first appears.
- The live mean treatment: mono, weight 400, ink, with the unit `µg/m³` at 0.25× the numeral size, and a 6px round status dot 8px before it — green/amber/red by WHO band (exact hexes: `#177a35` `#b25e09` `#c2423f` — AA-measured). The dot pulses once (scale 1→1.3→1, 600ms) each time the value updates — the pulse IS the liveness proof. No continuous pulsing: heartbeat not alarm.

## 3. Scrollytelling structure — keep the narrative, fix the physics

The existing four-act structure (Living/Travelling/Stepping out/Staying in) is right. Elevate:
- Each act transition: the act title ("Every trip costs more than the fare.") pins for exactly 60vh of scroll, then releases — use CSS `position:sticky`, NOT scroll-jacking JS libraries. Scroll-jack is hostile on mobile and breaks the back-button trust.
- Narrative lines: Newsreader italic 300 for the emotional fragments, roman for the factual follow-ups. The italic/roman alternation IS the voice: feelings italic, facts roman.
- Copy law: every quantitative claim must carry its number in mono inline. "Each one fills your lungs differently" → followed by the actual comparative doses (car/metro/auto/foot) in a mono micro-table — if those numbers exist in the model. If they don't exist yet, the line stays qualitative — never invent a dose.

## 4. The live app embed — the moment of truth

- "The app is running live below — try it." — this embed IS the conversion event. It must load fast and work instantly.
- Defer the embed until it's within 600px of viewport (IntersectionObserver); show a paper-tile skeleton with a mono `loading the live air…` line.
- The embed frame: radius 2px editorial sharp, 1px `rgba(22,22,22,0.12)` border, NO phone mockup chrome around it — it's a tool not a screenshot.
- Above the embed, the mono strip: `live station readings · N cells · rebuilt every 15 min · this one Xs old` — with N and X live. The "this one Xs old" counter is the single most trust-building microcopy on the page — it admits staleness honestly. Keep it always visible, updating every second.

## 5. The dose receipt — the memorable artifact

After "Watch it work", add the conceptual closer (if the product supports it): a specimen trip receipt rendered as a physical receipt — mono type, dashed perforation borders top/bottom, slightly rotated `-0.7deg`:
```
connaught place → igi airport
--------------------------------
car, windows up     34 min     +41 µg·hr/m³
metro               52 min     +28 µg·hr/m³
--------------------------------
the metro costs you 13 less.
```
(Numbers are FORMAT EXAMPLES ONLY — the builder must bind real model output; if the model can't produce per-mode dose yet, ship the receipt with whatever real quantities exist and cut the comparison line.)
This receipt is the screenshot people share. Design it to be screenshotted: self-contained, legible at 360px wide, no dependencies outside its border.

## 6. Color — air has no color, so ink and status only

- Zero decorative color. Paper/ink/two-paper fleet system.
- The ONLY hues: the three WHO band status colors `#177a35`/`#b25e09`/`#c2423f`, appearing exclusively in: the live dot, band labels, dose deltas on the receipt. Color = severity, always. The moment color decorates, the instrument dies.
- The map cells (if map visible) use ink-alpha steps, not color — save color for verdict.

## 7. Motion law — instrument calibration, not animation

- The scroll narrative uses sticky-pinning and fade-through only (`opacity` + `translateY(8px)`, 420ms). Nothing slides horizontally. Air doesn't slide; it settles.
- Numbers that update live cross-fade over 300ms — never snap, never count-up-animate. Counting-up is a slot machine; cross-fade is a gauge.
- The particle canvas is the only perpetual motion. Everything else is response-only.

## 8. Performance — a Delhi page must survive Delhi networks

- LCP ≤ 2.0s on 4G-throttled mobile. The particle canvas initializes AFTER first paint (requestIdleCallback).
- Total first load ≤ 500KB before the app embed; embed budget separate ≤ 1MB.
- Fonts: Newsreader subset only (mono is system ui-monospace — zero font cost for the most-used face, which is correct for an instrument).
- If the live data feed is unreachable for > 10s, the page must degrade to static copy with a mono `live feed unreachable — showing the method` note. Never skeleton-spin forever.

## 9. The footer — measurement pride

- Mono 12px: `alive — delhi's air, counted · sensors + satellite + wind, one field · every reading public`
- Link the data methodology. An instrument that can't show its calibration is a toy.

## Definition of done
1. Particle density observably different on a high-AQI day vs low-AQI day (test by feeding the binding two values in devtools).
2. "This one Xs old" counter live and honest.
3. Lighthouse mobile perf ≥ 92 (canvas cost is real — budget for it), a11y 100.
4. A first-time visitor in 10 seconds understands: this tells me what the air does TO ME, not just what it is — and can try it live without signing up.
5. Screenshot test: the dose receipt, screenshotted alone, makes someone who has never heard of the product ask what it is.
