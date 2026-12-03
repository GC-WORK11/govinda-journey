# arzi — oracle polish spec

Surface: https://arzi-01.vercel.app · source: github.com/GC-WORK11/arzi (single `index.html`, 363 lines)
Audited: 2026-12-03 against live production (mirror verified current).

## Verdict

The bones are already fleet-grade: warm paper, Fraunces, honest plain copy, the
"concept — not built" confession, and the animated three-cursor form sketch.
What separates it from peak-SOTA-orgasmic is that the animation shows *typing*
but not the **concept itself**. The spine of arzi is: *nothing is ever filed
without you pressing yes.* The sketch never shows that beat. Right now it is a
typewriter loop; it should be a tiny story with a beginning (agents arrive),
a middle (the work), and the ending that IS the product (the pause for your yes).

## P1 — The approval beat (highest value, the concept made visible)

After the fourth field finishes, the loop currently resets silently. Instead:

1. Add a fifth row to the sketch form: a submit-line, not a field —
   `<div class="fsubmit" id="fsubmit">` styled as a dashed-border row
   (`border: 1px dashed rgba(26,23,18,.28); border-radius: 7px; height: 36px;
   display:flex; align-items:center; padding: 0 12px;`) containing mono text
   `SUBMIT — awaiting your yes` in `--ink-faint`.
2. After the last field completes, all three cursors glide to the submit row
   and STOP. The submit row border pulses gently:
   `@keyframes await-yes { 0%,100% { border-color: rgba(196,92,26,.25) } 50% { border-color: rgba(196,92,26,.7) } }`
   1.6s ease-in-out infinite — saffron, not ink: the pulse is the question.
3. The `.formnote` line swaps text at this moment (crossfade, 300ms) from the
   sketch caption to: *"and here the loop halts — in the real thing, nothing
   moves until you press yes."* Italic, same size.
4. Hold the pause for a full 4.5 seconds — long enough to feel the weight —
   then fields wipe blank in reverse order (400ms apart, fast fade) and the
   loop restarts.

Implementation note: the existing `typeField` recursion gains a final stage
instead of looping at `fi % fields.length` wrap. All timing constants named at
the top of the script (`AWAIT_YES_HOLD = 4500`).

## P2 — Cursor arrival feedback

When a cursor reaches its field, the field should acknowledge:

- `.ffield.active .box { border-color: rgba(196,92,26,.55); box-shadow: 0 0 0 3px rgba(196,92,26,.08); }`
  with `transition: border-color .3s, box-shadow .3s` on `.box`.
- The active cursor's tag brightens (opacity 1) while idle cursors' tags dim
  to `opacity: .45` — attention follows the worker. Transition opacity .4s.

## P3 — Idle cursors breathe

Idle cursors currently freeze at their waiting spot. Real presence never
perfectly stills: add a tiny drift — `translate` offsets of ±3px on a 2.8s
sinusoidal cycle, desynchronized per cursor (phase offsets 0s/0.9s/1.7s).
Implementation: a CSS keyframe `idle-drift` applied to a wrapper class only
while idle (JS toggles `.idle` when a cursor is not the active worker). The
glide transition stays on the base class; the drift is additive via a nested
inner span for the arrowhead if transform conflicts — simplest correct path:
nest the arrowhead in an inner div that carries the drift keyframes, outer
div carries the glide transform.

## P4 — Devanagari soul

The name अर्ज़ी appears only in the favicon and the footer definition. Peak:
the wordmark itself becomes bilingual — `arzi<span>.</span>` gains a
companion: `<span class="devnagari">अर्ज़ी</span>` rendered in Fraunces
fallback (system Devanagari font), 15px, `--ink-faint`, margin-left 8px,
baseline-aligned. Quiet, not loud — a transliteration whisper, not a second logo.

## P5 — Status dot breathes

The `.dot` in the status pill is static. A concept stage pulse:
`@keyframes dot-breathe { 0%,100% { opacity: 1; transform: scale(1) } 50% { opacity: .55; transform: scale(.82) } }`
2.4s ease-in-out infinite. It reads as *this is alive but still forming* —
the honest status made kinetic. Disabled under prefers-reduced-motion.

## P6 — Footer source link (owner standing order: every link attached to its git source)

Add to footer after `.f-note`:
`<a href="https://github.com/GC-WORK11/arzi" target="_blank" rel="noopener noreferrer">the source of this page · github</a>`
styled 12px mono, `--ink-faint`, underline on hover only. Same pattern as duar's footer.

## Explicitly NOT to do

- No sound, no paper texture, no stamp/seal skeuomorphism — the fleet grammar
  is warm restraint; the form sketch's cleanliness is correct.
- Do not widen beyond 720px; the page is a letter, not a dashboard.
- Do not add a waitlist/signup — the honest-status section forbids it.

## Acceptance

- Loop shows: type fields 1–4 → cursors converge on submit row → saffron
  pulse 4.5s with the "nothing moves until you press yes" caption → wipe → repeat.
- prefers-reduced-motion: static filled form, no pulse, caption shows the
  approval sentence permanently.
- Mobile 390px: cursor tags don't overlap the active field box (verify with
  playwright probe at 390×844).
- Footer contains the github source link, byte-verified in production after deploy.
