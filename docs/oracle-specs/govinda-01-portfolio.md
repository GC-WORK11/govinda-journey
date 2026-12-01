# ORACLE SPEC 001 — govinda-01.vercel.app — "peak-SOTA orgasmic"
**For the builder executing this: every value is exact. Nothing here is a vibe. Implement in order; each section is independently shippable.**

Current DNA (measured from live DOM+CSS): Newsreader Variable + Space Grotesk Variable + ui-monospace; `--color-bg:#fbfbfd`, `--color-tile:#f2efe6`, `--color-ink:#161616`, ink-2 `#85827a`, rule `rgba(22,22,22,0.08)`; warm shadows `0 0 0 1px #3c2d1412, 0 12px 22px -14px #3c2d1457`.

## 1. Hero — the 900ms verdict zone

**1.1 Name as two-line display statement.**
- Newsreader Variable, weight 340, `font-variation-settings:'opsz' 144`, size `clamp(64px,9.2vw,128px)`, line-height 0.94, letter-spacing `-0.035em`.
- Line 1 `Govinda` at x=6vw. Line 2 `Chauhan` indented `0.55em`, italic, weight 300. The italic/roman contrast IS the hook.
- Same line after em-dash: `i build things that measure themselves.` — only `measure themselves` in italic `#5a4ed1`.
- Whole block permanent `transform:rotate(-1.2deg);transform-origin:0 100%`. Tilt is constant, not hover.

**1.2 One mono line only:** `delhi — iit patna — every number measured` — ui-monospace 11px, `+0.02em`, `#85827a`, margin-top `clamp(28px,4vh,48px)`. Delete all other hero meta/badges/pills.

**1.3 Height `92vh`** before first tile edge. Bottom 8vh shows top 24–40px of first tile — cut-off content is the only scroll cue. No chevron/arrow/"scroll" label.

**1.4 Entrance once, 900ms total:** t=80ms name block `translateY(14px)+opacity:0 → rest` over 640ms `cubic-bezier(0.22,1,0.36,1)`; t=260ms mono line fades 400ms. No scroll parallax. `prefers-reduced-motion`: all instant.

## 2. Project tiles — the proof grid

**2.1 Structure per tile (no exceptions):**
```
[tile: radius 2px, bg #f2efe6, padding clamp(28px,3.4vw,44px)]
 row1 name — Newsreader italic 400, clamp(28px,3.2vw,44px), -0.015em, accent (AA hexes in §4)
 row2 one-line what-it-is — Newsreader 400 17px/1.5, #161616, max-width 58ch
 row3 THE STAT — Newsreader italic 300, clamp(44px,5.4vw,72px), accent, -0.02em; caption mono 11px #85827a lowercase
 row4 mono links 12px: `site · code · paper` canonical order, `·` separators 8px margins, ink, underline offset 3px hover-only
```

**2.2 Rhythm:** even tiles `margin-right:clamp(24px,8vw,120px)`, odd mirrored. Vertical gap `clamp(64px,10vh,120px)` constant. Rotation alternates +0.6deg/−0.5deg — never more than ±0.8deg on tiles.

**2.3 Motion:** IntersectionObserver threshold 0.15: `translateY(18px)→0 + opacity`, 560ms same easing, stagger 60ms. Hover (pointer:fine): `translateY(-3px)` + shadow `0 0 0 1px #3c2d1412, 0 18px 34px -16px #3c2d1466` over 240ms. Never scale — lift is craft, scale is cheap.

**2.4 Every stat links evidence:** caption carries quiet `measured →` link to the measurement log. The thesis made structural.

## 3. The measurement strip — signature element

Once, after second tile: full-bleed band bg `#161616`, padding `clamp(40px,6vh,72px) clamp(24px,6vw,80px)`. Mono 12px uppercase `+0.09em` white 60%: `every number on this page was measured. the misses are published too.` Below, Newsreader italic 300 `clamp(32px,4vw,52px)` white: `81% of the quality — short of the target, published anyway.` Perfectly straight — the discipline IS the point. No other portfolio on earth publishes its failure bar in display type.

## 4. Color discipline

Accents ONLY in: project names, stats, hero italic hook, link hovers. AA-measured hexes: violet `#5a4ed1` (5.9:1), blue `#1f6fc2` (4.94:1), magenta `#c22a77` (5.22:1), green `#177a35` (5.1:1 — NOT #1f9e46, fails 3.37:1 small), red `#c2423f` (4.8:1 — NOT raw #e5484d 3.79:1). No third surface color beyond the two papers.

## 5. Typography law

Sizes: 11px mono micro · 12px mono links · 15px caps meta · 17px body · clamp display. Nothing between 17 and 28px — the jump IS the hierarchy. Newsreader = all prose+display. Space Grotesk = ONLY uppercase labels 11–12px `+0.09em`. Mono = numbers/links/meta. Display always negative tracking; labels always positive; never zero.

## 6. Person section — restraint as power

One column max-width `58ch` at 6vw. Wandering-India copy verbatim, Newsreader italic 19px/1.6. No collage, no stats. Closer: `govindasince2004@gmail.com` Newsreader italic clamp(24px,3vw,36px) mailto, underline `#177a35` 1px offset 4px. Nothing after except footer mono.

## 7. Performance budget

Fonts: Newsreader+Space Grotesk variable subsets woff2 `font-display:swap` ≤110KB. Hero must read correctly in Georgia fallback on Slow 4G. Total page ≤400KB. Thumbnails AVIF ≤1200px lazy. No framework runtime — IntersectionObserver+CSS only; >40KB gzip JS for this page is a bug.

## 8. Motion signature

Exactly ONE perpetually moving element: a 1px rule (`#161616` at 12%) under the hero mono line, drifting `translateX` ±6px, 8s ease-in-out infinite alternate. Everything else moves only in response to the visitor. One heartbeat is alive; two is noise.

## Definition of done
1. All values verifiable in devtools. 2. Lighthouse perf ≥95, a11y 100, bp 100 mobile. 3. First-time visitor answers in 5s: who, what he builds, what proof. 4. The honest-miss band is the most-remembered element in a 30-second test.
