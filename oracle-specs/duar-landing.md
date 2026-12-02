# duar-01.vercel.app — polish spec (house of doors capstone)

Observed live 2026-12-02 during demo recording. Already strong: Fraunces display serif, warm cream ground, wooden door cards, quiet uppercase micro-labels, left-edge vertical progress rail. These are the executable gaps between current and jewel.

## P1 — the doors never literally open
The entire concept is doors, yet clicking a door scrolls/navigates without a hinge moment. Executable:
- On door-card click, before navigation: scale the door's inner panel with `transform-origin: left center` (hinge on the knob-opposite side), rotateY(-70deg) over 700ms cubic-bezier(.7,0,.3,1), revealing a warm-lit interior glow (radial-gradient rgba(255,214,150,.9) → transparent) where the door face was.
- Simultaneously fade+rise the room title 200ms behind the swing.
- Respect prefers-reduced-motion: instant crossfade instead.
- Implementation note: each door is already a bordered card; the panel needs `transform-style: preserve-3d` on the frame and `perspective: 900px` on the grid item.

## P2 — the door descriptions deserve the serif
Door cards currently carry project one-liners in the sans at small size (visible under doors at the bottom row). The house is editorial — the one-liners are the pitch. Executable:
- Set door one-liners in Fraunces italic, 17px/1.45, ink at 80% opacity.
- Keep the door NAME italic serif as-is; the hierarchy (name serif-large, line serif-small) should read like a book plate, not UI chrome.

## P3 — scroll progress rail is silent about where you are
The left edge has a thin vertical rail but no room labels. Executable:
- At each section boundary, render the current room's number vertically in the rail gutter: `writing-mode: vertical-rl`, 10px uppercase tracking .2em, opacity .45, crossfade on section change.
- Sections already have ids; an IntersectionObserver at 50% threshold drives it.

## P4 — hero door press affordance
The hero door illustration invites a press but gives no hover state. Executable:
- On hover of the hero door: door knob brightens (the existing brass dot → glow shadow 0 0 12px rgba(200,150,60,.6)), door shifts 2px as if pressed against its frame, cursor: pointer.
- On click it should perform the P1 hinge into the first room — the hero door IS door zero.

## P5 — micro-copy rhythm
"Six doors. Four questions behind each one." is the best line on the page and it wraps to three lines mid-phrase at 1440px. Executable:
- Set the headline max-width so the break lands after "doors." — `max-width: 9ch` on the first clause or insert a hard break: "Six doors." / "Four questions behind each one."
- Never break inside "Four questions" — it is the hook.

## P6 — footer/more-rooms dead zone
Nav has "More rooms" — if it anchors to an empty or thin section, either fill it or cut it. Every nav item must land somewhere that feels intentional.
