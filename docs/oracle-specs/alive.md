# DESIGN ORACLE SPEC — ALive (delhi-is-alive.vercel.app)
Written from measured production evidence 2026-12-01. Two surfaces: the narrative landing at / and the product at /app/.

## What peak-SOTA orgasmic looks like for this surface
A Delhi resident opens the link and within ten seconds knows the air where they stand and what it costs them — no story tax first. The data is alive and honest: every number says where it comes from and how old it is. The warm editorial voice the intro already has carries INTO the product, not as a gate before it.

## VERIFIED STATE (production, headless chromium)
- Landing: scroll-driven narrative (scrollHeight 7922px) — elegant warm-minimal serif editorial, arcs animating, persistent 'skip' bottom-center. Zero console errors.
- Product /app/: phone-frame layout on desktop (centered device on cream). Warm cream, huge terracotta serif numerals. "Where to?" search is the core interaction. Zero console errors, zero input elements outside the search.
- **DEFECT (silent-empty-intel): "Air map — 0 live station readings" while header claims "live preview · real data".** The headline number is the field's NCR average, not per-station readings.

## EXECUTABLE SPECS (ordered by value)

### A1 — Fix or honestly degrade the station feed (BLOCKER-CLASS)
Root-cause the station pipeline (likely an external API whose error path empties silently — same class as kairo's OSV). Until fixed: the map card must not claim a count of zero as if it were a reading — change the copy to state the feed status plainly ("station feed down — showing the regional average") and dim the "real data" claim site-wide while zero stations are live. Verify: production shows either N>0 stations or the honest degraded copy; probe with network inspection to find which endpoint 4xx/5xxs.

### A2 — Kill the forced narrative tax
7922px of scroll narrative before "open the app" — and the scroll is gesture-jacked (window.scrollY never moves; custom container). Peak-SOTA landing law: the product IS the story. Exact change: collapse the narrative to one viewport height — headline, one line, one arc animation, and the "open the app" pill above the fold. Move the full story behind a quiet "the long version" link. Verify: time-to-first-clickable-app-link < 2s from load, no scroll required. The 'skip' control: verify it actually jumps to the end — if it's meant to and doesn't (evidence inconclusive), fix or remove it.

### A3 — Desktop deserves a desktop layout
On desktop the product renders as a centered phone mockup on empty cream — half the viewport is blank margin. Exact change: at ≥1024px widen to a two-pane layout — left: the search + hero number + hourly strip (the same components, fluid); right: the air map full-height. The phone frame is fine as a marketing device on the landing, not as the product's only desktop mode. Verify: at 1440x900 the map occupies ≥35% of viewport width; no dead margins.

### A4 — Number provenance in the type itself
The "live preview · real data" microcopy is the honest instinct — extend it: every big number carries its age and source inline ("35 µg/m³ · measured 4 min ago · 12 stations"). The "air reading: 18 min old" pattern already exists — hoist it adjacent to the numeral instead of below the fold. Exact change: move the staleness line into the hero block, tabular-nums, ink2 color, 12px. Verify: hero number and its age visible in the same screenshot region at 390px and 1440px.

### A5 — Search empty-state warmth
"Where to?" is the product's verb. Unverified: what it returns, whether it handles a non-Delhi query. Spec: the empty/no-coverage answer must be a warm sentence with the nearest covered place offered, never a bare "no results". Verify with probes: "cp", "connaught place", "mumbai" — each produces either dose-costed routes or the warm fallback.

## OPEN VERIFICATIONS (flagged, not specced)
- Whether the skip control works (scroll-jacked container made it unmeasurable headlessly).
- Whether "Where to?" search actually functions (zero input elements found outside it — needs interactive probe).
- Whether the 90-second embedded product video is real footage or a mockup — if mockup, replace with a live embed of /app/ itself; the product is more honest than any video.
