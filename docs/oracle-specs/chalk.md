# DESIGN ORACLE SPEC — chalk (chalk-01.vercel.app)
Written from measured production evidence 2026-12-01. Product: classroom-assistant web app, live UI at the root.

## What peak-SOTA orgasmic looks like for this surface
A teacher opens it mid-class, one hand on the whiteboard pen, and the thing they need is already the biggest thing on screen. The blob mascot is the product's warmth — it should feel alive, not decorative. Every class card tells the truth about what needs attention today.

## VERIFIED STATE
- Not a landing — the root is the working product: sidebar (Main/Students/Management), bots list, class list with unread badges, quick-action chips (Make a test / Plan a lesson / Check homework), composer with voice button.
- Clean modern SaaS design, pink/magenta blob mascot with eyes — friendly, competent.
- Zero console errors. Renders fully at first load (900px single viewport app).

## EXECUTABLE SPECS

### C1 — The empty state is the product's first impression
"What should we do today?" + blob + three chips is decent — but the blob is static and the space is vast. Exact change: the blob breathes (2.5s scale 1.0↔1.03 ease-in-out, respects reduced-motion) and its eyes follow the cursor subtly within ±6px — the cheapest alive-feeling trick in existence. Verify: static screenshots at t=0/1.2s show visible scale difference; reduced-motion emulation shows none.

### C2 — Class cards need truth-density
Sidebar class rows show one line of preview text — a teacher scanning between classes needs the attention state, not a message fragment. Exact change: each class row's second line becomes the actionable fact — "2 unread · worksheet due Monday" — with the unread count in the accent color only when nonzero. Verify: sidebar rows at 1440px show the attention fact without truncation.

### C3 — Palette decision (same owner-level question as sign-flow)
Bubblegum pink blob + blue/green/orange class avatars + white SaaS shell — competent but generic-startup. The fleet's warm law would shift the shell toward cream/paper and the accents toward clay tones, keeping the pink blob as the single mascot accent (it works — it's the brand). Decision for the owner. If shifted: background #faf7f2, sidebar #f3eee6, text ink #3b3330 — blob unchanged.

### C4 — Composer focus discipline
The composer's voice button is strong but the input row visually floats — no visible keyboard focus path. Exact change: focus-visible ring in the accent pink at 2px offset 2px on the composer and every chip; tab order verified composer-first on load. Verify: keyboard-only probe can send a message without a mouse.

### C5 — Verify the data is real
The classes/messages may be demo fixtures ("Riya: Thank you ma'am", "Class 8B · 38") — if the root view is a demo mode, it must say so in one quiet line ("previewing with sample classes — connect yours"). Never fake silently. Verify: find the data source; if fixtures, add the disclosure line bottom-left of the sidebar, ink2, 11px.
