# ORACLE SPEC 004 — Remote (remote-01.vercel.app) — "peak-SOTA orgasmic" for the phone-as-terminal
**Executable verbatim. Current state: strong copy exists ("You type it. Your computer does it." / QR pairing / close-the-lid). The narrative structure is right — install, pair, close lid. This spec sharpens the object feel: the page itself should feel like a terminal session that respects you.**

Product truth: Remote's buyer is a builder — someone who already has a laptop doing agentic work and wants it in their pocket. They will judge the product by its typography and honesty in the first 5 seconds, because a tool that looks sloppy can't be trusted with a shell. Peak-SOTA here = the calm confidence of a well-made CLI rendered as a web page.

## 1. The hero — a terminal that is alive, not a screenshot of one

- Kill any static hero image. The hero IS a live-feeling terminal card: paper `#161616` (inverted — the ONE dark element on the page), radius 6px, mono 13–14px, `#e8e6e0` text.
- Inside: a scripted-but-honest terminal sequence plays once on load, then loops with a 4s pause: a user message typed character-by-character (24ms/char, human jitter ±10ms), then the response streaming in chunks exactly as the real product streams. Mark it with a tiny `recorded on a real laptop` mono 11px caption in `#85827a` — the claim already exists on the page; attach it directly to the terminal so it reads as provenance, not decoration.
- The typed text must be REAL interactions from the product. Three exchanges maximum. One must show a failure-and-recovery — a tool that only demos successes is lying.
- Terminal card tilt: `+0.6deg` persistent. It's the object on the desk.
- Above the terminal, the headline in Newsreader 340 clamp(44px,6.5vw,80px): `code from your phone.` — roman, ink, with `phone` in italic. Nothing more. The terminal is the proof; the headline is the promise.

## 2. Type system

- Newsreader for narrative (fleet coherence), ui-monospace for everything the product touches — prompts, outputs, steps, timings. The ratio on this page inverts the other fleet pages: MORE mono than serif, because the product is textual machinery.
- Scale: 11px mono captions · 13-14px terminal body · 16px narrative body · 19px lead · clamp display sizes. No other sizes.

## 3. The three steps — ritual objects, not feature bullets

Install / Pair / Close-the-lid already exists as structure. Elevate each into a numbered ritual card:
- Numeral `01` in Newsreader italic 300 clamp(48px,6vw,72px) at card top-left, `#85827a` — oversized, quiet.
- Step name in mono uppercase 12px `+0.09em` letterspacing.
- One sentence 16px/1.5, then the actual artifact: for install, the real one-line command in a copyable mono block (click-to-copy with `copied` feedback — no tooltip, just the text swapping for 1.2s). For pair, the QR moment — if a real pairing QR frame can be shown honestly, show it static; never animate a fake scan. For close-the-lid, the single best piece of copy on the whole page — the lid closing IS the magic moment. If current copy doesn't say it: `the laptop keeps working with the lid shut. that's the whole trick, and it takes one command.`
- Cards alternate margins like portfolio tiles (fleet broken-grid law), `#f2efe6` on `#fbfbfd`, radius 2px.

## 4. The interaction detail rows — swipe/quote/long-press

The existing copy mentions real interactions (swipe to quote, long-press to retry/branch). These are the product's craft surface — show them as a horizontal mono spec-sheet, not bullets:
```
swipe → quote a turn      long-press → retry or branch      above the keyboard → model + effort
```
One line per interaction, mono 12px, generous 24px row spacing, arrow exactly as shown. This is the page's "spec sheet moment" — builders read spec sheets.

## 5. Motion law — terminal physics only

- The typing/streaming inside the terminal is the only self-running motion.
- Everything else: fade+rise on scroll (fleet standard `translateY(10px)`, 480ms, `cubic-bezier(0.22,1,0.36,1)`).
- Cursor blink in the terminal: 530ms square-wave, `_` block cursor in ink-inverse — a real cursor rhythm, not a smooth glow pulse.
- `prefers-reduced-motion`: terminal shows its final state statically, no typing.

## 6. Trust strip — what builders actually check

Mono 11px row before the footer, `#85827a`, pipe-separated: `open source · your machine, your keys · no account · the phone never stores code` — but ONLY the items that are TRUE. Strike and rewrite any that aren't. If the transport is encrypted, say `encrypted transport` — specifics or silence.

## 7. Performance

- The terminal "video" is TEXT — zero video cost. Total page ≤ 300KB. LCP ≤ 1.6s on 4G.
- The typing script: vanilla JS ≤ 3KB, no dependencies.

## Definition of done
1. A builder reading the terminal sequence believes it's real — because it is.
2. The install command copies with one tap and the feedback is visible.
3. 5-second test: visitor knows what it does, that it works lid-shut, and how pairing happens.
4. Zero stock photography, zero phone-in-hand mockups with fake screens — the only screen shown is the real product's.
