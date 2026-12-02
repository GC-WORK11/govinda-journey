# DESIGN ORACLE SPEC — Sign-Flow (signflow-landing.vercel.app = sign-flow-eight.vercel.app, same deployment)
Written from measured production evidence 2026-12-01. Repo: GC-WORK11/sign-wrap.

## What peak-SOTA orgasmic looks like for this surface
A visitor raises a hand and within fifteen seconds has typed their first word with it — wonder first, explanation after. The camera consent moment is the product's whole trust contract and it already reads honestly. Nothing about the page should delay or dilute that first wave of the hand.

## VERIFIED STATE
- Single-scroll landing (5758px): hero "Type and control your laptop without touching it" — strong honest copy — then narrative in large ASCII-art illustrations, then the live demo at #try, setup at #how.
- The demo is real in-browser camera sign recognition: "your hands appear here — the video never leaves this page, nothing is uploaded" — exemplary trust copy.
- Zero console errors landing + demo. Nav links are anchors (no broken routes). Both canonical hosts serve identical content.
- Art direction: hot-pink/magenta ASCII art on white — distinctive but the fleet's only non-warm surface.

## EXECUTABLE SPECS (ordered by value)

### S1 — The demo is the hero: collapse the distance to first wave
Today the camera demo sits ~4000px down a scroll narrative. Exact change: restructure to two viewports — v1: hero copy + the ASCII rose (it IS beautiful) + one pulsing invitation line "raise your hand — it types"; v2: the live demo itself. Everything else (narrative, setup, privacy) below. Verify: time from load to camera-permission prompt < 5s of user time, one scroll maximum.

### S2 — The empty demo card is a void
Before permission the demo area is a large blank white card with one small gray line — the biggest rectangle on the page is empty. Exact change: fill the consent-pending state with a slow looping ASCII-art animation of a waving hand (the product's own grammar — no new assets) plus the existing privacy line under it, consent button centered and pulsing gently. Verify: screenshot the pre-consent state — no rectangle larger than 15% of the viewport is featureless.

### S3 — Consent denial is a dead end (verify, then fix)
Unverified: what happens when camera permission is denied. Spec: a denied consent must produce the warm fallback — a prerecorded hands-typing loop playing inside the same card with a one-line "camera is off — watch it instead" — never an error string or a frozen empty card. Verify: deny permission in a probe; the card shows either the fallback loop or plain warm copy.

### S4 — Palette coherence decision (owner-level)
Hot pink/magenta is this product's only accent and it works for the ASCII-art identity — but it is the fleet's lone non-warm surface. Decision needed, not a spec: either bless pink as sign-flow's identity (it IS memorable) or shift the accent to the terracotta/rose-clay family (#c96a54 range) which keeps warmth while staying distinct from the other products. If shifted: the rose ASCII, record button, and logo dot all move together — three CSS variables.

### S5 — Small-type contrast pass
The privacy microcopy under the demo ("the video never leaves this page") renders in very light gray at small size — the single most important sentence on the page is the least readable. Exact change: raise to 13px minimum, ink at 70%+ opacity, keep the lowercase voice. Verify: WCAG contrast ≥ 4.5:1 against the card background.

## OPEN VERIFICATIONS
- Mobile 390px behavior of the ASCII art (long lines may overflow or shrink to unreadable).
- Whether the demo functions end-to-end with a camera present (headless probes have no camera — the consent flow needs a real-device pass).
