# v6 world integration: walk-through interiors

This note is the mount contract for integrating the v6 art rooms into the continuous first-person journey. It is art-side metadata only; the parent engine owns movement, narrative, zone composition and final scale choices.

## Scene props

`ChapterEnvironment` and every interior scene now accept:

```tsx
includeCharacters?: boolean // default true
includeLights?: boolean     // default true
```

For continuous-world mounting, use:

```tsx
<ChapterEnvironment
  chapter="weekend-builder-desk"
  quality="high"
  includeCharacters={false}
  includeLights={false}
/>
```

This prevents duplicate archetype figures and duplicate local light rigs when the parent already supplies the player/NPCs and continuous lighting. Direct scene imports accept the same props through `EnvironmentSceneProps`.

## Rear doorway shape

The five interior rooms use the shared `RearDoorwayWall` primitive:

- local doorway width: **1.75 units**
- local doorway height: **1.65 units**
- centered at local `x = 0`
- rear wall remains split into left segment, right segment and upper lintel
- doorway volume is represented in collision metadata as `rear-doorway-open` with `blocksMovement: false` and `walkable: true`

The doorway is intentionally rectangular and clay-framed rather than a black/cyber portal. The visual opening is the empty center itself; the parent bridge/path should be visible through it.

## Recommended mount alignment

Use `INTERIOR_MOUNT_ALIGNMENTS` or `interiorMountAlignment(chapter)` from `src/v6/world`.

Formula:

```txt
parentZOffset = targetParentZ - parentScale * referenceLocalZ
```

A uniform parent scale of **0.9** is recommended because it keeps the 1.75-unit local doorway about **1.58 parent units** wide while keeping each room compact. Avoid going below ~0.86 unless the parent controller is narrow, because the effective doorway width drops under ~1.5 parent units.

| chapter | reference local z | target parent z | scale | parent zOffset | reference object |
| --- | ---: | ---: | ---: | ---: | --- |
| `weekend-builder-desk` | -0.72 | -3.8 | 0.9 | -3.152 | main builder desk |
| `sign-flow-accessibility-lab` | -0.75 | -3.4 | 0.9 | -2.725 | camera/laptop bench |
| `ent-distributed-compute-room` | -0.55 | -3.5 | 0.9 | -3.005 | shared four-laptop table |
| `coagent-market-news-studio` | -0.55 | -3.6 | 0.9 | -3.105 | producer desk |
| `hackathon-workshop-classroom` | -1.55 | -3.6 | 0.9 | -2.205 | front demo/judge table |

Example weekend calculation:

```txt
targetParentZ      = -3.8
parentScale        = 0.9
referenceLocalZ    = -0.72
parentZOffset      = -3.8 - 0.9 * -0.72
                   = -3.152
```

Example mount shape:

```tsx
const alignment = interiorMountAlignment('weekend-builder-desk')!

<group scale={alignment.parentScale} position={[0, 0, alignment.parentZOffset]}>
  <ChapterEnvironment
    chapter={alignment.chapter}
    quality="high"
    includeCharacters={false}
    includeLights={false}
  />
</group>
```

The parent may add x/y translation outside this contract. These values align only the z-axis interaction reference.

## Collision contract

Each interior now has:

- `back-wall-west` — blocking left rear segment
- `back-wall-east` — blocking right rear segment
- `back-wall-lintel` — blocking upper rear segment
- `rear-doorway-open` — non-blocking/open centered doorway volume
- existing side wall, floor and desk/table blockers

Use the metadata rather than visual meshes. The central desks/tables remain intentional blockers/interaction objects; the continuous path should either route around them or treat them as interaction pauses before the rear exit. Exit anchors named `rear-doorway` are present in all five interior chapters.

## Visual caveats

- Weekend product cards are raised into the rear lintel/transom zone so they do not block the doorway.
- Hackathon's teaching board is compressed above the doorway; long board content should remain parent UI rather than texture copy.
- Co-Agent source cards are split into left/right banks around the opening.
- The rooms are still open toward the original camera/spawn side. They are walk-through rear exits, not fully enclosed front/back tunnel shells.
- In standalone art harnesses the opening shows the empty cream background, so it can read as a bright panel despite the dark wood frame and floor runner. In the continuous parent world, the bridge/path visible beyond the opening should make the portal read correctly.
