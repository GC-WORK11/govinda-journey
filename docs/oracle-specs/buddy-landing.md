# buddy-landing — polish spec (oracle lane, 2026-12-01)
Canonical URL: **buddy-landing.vercel.app** = the fleet's Buddy (local-first AI bots on per-bot VMs, github.com/GC-WORK11/buddy). Measured live.

## 0. BRAND COLLISION (owner decision required — not fixable by builders)
- `getbuddy.vercel.app` is a DIFFERENT product also named Buddy (owl coworking-presence app for Mac/Windows). Two live products sharing the name diverge the brand.
- `buddy.vercel.app` is a squatter (Chinese puzzle game). `buddy-app.vercel.app` is an empty shell.
- Recommendation: pick buddy-landing as canonical everywhere; unpublish or rename getbuddy if it's dead; link the canonical landing from every fleet surface that mentions buddy.

## 1. Dead primary CTAs — CONVERSION KILLER (highest priority)
Evidence: `a[href="#"]` instances carry the texts "buddy" (logo), "Get it for linux", "Source on github". Other instances of the same labels DO link to `https://github.com/GC-WORK11/buddy/releases/tag/v0.1.0-demo`. So some pixels of the primary CTA work and some don't — a coin flip for the stranger.
Fix: every "Get it for linux" → the release URL; every "Source on github" → `https://github.com/GC-WORK11/buddy`; logo → `/`. Zero `href="#"` on the page.

## 2. Hero subtext illegible over the sky
Evidence: the subtitle renders `color: rgb(26,22,16)` (near-black) at 16px Inter directly on the mid-blue cloud photograph, no text-shadow, no scrim. Over cloud-dark regions it disappears (reads like a strike-through in screenshots).
Fix: hero sub color → `var(--cream, #FFF8F0)`-equivalent light tone, plus either (a) a radial scrim behind the hero text block (`radial-gradient(60% 60% at 50% 38%, rgba(20,16,10,.42), transparent 100%)`, mirroring the journey finale scrim fix) or (b) `text-shadow: 0 1px 12px rgba(20,16,10,.55)`. Verify: subtext legible against both cloud-white and sky-blue regions at 1440px and 390px.

## 3. Grammar alignment
Body is Inter (correct per fleet grammar). Verify display headlines use Fraunces; if the current serif is a system fallback, load Fraunces (the journey already ships it — copy the font-face setup). Keep the sky-wallpaper continuity concept (product screenshots share the sky — it's a good unifying idea) but drop the photographic noise ~20% with a subtle cream-to-transparent top gradient so the type zone is calmer than the collage zone.

## 4. Verified healthy (do not touch)
- No horizontal overflow at 390px. Theme toggle present with localStorage persistence and prefers-color-scheme default. Copy tone is honest ("live, unedited") — matches the fleet's proof-density law; keep verbatim.

## Definition of done
Zero `href="#"`; subtext passes legibility at both viewports against the busiest cloud region; headlines confirmed Fraunces; no regression to the mobile layout.
