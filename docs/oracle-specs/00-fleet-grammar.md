# Fleet grammar — cross-cutting patterns from all 10 surface specs
Read this before any individual spec. Patterns repeat across surfaces; fix once, apply everywhere.

## 1. The narrative-scroll tax (the fleet's #1 structural flaw)
ALive (7922px scroll-jacked forced intro), sign-flow (demo at ~4000px), doorway, ent — surfaces repeatedly bury the working product behind scroll narratives. The pattern to enforce everywhere: **the product or its live demo is reachable in one viewport or one click, always.** Narrative may exist below or beside, never as a gate. Measure time-to-product on every surface; anything over 5 seconds of forced consumption is a violation.

## 2. The empty-hero / empty-demo void
sign-flow's demo card is a blank white rectangle until camera consent; remote's hero underuses its painting; ALive's desktop is a phone mockup floating on empty cream. Rule: **the largest rectangle on any screen must never be empty.** Idle states get a living preview, a looping demo video, or a static poster frame of the product mid-use. Consent-gated surfaces show a poster + one-line consent ask, never a void.

## 3. Silent-empty external data
ALive serves "0 live station readings" while claiming real data; kairo had the OSV-class silent failure (now fixed and verified live). Rule: **every external data dependency needs a known-bad-input probe test and a visible degraded state.** Empty is never acceptable silently — show staleness ("last reading 2h ago"), never a zero that looks like a product truth.

## 4. Trust placement
sign-flow's "the video never leaves this page" and chimera's honest freemium framing are the gold standard — but they're positioned inconsistently. Rule: **the privacy/trust sentence sits within 100px of the action it protects** (camera button, upload, install command), not in a footer or FAQ.

## 5. Two grammars, one fleet
Warm-clay editorial (cream, terracotta, Fraunces) for consumer surfaces: ALive, sign-flow, remote, chalk, ent, portfolio. Dark-terminal for devtools: doorway, chimera, kairo, model-router. The violation to resolve: sign-flow's hot pink is neither. Owner decision needed: bless pink as sign-flow's identity accent within the warm grammar, or shift it toward terracotta/rust.

## 6. Proof density near claims
Every number on a landing needs provenance within one glance (ALive's NCR-average fallback mislabeled as live was the canonical failure). Rule: **stats carry a source line in ink2 at 12px directly beneath** — "live", "as of <date>", "demo data", or "projected" — never bare.

## 7. Demo-data honesty
chalk runs on demo data; chimera on sample corpus. Both must disclose inline at the point of use, not in docs. The fleet standard: a small caption "sample data — connect yours" wherever data is not the visitor's own.

## 8. Motion law
Consumer surfaces: soft clay physics, 200-400ms easings, nothing loops faster than 2s except living creatures. Devtools: instant or near-instant (100-150ms), density over delight. Everywhere: `prefers-reduced-motion` freezes decorative loops while keeping functional transitions (the journey PR #9 pattern is the reference implementation).

## 9. Mobile is a first-class surface
journey's portrait framing, ALive's phone-mockup desktop inversion — check every surface at 390x844 AND 1440x900. The failure mode to avoid: desktop-empty (desktop users get the mobile layout centered in void). Desktop gets expanded layouts, not scaled-up phone frames.

## 10. The conversion moment
Every surface has exactly one action it exists to produce (install command copy, camera consent, demo run, download). Identify it, measure the clicks/scroll to reach it, halve that distance. doorway's install command and remote's download pill are the reference implementations of making the moment one click from first paint.
