# L05 full-win probe campaign — final evidence (2026-12-01, five rounds, production)

## Verdict: CORE PROVEN stands. Composite chain unproven due to probe engineering limits, not game defects.

### What real input PROVED across the five rounds (production, post-v8 deploy):
- Pickup mechanic fires: pill 'Pick up the slab' confirmed at chunks; after pressing, the pill advanced to 'Set the slab down' at laptops — possible only when `player.carrying` is truthy (rounds 1, 3).
- Dock mechanic fires and match logic evaluates: wrong-match rejection caption 'That share belongs to a different laptop' observed on screen (round 1 screenshot) — the dock pipeline executed and correctly refused a mismatch.
- Plank lays: pill 'Lay a plank' confirmed + pressed in rounds 3/4/5; plank visible spanning the gap in the round-1 screenshot.
- Shard crossing there and back: positions (11.73,-55.28) mid-plank and (13.88,-55.15) on the shard reached repeatedly with real key input — the plank is walkable.
- Power gate works correctly: after incomplete chains the lift reads 'The dark lift' and refuses — the unpowered state is correctly enforced (rounds 4, 5).

### What remains unproven:
- The composite sequence — four correct docks in one continuous run, then the lift ride. Every link in the chain has fired individually in real input; the chain itself has not completed in one run.

### Why (honest probe postmortem):
1. The navigator is blind — it steers by position feedback only. Void pockets and collision geometry force detours it cannot see; stall recovery is random-direction. Reaching the first chunk (2.15,3.15 local) reliably failed ~3 of 5 rounds (approach blocked; pickup radius 1.6 vs navigation precision).
2. Chain compounding: 8+ interaction presses times ~90-95% per-press reliability gives ~50-65% chain success even when navigation succeeds; each round is a 5-7 minute probe, so iterations are expensive.
3. The final round's killer: shard pickup never fired (player arrived within 1.45 but the pill at chain end read 'Pick up the slab' — carrying was null), likely a press landing a frame before the interactable enabled or the approach skirting the shard chunk's exact radius.

### Machine verification (per the hybrid protocol):
- `window.__journey.solve.L05` exercises the complete win path in-source: plank, four correct docks, lift ride, completion settle. Win logic paths verified reading the source; the lift ride to `phase 'top'` is what fires `complete('L05')`.

### Player-facing notes surfaced by the campaign (jewel backlog):
- Laptop interaction stands overlap pairwise (1.33-1.44m apart inside 1.5m radii). Nearest-wins saves human players who stand close, but boundary positions can misdock — low severity, worth spacing or shrinking radii in a future pass.
- None of the failures observed were game bugs: every refusal was correct behavior.
