# aether-physics.vercel.app — polish spec (physics from video, in browser)

Observed live 2026-12-02 during demo recording. Already beautiful: cream ground, giant Fraunces "Physics intelligence from motion.", live double-pendulum painting terracotta trails canvas-wide, experiment chips (chaos/spring/balance/exchange/road/flight). Gaps to jewel:

## P1 — the hero pendulum is small in its own painting
The pendulum occupies roughly the right third; the trails are the magic and they're faint at rest. Executable:
- Trail stroke alpha: raise base opacity from what renders as ~15% to ~35%, and let age fade to 0 over ~6s instead of the current longer persistence (the canvas currently fills with noise over time — the trail should read as a signature, not static).
- Pendulum bobs: add a soft shadow ellipse beneath the pivot point so the mechanism feels planted in space, not floating in cream.

## P2 — the chips row doesn't say what happens on click
"chaos / spring / balance / exchange / road / flight" — the visitor doesn't know these swap the experiment live. Executable:
- On hover of a chip: preview-swap the pendulum canvas for 300ms (crossfade), revert on mouseout; click commits. This makes the chip row a playable instrument.
- Active chip needs a stronger state than the current thin outline: fill terracotta, cream text.

## P3 — "drag · arrow keys nudge" is invisible instruction
The hint is 12px gray under the chips — the single most important fact about the page (it's ALIVE and you can touch it) is the least visible text. Executable:
- Move the affordance onto the canvas itself: first visit, after 1.5s idle, fade in "drag the bob" with a small circular arrow near the lower bob, 60% ink, disappears forever on first interaction.
- Keyboard focus on the canvas should show a focus ring so arrow-key nudging is discoverable by keyboard users (accessibility gap: canvas needs tabindex="0" and an aria-label describing the simulation).

## P4 — extraction section undersells the impossible
The scroll-down section explains physics-from-video but in observed footage the layout is quiet text. The claim is enormous — film anything, get its physics. Executable:
- Add a before/after strip: left, a muted video still of a swinging object; right, the extracted pendulum parameters animating in the same rhythm. Even a single CSS-animated demo loop would carry it.
- The section headline should be as loud as the hero: currently it reads smaller. Set section heads at clamp(40px, 6vw, 72px) Fraunces, same as hero scale minus one notch.

## P5 — motion-reduce respect
A physics site can't freeze its core demo, but prefers-reduced-motion should: slow the pendulum to 25% speed, kill the idle trail accumulation, disable chip hover-swap preview. Verify with a forced reduced-motion emulation pass.

## P6 — footer presence
Observed footage shows the page ends without a strong colophon. The fleet grammar applies: small uppercase micro-type footer — what it is, who made it, where the source lives, one line each, opacity .5.
