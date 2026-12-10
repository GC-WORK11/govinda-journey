# Production visual cross-check — `e5e1a0d`

Deployment: <https://govinda-journey-3raie17vz-govindasince2004-6895s-projects.vercel.app/> (`dpl_3QAK8cSYJG4BEoMk5upNujM7Kbg1`), confirmed serving `assets/index-BEtUsGK9.js`.

## HTML/social preview checks

- `/`: HTTP 200, `text/html; charset=utf-8`.
- `/og.jpg`: HTTP 200, `image/jpeg`, 52,366 bytes.
- Open Graph tags present for type/title/description/url/image and 1200×630 dimensions.
- Start-menu visual layout unchanged on desktop/mobile; no clipping, overlap, or unexpected chrome. Mobile evidence is the more constrained returning-save layout with both `Continue the journey` and `Start over` visible.

## Exact-position production evidence

All positions matched exactly after teleport:

- Ent desktop/mobile: `(0,1.62,-219.55,yaw 0)`.
- Finale desktop/mobile: `(0,1.62,-316.15,yaw 0)`.

Screenshots:

- `desktop-start-menu.png`
- `mobile-start-menu.png`
- `desktop-ent.png`
- `mobile-ent.png`
- `desktop-finale.png`
- `mobile-finale.png`
- measurements: `metadata.json`

## Verdicts

- Mobile finale plaque: PASS. The full `what next?` plaque is inside the 390px viewport and readable in `mobile-finale.png`.
- Desktop finale composition: PASS. The plaque reads as a smaller left-side signpost and does not cover the gate opening or center path in `desktop-finale.png`.
- Ent plaque/label separation: PASS. Desktop and mobile both preserve clear separation from the floating interaction label/gold sphere in `desktop-ent.png` and `mobile-ent.png`.
- Start menu/social-preview HTML: PASS. Meta/HTML additions did not alter visual layout in `desktop-start-menu.png` or `mobile-start-menu.png`.
- Runtime errors: 0.

## Production renderer measurements

Software-rasterized local browser FPS is not a GPU target measurement. Useful workload samples:

- desktop Ent: 124 draw calls / 96,232 triangles;
- desktop finale: 44 / 71,974;
- mobile Ent: 110 / 88,518;
- mobile finale: 34 / 70,574.

## Remaining defects

None observed in this production cross-check.
