# Production typography/copy/readability audit — `index-CA7V1019.js`

Live target audited: <https://govinda-journey.vercel.app/>  
Deployment scope: `dpl_EmntgEngRKXRqCFWRw52FwsCf9by` / `assets/index-CA7V1019.js`  
Evidence: `production-typography-ca7/metadata.json` plus 24 desktop/mobile screenshots in `production-typography-ca7/screenshots/`.

## Coverage

Captured at desktop 1440×900 and mobile 390×844:

- start menu
- HUD/chapter card
- long dialogue surface
- all five mechanic/instruction overlays: build order, sign match, shard balance, evidence post, workshop questions
- journal top and bottom
- pause/quality/control copy
- finale completion surface

The loaded production resources were verified as `assets/index-CA7V1019.js` and `assets/index-BR8XZYJi.css` on both viewport passes.

## Automated typography result

- 24/24 state captures completed.
- DOM audit extraction errors: 0.
- Text elements smaller than 10px: 0.
- Debug-looking tokens (`undefined`, `NaN`, `[object`, framework internals): 0.
- Horizontal text overflow: 0.
- Automated vertical-overflow hits on large serif headings were manually reviewed and are line-height/scrollHeight measurement false positives; the screenshots show no clipped heading text.
- Journal rows outside the viewport are inside the intentional scrollable journal sheet, not clipped layout.

## Lane-owned copy defects fixed

1. **Workshop board contradicted the chapter premise.**  
   Production showed the classroom notice-board title as `hackathon`, while the chapter is explicitly school workshops/classes, not a hackathon.  
   Fix: `src/v6/art/environments/HackathonClassroom.tsx` now titles the board `workshop`.  
   Before evidence: `production-premium-sweep-d9e0/screenshots/desktop-workshop-students.png`  
   After evidence: `typography-fix-evidence/desktop-workshop-board-label.png`, `typography-fix-evidence/desktop-close-workshop-board-label.png`

2. **Sign-Flow note used unclear jargon.**  
   `gesture takes` read like filming/ML jargon rather than plain instructional copy.  
   Fix: `src/v6/art/environments/SignFlowLab.tsx` now uses `gesture samples`.

3. **Ent plaque could appear to conflict with the latest 35B result.**  
   The plaque said `four laptops · one 27B model` without qualifying that this was the first run, while nearby story copy leads with the latest 35B/212.7 tokens-per-second result. Both are true, but the unqualified plaque could read as inconsistent.  
   Fix: `src/v6/art/environments/EntComputeRoom.tsx` now says `first run · four laptops · 27B`.  
   After evidence: `typography-fix-evidence/desktop-close-ent-first-run-plaque.png`

## Remaining parent-owned copy findings

### P2 — Sign-Flow completion sentence misstates the measurement subject

Current production text in `src/v6/ui/Mechanics.tsx:135`:

> 92.1% of signs read correctly by five people the system had never seen. 0 wrong words out of 1,200.

This reads as if the five people read the signs correctly. The journal fact at `src/v6/story/chapters.ts:363` says the system recognized 92.1% of signs correctly. The compressed `0 wrong words out of 1,200` also reads less clearly than the journal wording.

Production evidence: `production-typography-ca7/screenshots/desktop-mechanic-sign-match.png` and `mobile-mechanic-sign-match.png`.

Minimal parent-side replacement:

> The system recognized 92.1% of signs correctly across five people it had never seen. Zero wrong words across 1,200 outputs.

### P3 — Tier capitalization is inconsistent

`src/v6/story/chapters.ts:526` uses:

> Tier-2 / tier-3 classroom

Evidence: `production-typography-ca7/screenshots/mobile-journal-bottom.png`.

Minimal parent-side replacement:

> Tier-2 / Tier-3 classroom

## Copy surfaces reviewed as clean

- Start-menu summary, quality labels, and control hints are readable and fit desktop/mobile.
- Chapter cards use consistent place/title/kicker hierarchy.
- Dialogue copy is plain, in-voice, and not truncated in the sampled longest Ent dialogue.
- Mechanic instructions are understandable and fit; dense mobile overlays are intentionally scrollable.
- Journal fact copy is generally specific and careful.
- Finale copy/links fit cleanly on both viewports.
- In-world plaques/signs use consistent handmade label styling; tiny sublabels are decorative context rather than required reading.

## Validation

- `corepack pnpm exec tsc --noEmit`: passed.
- `corepack pnpm build`: passed in 10.82s.
- No parent-owned runtime/story/UI/collision files were edited.
