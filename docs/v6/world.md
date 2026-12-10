# v6 world environments and procedural art

This lane is self-contained under `src/v6/world/**`, `src/v6/art/**`, `public/v6-assets/**` and `scripts/v6/art/**`. It provides nine data-driven React Three Fiber chapter environments for the deeper first-person life-story game, while keeping the existing warm hand-crafted clay/diorama identity.

It intentionally does **not** implement the core first-person engine, story UI, routing, progression, or narrative logic. Those systems consume the metadata exported here.

## Integration API

```tsx
import {
  CHAPTERS,
  CHAPTER_ORDER,
  ChapterEnvironment,
  RenderStatsProbe,
  chapterAnchors,
  chapterCollisionProxies,
  chapterSpawn,
  interiorMountAlignment,
  INTERIOR_MOUNT_ALIGNMENTS,
  type ChapterId,
} from '../v6/world' // adjust the relative depth to the importing src module
```

Basic mount:

```tsx
const chapter: ChapterId = 'home-origin'
const definition = CHAPTERS[chapter]

<Canvas shadows camera={{ position: chapterSpawn(chapter), fov: 55 }}>
  <ChapterEnvironment
    chapter={chapter}
    quality="high"
    densityScale={1}
    reducedMotion={false}
    onReady={(definition) => {
      // register spawn, bounds, collision proxies, anchors, ambient and budget metadata
    }}
  />
  <RenderStatsProbe interval={0.5} onStats={(stats) => console.debug(stats)} />
</Canvas>
```

### `ChapterEnvironment` props

| prop | type | purpose |
| --- | --- | --- |
| `chapter` | `ChapterId` | Selects one registered environment from `CHAPTERS`. |
| `quality` | `'low' \| 'medium' \| 'high'` | Selects scatter density, character detail and shadow policy. Default `high`. |
| `densityScale` | `number` | Multiplies non-essential scatter density without changing landmarks or collision. |
| `reducedMotion` | `boolean` | Freezes ambient motion hooks and character idle/walking animation. |
| `includeCharacters` | `boolean` | Scenes render local archetype figures when true. Default `true`; set false when parent NPC/player systems own characters. |
| `includeLights` | `boolean` | Scenes render local clay light rigs when true. Default `true`; set false when parent continuous lighting exists. |
| `debug` | `boolean` | Renders collision proxies and anchor rings for engine integration. Do not ship enabled. |
| `onReady` | `(definition) => void` | Gives the engine immutable chapter metadata when the scene mounts. |

### Data exposed per chapter

Each `EnvironmentDefinition` contains:

- `spawn`: first-person spawn point in world units.
- `bounds`: playable radius and ceiling hint.
- `palette`: chapter-specific ground/primary/secondary/accent colors.
- `collisionProxies`: simple box/cylinder blocking metadata plus walkable floor volumes.
- `anchors`: interaction and landmark anchors with ids, semantic kind, radius, `factKey`, prompt and camera hint.
- `ambient`: declarative ambient animation hooks matching systems already present in each scene.
- `lods`: low/medium/high LOD policy.
- `assets`: tiny generated asset references; no external models.
- `budgets`: estimated draw-call/triangle budgets by quality tier.

Helper accessors:

```ts
chapterSpawn(chapter)
chapterCollisionProxies(chapter)
chapterAnchors(chapter)
interiorMountAlignment(chapter)
```

Walk-through interior mounting, rear-doorway collision shape and z-alignment math are documented in `docs/v6/world-integration.md`.

### Runtime measurement

`RenderStatsProbe` reads the active renderer and reports real Three.js stats:

```ts
interface RenderStats {
  calls: number
  triangles: number
  points: number
  lines: number
  frame: number
}
```

The static audit in `scripts/v6/art/measure-art.mjs` verifies the authored budgets and generated assets. Runtime numbers may be lower because frustum culling and shadow settings depend on the engine camera.

## Chapters

| chapter | scene | playable radius | high draw budget | medium | low | high triangle budget |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `home-origin` | warm threshold, study corner, road outward | 5.0 | 74 | 61 | 46 | 48,000 |
| `iit-patna-campus` | brick academic edge, tree walk, campus plaza | 6.4 | 82 | 66 | 50 | 38,000 |
| `weekend-builder-desk` | compact builder interior and project cards | 5.3 | 91 | 73 | 55 | 43,000 |
| `delhi-alive-streets` | sensor-lined street, haze layers, route ribbon | 6.0 | 86 | 68 | 51 | 63,000 |
| `hackathon-workshop-classroom` | classroom rows, demo table, board, workshop wall | 6.2 | 112 | 88 | 64 | 46,000 |
| `sign-flow-accessibility-lab` | camera rig, 21-point hand model, gesture cards | 5.6 | 94 | 74 | 56 | 39,000 |
| `ent-distributed-compute-room` | four laptops, shard blocks, memory/routing wall | 5.8 | 101 | 78 | 58 | 54,000 |
| `coagent-market-news-studio` | source wall, drafting desk, automation monitor | 5.8 | 96 | 76 | 57 | 34,000 |
| `future-horizon` | open path, unfinished stones, sunrise field | 5.7 | 78 | 62 | 45 | 65,000 |

The maximum authored high-quality estimate is **112 draw calls** in the densest classroom chapter. Every chapter remains below the 120-call target before engine/player/UI overhead.

A runtime smoke measurement was also taken in the local Vite dev server with `quality="high"`, `reducedMotion=true`, shadows enabled and DPR up to 1.5. The renderer numbers include shadow-pass geometry and are therefore conservative:

| chapter | measured draw calls | measured triangles |
| --- | ---: | ---: |
| `home-origin` | 55 | 38,606 |
| `iit-patna-campus` | 60 | 34,950 |
| `weekend-builder-desk` | 72 | 46,728 |
| `delhi-alive-streets` | 51 | 50,246 |
| `hackathon-workshop-classroom` | 94 | 43,690 |
| `sign-flow-accessibility-lab` | 53 | 37,642 |
| `ent-distributed-compute-room` | 68 | 49,490 |
| `coagent-market-news-studio` | 54 | 33,860 |
| `future-horizon` | 43 | 54,994 |

The raw capture is committed as `scripts/v6/art/runtime-measurement.json` so generated measurement output stays inside this lane's ownership boundary. The densest measured environment is **94 draw calls**, leaving roughly 26 calls of headroom before the 120-call environment budget. Triangle counts remain small for a modern desktop GPU; the 120fps risk is much more likely to come from engine postprocessing or simultaneous chapter mounting than from these scenes.

## Fact-safe interaction anchors

Anchors use stable `factKey` values so the story engine can bind truthful copy from its own fact registry. This lane does not write narrative claims into the scenes beyond restrained physical plaques.

Important keys:

- `origin.threshold`, `origin.study`, `origin.path`
- `education.iit-patna`, `campus.walk`, `campus.buildings`
- `projects.weekend-builds`, `projects.ceo-hunt`, `projects.flow-pitch`, `projects.delegators-workbench`, `projects.doorway-ide`
- `projects.alive`, `alive.sensors`, `alive.street-haze`, `alive.routing`
- `hackathon.demo`, `hackathon.teams`, `workshop.teaching`
- `signflow.camera`, `signflow.twenty-one-points`, `signflow.custom-signs`
- `ent.four-laptops`, `ent.shards`, `ent.memory-routing`
- `coagent.sources`, `coagent.drafting`, `coagent.automation`
- `future.open-path`, `future.horizon`

`future.open-path` is intentionally unresolved. It must not be used to claim outcomes that have not happened.

## Collision proxy schema

```ts
interface CollisionProxy {
  id: string
  shape:
    | { type: 'box'; size: Vec3 }
    | { type: 'cylinder'; radius: number; height: number }
  position: Vec3
  rotationY?: number
  blocksMovement: boolean
  walkable?: boolean
  note?: string
}
```

The first-person controller should use these proxies rather than visual meshes:

1. Treat `walkable` proxies as floor support volumes.
2. Treat `blocksMovement` proxies as simple swept-AABB/cylinder blockers.
3. Use `rotationY` for rectangular buildings/walls.
4. Do not collide with scatter, trees, characters or decorative cables unless an explicit proxy exists.

## LOD and performance policy

Shared LOD profile:

| quality | density | max scatter instances | character detail | shadows |
| --- | ---: | ---: | --- | --- |
| low | 0.45 | 48 | simple | off |
| medium | 0.75 | 96 | standard | key-only |
| high | 1.00 | 160 | full | full |

Performance techniques already used:

- repeated grass/pebbles/windows/keys/notes/shards use `InstancedMesh`
- ground scatter is merged into one vertex-colored static geometry per environment
- unit box/sphere/cylinder/cone geometries are cached and reused
- clay materials are cached by material key and use a tiny deterministic procedural bump grain
- canvas label textures and label materials are cached
- decorative asset count scales through `quality` and `densityScale`
- reduced-motion freezes transform animation while preserving the scene layout
- no GLTF/GLB/FBX/external model downloads are used anywhere in this lane

The engine should additionally:

- mount only the active chapter plus at most one adjacent transition chapter
- use `quality="medium"` when GPU frame time rises above ~8ms
- prefer `densityScale={0.7}` on integrated graphics
- keep postprocessing light: soft bloom is unnecessary for the clay look and should not be required

## Generated assets

Generated by:

```bash
node scripts/v6/art/generate-assets.mjs
```

Outputs:

- `public/v6-assets/textures/paper-grain.svg`
- `public/v6-assets/textures/clay-speckle.svg`
- `public/v6-assets/textures/haze-soft.svg`
- `public/v6-assets/v6-asset-manifest.json`

Total generated texture bytes are about **20.5 KB** across three deterministic SVG textures. There are **zero external models**.

Audit with:

```bash
node scripts/v6/art/measure-art.mjs
```

The audit writes `scripts/v6/art/art-audit.json` and prints the per-chapter budgets.

Runtime renderer stats can be reproduced while `pnpm dev` is running and Chrome exposes a CDP page websocket:

```bash
node scripts/v6/art/runtime-measure.mjs ws://localhost:29229/devtools/page/<target-id>
```

That script mounts each chapter through `ChapterEnvironment`, collects `RenderStatsProbe` output and rewrites `scripts/v6/art/runtime-measurement.json`.

## Art direction rules

- Preserve the warm cream, terracotta, leaf green, wood and paper palette.
- Characters are faceless stylized clay mannequins. They are archetypes, never likenesses or private people.
- Home/origin is spatially symbolic only: threshold, study corner and road outward. It avoids private family facts.
- The IIT Patna chapter may use the verified institution fact, but should not invent campus details beyond generic academic architecture.
- Delhi/ALive uses warm haze and sensor props, not neon pollution warnings.
- Ent uses four laptop silhouettes because that fact is sourced; do not change the count casually.
- Sign-Flow uses 21 landmark beads because that fact is sourced.
- Co-Agent should feel editorial and calm, not like trading-floor cyberpunk.
- Future horizon is open and unresolved; it is not a victory screen.

## Files owned by this lane

- `src/v6/world/types.ts` — contracts, LOD profiles, anchors, collision, budgets
- `src/v6/world/chapters.ts` — nine chapter metadata definitions
- `src/v6/world/Environment.tsx` — mount wrapper, debug overlays and runtime probe
- `src/v6/world/index.ts` — public world exports
- `src/v6/art/**` — procedural clay materials, geometry, instancing, props, characters and scene modules
- `public/v6-assets/**` — tiny generated SVG texture assets and manifest
- `scripts/v6/art/**` — deterministic asset generation and static audit scripts
- `docs/v6/world.md` — this integration guide
