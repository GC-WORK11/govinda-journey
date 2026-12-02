# ORACLE SPEC 002 — chalk-landing — "peak-SOTA orgasmic" for the startup
**Executable verbatim. Current state: real copy exists and is GOOD — "You teach. Chalk does the paperwork." / how-it-works / parents install nothing / हिंदी / ₹299/mo / beta list. This spec does not rewrite copy; it weaponizes it. Every value exact.**

Product truth that shapes every decision: the buyer is a TEACHER, often on a mid-range Android phone, often on flaky 3G/4G, possibly more comfortable in Hindi than English. Peak-SOTA here is NOT Awwwards-showoff — it is *instant trust on a ₹8,000 phone*. Gorgeous means: type that feels like a beautifully printed schoolbook, motion that never janks at 60fps on a Mali GPU, and a signup that works with one thumb.

## 1. Type system — the schoolbook editorial

- Display + body serif: **Newsreader Variable** (same as portfolio — fleet coherence), weights 340/400/500 + italic. Devanagari: **Tiro Devanagari Hindi** (matches Newsreader's editorial serif tone — NOT a geometric sans; a Hindi schoolbook feels serif).
- UI labels/mono numbers: Space Grotesk Variable for Latin labels, system-ui for numerals in prices.
- Scale (exactly these, nothing else): 13px caps labels · 16px body-small · 18px body · 22px lead · clamp(40px,7vw,72px) hero display · clamp(56px,9vw,96px) the ONE oversized element per section max.
- Hero headline stays verbatim: `You teach.` line 1 roman, `Chalk does the` line 2, `paperwork.` line 3 italic — the italic lands on the word that is the enemy. Color: ink `#161616` on `#fbfbfd`; only `paperwork.` in the product red `#c2423f` (AA 4.8:1 — the measured-safe darkening of chalk-red).

## 2. Color — chalk dust and slate

- Paper `#fbfbfd`, tile warm `#f2efe6` (fleet two-paper system, same as portfolio — the fleet must feel like one designer's hand).
- Product accent: chalk-red `#c2423f` for exactly these roles: the word "paperwork.", the price number, the beta CTA background, nothing else.
- Secondary: slate blue-grey `#3e4c59` for the "how it works" step numerals.
- NO gradients anywhere. Flat paper + flat ink + one red. Gradients are how startups look like templates.

## 3. Hero composition

- Left-aligned at 6vw, max-width 640px, vertical center at 42vh (slightly high — the signup card peeks below).
- The headline as described, then ONE subline in 18px/1.5 `#3e4c59` max-width 46ch: keep existing copy if it says what it does in one breath; it must name teacher + paperwork eliminated + price-visible-later. No adjectives like "revolutionary", "AI-powered" as the lead noun — the mechanism is the magic.
- The CTA is NOT in the hero text column. The hero's job is the sentence. The CTA lives in the sticky bottom bar (mobile) / right column (desktop) — see §5.

## 4. The one-minute loop demo — the proof object

The existing "the whole page, end to end, in one minute" is the strongest asset. Make it the centerpiece:
- A device-framed (flat 2px ink border, radius 18px, NO floating shadows stacked — one warm shadow `0 12px 22px -14px #3c2d1457`) looping muted autoplay video OR an image-sequence scrubbed on scroll.
- If video: encode AV1+H.264 fallback, ≤ 4MB, 720p, 60s loop, poster frame preloaded. If scroll-scrub: 24 frames AVIF ≤ 1.2MB total.
- Caption beneath in mono 12px: `one line of homework → marked tests, attendance, parent updates — 60 seconds, unedited` — the word UNEDITED is the trust hook, keep it lowercase.
- The demo tilts `-0.8deg` persistent; the section header stays straight. One tilted object per viewport maximum (fleet motion law).

## 5. Signup — one thumb, zero friction

- Mobile: sticky bottom bar appears after 25% scroll — 56px height, paper-blur background `rgba(251,251,253,0.88)` backdrop-filter blur 12px, single input + single button. Input: email OR 10-digit mobile (already built — keep). Button: chalk-red bg, white 15px Space Grotesk 500 `+0.04em` label `join the beta` lowercase.
- Desktop: same elements as a right-rail card at hero height, `#f2efe6` tile, padding 28px, radius 2px (sharp editorial, not rounded-consumer).
- Input focus: border `#161616` 1.5px, NO blue glow, NO ring. Error state: mono 12px `#c2423f` text below, no shake animation — shaking is hostile.
- Success state: replace input with `you're on the list — we'll write soon` in Newsreader italic 19px. No confetti. Confetti is for children; this is for teachers.
- The existing rate-limit/closed-list error strings are honest and good — keep verbatim.

## 6. Pricing — radical plainness

- `₹299` in Newsreader italic 300 clamp(56px,9vw,96px) — the price IS the headline of its section, bigger than the section title.
- `a month per teacher` mono 13px below.
- Underneath, one line 16px: `less than one notebook per student. cancel anytime.` — if that claim is true; if the notebook math isn't verified use `cancel anytime` only. Never invent comparisons.
- Hindi toggle: the price section must fully exist in हिंदी — `₹299 महीना, एक शिक्षक के लिए` — numerals stay Latin (Indian convention), Tiro Devanagari for the words.

## 7. Parents section — the emotional peak

- `Parents install nothing.` already perfect — set it as a section-level display line: Newsreader italic clamp(32px,4.5vw,52px), centered-left at 6vw, ink.
- The explanation in 18px/1.55 max-width 52ch below. One device mock showing the parent view (WhatsApp-style thread or web view — whatever is TRUE; never mock up a UI that doesn't exist).
- This section gets the ONLY warm-tint background variation: `#f2efe6` full-bleed band, because it's the human section. Everything else stays on `#fbfbfd`.

## 8. Motion law for chalk (stricter than portfolio — buyers on weak phones)

- Entrance: elements fade+rise `translateY(10px)→0` 480ms `cubic-bezier(0.22,1,0.36,1)` on IntersectionObserver 0.2 threshold. NO continuous-motion elements except the demo loop itself.
- No parallax. No scroll-jacking. No horizontal scroll sections. Total JS for motion: one 2KB observer script.
- `prefers-reduced-motion`: everything instant, demo shows poster frame with a play button.
- 60fps budget: no box-shadow transitions on mobile (shadow repaints are the jank source) — hover lifts are desktop-only (`pointer:fine`).

## 9. Performance budget — the hard floor

- LCP on Moto G4-class throttle (Lighthouse mobile): **≤ 2.2s**. This is non-negotiable — the buyer IS that device.
- Total first-load weight ≤ 650KB INCLUDING the demo poster (video lazy-loads after interaction or after idle).
- Fonts: Newsreader latin subset + Tiro Devanagari subset (only the glyphs used — pyftsubset against the actual Hindi strings) ≤ 130KB total.
- Hindi/Latin switch must not reflow the page — measure line-heights so both scripts share the same 1.5 rhythm (Tiro needs 1.55 — compensate in its line-box only).

## 10. The footer — proof of seriousness

- Mono 12px line: `© 2026 chalk — built in delhi` + links `privacy · terms · write to us` — if privacy/terms don't exist yet, DON'T link them; link only what exists. Fake legal links destroy teacher-trust faster than missing ones.
- The Sentry→PR streaming badge already on the page ("every live bug goes from Sentry to a tested GitHub PR") is a genuinely differentiated trust signal — keep it, but demote to mono 12px footer-adjacent strip, not hero-adjacent. Buyers don't care how you fix bugs until they trust you; builders do, and they read footers.

## Definition of done
1. Lighthouse mobile: perf ≥ 95, a11y 100 on Moto G4 throttle.
2. Full signup completable one-thumb blindfolded-test: input → join → success, ≤ 15 seconds on 3G.
3. Hindi toggle: zero layout shift, zero Latin fallback in any Hindi string.
4. A teacher shown the page for 10 seconds can answer: what does it do, what does it cost, how do I try it.
5. Every device mock shows real UI; any element that can't be real yet is absent rather than faked.
