# DESIGN ORACLE SPEC — ent (ent-01.vercel.app)
Written from measured production evidence 2026-12-01. The fleet's most mature editorial surface — a documented engineering film-journal.

## What peak-SOTA orgasmic looks like for this surface
Already near peak: warm paper editorial, every number sourced and underlined, documentary honesty ("they were on screen while it happened"). Peak is completing the evidence loop — the film itself — and keeping the reader oriented through 9670px of dense journal.

## VERIFIED STATE
- Documentary-journal layout: cream paper, numbered sidebar sections, ink-pill CTA "Pilot with us".
- Copy is the fleet's best evidence-writing: "73.1 tokens a second… 13 of 13 tokens came back bit-exact… served Qwen3.8-27B over bare wireless, on camera."
- 9670px — but the genre is documentary; length is intentional. Zero console errors.

## EXECUTABLE SPECS

### E1 — The film must be findable
"FILMED — SEPTEMBER 16, 2026" promises footage. Unverified: where the video actually lives. Spec: the first film embed or footage link appears within the first two viewports — if the numbers were on screen, the reader must be able to watch them be on screen. Verify: a playable video or a direct footage link is reachable before any scroll depth beyond 2 viewports.

### E2 — Reading position memory across the long scroll
9670px of numbered sections — the sidebar is the map. Exact change: the current section's sidebar number fills solid (others stay outline) via intersection observer — orientation costs zero attention. Verify: at 50% scroll the correct sidebar entry is marked.

### E3 — Number hover provenance
The underlined numbers link to evidence — verify they ALL do. Exact change: any number making a performance claim that doesn't link to its run-log/screenshot gets linked or de-emphasized. The journal's power is that every number is checkable — one unlinked claim erodes all of them. Verify: every underline in the runs section resolves to evidence.

### E4 — The pilot ask needs a concrete shape
"Pilot with us" — what does piloting mean? Exact change: the CTA destination answers three questions in one screen — what the pilot includes, what it costs (time/hardware), who it's for — before any contact form. Verify: the pilot page/section answers all three without scrolling.

### E5 — Mobile sidebar
Unverified: the fixed numbered sidebar at 390px — likely collapses or crowds. Verify: at 390x844 the nav doesn't consume reading width; if it becomes a top bar, section orientation (E2) still works.
