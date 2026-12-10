# Final visual regression addendum — `cf69c8b`

Visual baseline: `origin/v6-life-game@cf69c8b`, which integrates the prior lane Ent plaque fix, future-sign fix, evidence docs, and cold-start asset waterfall improvement. Parent QA/social-sharing follow-ups through `a484cbd` were merged before final push and do not change the audited scene composition.

## Lane-owned P3 resolution

The narrow mobile finale composition is solved art-only in `src/v6/art/environments/FutureHorizon.tsx` by moving the plaque uniformly to `[-0.75, 0.9, -1.8]`:

- mobile now shows the full plaque inside the 390px viewport with readable text;
- desktop keeps it as a smaller signpost near the left gate rather than a central obstacle;
- the plaque is decorative and non-colliding, so movement/collision are unchanged; visually it does not cover the center path or gate opening.

Authoritative exact-position evidence is in `docs/v6/ux-sweep-cf69-final/`:

- `screenshots/lane-final-uniform-z18-desktop.png`
- `screenshots/lane-final-uniform-z18-mobile.png`
- `screenshots/verify-ent-integrated-desktop.png`
- `screenshots/verify-ent-integrated-mobile.png`

## Placement comparison

The intermediate compact-only placement `[-0.72,0.9,-0.65]` made the text readable but still cropped the plaque edge and felt foreground-large. The uniform `[-0.75,0.9,-1.8]` placement is better: perspective makes the plaque smaller, the full card fits the 390px frame, and desktop preserves a side-signpost reading without responsive branching.

## Validation

- TypeScript: PASS (`corepack pnpm exec tsc -p . --noEmit`).
- Manual teleport verification: finale `(0,-316.15,yaw 0)` exact on desktop/mobile; Ent `(0,-219.55,yaw 0)` exact on desktop/mobile.
- Build: PASS in 13.45s after merging parent `a484cbd`.

## Remaining defects

None observed in the authoritative final evidence. The generated focused sweep is not treated as authoritative for several desktop shots because long teleports did not consistently settle before capture; the manual exact-position screenshots above supersede those samples.
