# ORACLE SPEC 005 — Sign-Flow (sign-flow-eight.vercel.app) — "peak-SOTA orgasmic" for gesture control
**Executable verbatim. Current state: quirky ASCII-art hand hero, try/setup structure, promise "type and control your laptop without touching it". The ASCII art is actually a personality asset — but it's a sketch, not a product page. This spec keeps the weirdness and gives it proof.**

Product truth: Sign-Flow is the fleet's magic trick — wave your hand, the machine obeys. Magic tricks live or die on one thing: the audience must SEE it work, immediately, with zero setup. The page's job is not to explain gesture control — it is to make the visitor's hand involuntarily twitch toward trying it. Peak-SOTA here = the try is one click and the proof is instant.

## 1. The hero — the live mirror, not a description

- The hero centers on a **webcam-permission-gated live demo**: a single button `raise your hand` (chalk-red or ink, depending on contrast — measure: ink bg `#161616` white text passes everywhere) that requests camera access and drops the visitor directly into the working demo.
- Around the button, the honest consent line in mono 12px: `video never leaves your machine — the model runs in your browser` — but ONLY if that is technically true. If inference is server-side, the line must say where video goes, in equally plain words. This line is the product's entire trust contract.
- Above: the headline `type without touching.` — Newsreader 340 clamp(44px,6.5vw,80px), `touching` in italic. Subline in 18px/1.5 max-width 48ch: one sentence naming what you can do (type, move the cursor, control) — no adjectives.
- The ASCII hand stays — but demoted: it becomes the favicon-adjacent brand mark and the loading-state glyph, NOT the hero visual. The hero visual is the visitor's own hand.

## 2. The no-camera path — respect the refusal

Half of desktop visitors will deny camera or be on a machine without one. The denial path is not an error — it's the second experience:
- Instant swap to a recorded real-session video (or frame-sequence if video is heavy): a real hand, real gestures, real keystrokes appearing. Caption mono 11px: `recorded live, unedited`.
- The video shows one failure too — a gesture misread and corrected. Perfect demos are propaganda; failure-tolerant demos are products.

## 3. The gesture alphabet — the spec-sheet moment

The product's craft surface is the gesture vocabulary. Present as a mono table, one gesture per row, exactly:
```
open palm      → cursor moves
pinch          → click
fist hold 1s   → drag
two fingers    → scroll
```
(The actual gestures must be the real implemented set — strike invented ones, add missing real ones.) Each row: gesture name mono 12px left, arrow center, effect right. Generous 26px row height. No icons needed if none exist — mono spec sheets are the fleet's trust signature. If simple line-drawn gesture glyphs exist or can be drawn in 1px stroke SVG, they sit left of the names at 20px square.

## 4. The accuracy numbers — measurement pride (fleet law)

- The master's verified numbers exist: 92.1% accuracy on 5 signers, 0/1200 words wrong in the typing test. These MUST be on the page — they are the difference between a toy and an instrument.
- Treatment: the stat-block pattern from the fleet — `92.1%` Newsreader italic 300 clamp(48px,6vw,72px) in blue `#1f6fc2`, caption mono 11px `accuracy across five signers, measured`. Second stat `0` same size — caption `words wrong in a 1200-word typing test`.
- If the numbers have moved since measurement, update or drop — never publish stale precision.

## 5. Setup — the honest cost

- One section: `setup takes four minutes` (or whatever the true median is — measure, don't guess).
- Steps in numbered ritual cards (fleet pattern: oversized italic numeral, mono step name, one sentence + copyable command where applicable).
- Requirements stated plainly in mono 12px: OS versions, camera requirements, what permissions and why. Hidden requirements discovered later are the #1 killer of tools like this.

## 6. Motion law — hands, not elements

- The visitor's own hand is the motion. Page elements: fleet-standard fade+rise only.
- The demo cursor/gesture reticle inside the live view gets the one continuous animation: a 1.5px stroke ring that breathes ±8% scale at 1.6s period — it reads as "tracking you".
- No particles, no parallax, no scroll-jacking.

## 7. Performance & privacy budget

- If inference is in-browser: model size stated honestly on the page (`the model is N mb, downloads once`) — hiding a 40MB download behind a silent spinner is a betrayal.
- LCP ≤ 1.8s before any model loading; the hero button must be instantly interactive.
- Camera stream: zero frames persisted, state it.

## Definition of done
1. Visitor with a camera is INSIDE the working demo within 2 clicks of landing.
2. Visitor without one still sees unedited real proof within 5 seconds.
3. The 92.1% / 0-wrong numbers present and current.
4. Every gesture in the alphabet table actually works in the demo.
5. Privacy line accurate to the real architecture — verified against the code, not assumed.
