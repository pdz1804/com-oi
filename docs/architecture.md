# Architecture

Cơm Ơi! is a static single-page app: TypeScript, three.js and plain DOM. There is no server. The player-facing rules are
in [game-design.md](game-design.md), and how the food is made is in [art.md](art.md).

## Modules

```mermaid
flowchart LR
  subgraph ui ["ui/ · DOM"]
    menu["menu, progress"] --> cook["cook, actions/"] --> result["result"]
  end
  subgraph engine ["engine/ · pure"]
    session["session<br/>steps, order"] --> scoring["scoring<br/>points, hazards"]
    store["store<br/>saved progress"] --> scoring
  end
  subgraph scene ["scene/ · three.js"]
    stage["stage"] --> models["props, dishes,<br/>vessels, kitchen"] --> kit["sculpt, surface,<br/>kit, light-rig"]
  end
  ui -->|"play, save"| engine
  ui -->|"commands"| scene
  engine --> data["data/<br/>recipes"]
  scene --> data
```

| Rule                                                      | Why                                                                  |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| `engine/` imports only `data/`: no DOM, no three.js       | Every rule can be tested without a browser                           |
| `scene/` never learns about points, modes or progress     | The picture cannot change the score, and the game runs without WebGL |
| The DOM holds the state of the screen, `Session` the game | The stage can be rebuilt at any step from the step's `fx` alone      |
| One direction: `ui → engine → data`, `ui → scene → data`  | No cycles                                                            |

Text on the screen is Vietnamese, and so are ids of dishes, states and modes and the CSS class names (`mon` is a dish,
`bang` the control panel), because they name the same things. Everything else in the code is English.

## One check, from finger to points

```mermaid
sequenceDiagram
  participant P as Player
  participant A as ui/actions
  participant G as engine/session
  P->>A: holds "pour"
  Note over A: stage.measure()<br/>the liquid rises
  P->>A: "done" at 110 ml
  A->>G: finishStep(step, [110])
  Note over G: lossOf(check, 110)
  G-->>A: points left
  A-->>P: what you did, what is right, why
```

A step holds one or more **checks**. There are five kinds, and each has one function in `ui/actions/`:

| Kind   | The player                                | Result stored                 |
| ------ | ----------------------------------------- | ----------------------------- |
| `pick` | takes ingredients from a tray with decoys | names missing and names extra |
| `num`  | measures an amount, or sets a time        | the number                    |
| `heat` | chooses one of five heat levels           | the level                     |
| `cue`  | watches the food and stops                | 0 to 100, around 50 is right  |
| `act`  | chooses the method, then does it          | right or not                  |

A missing or broken result always counts as "not done". It never becomes a good score and never hides a safety failure.

## Adding a dish

1. Add one record to `src/data/recipes.ts`, with the cook and the page you opened as `source`. Follow one recipe, do not
   blend two. Write the texts in your own words.
2. Give the checks points that add up to exactly 100, mark one check as `core`, and list the `hazards` if the food can be
   unsafe. `pnpm test` fails with a clear message if any of this is wrong.
3. Describe each step's scene in `fx`: the vessel, what is in it, what is added. Reuse the ingredients in
   `src/scene/props.ts`, or sculpt new ones ([art.md](art.md)).
4. Build the finished dish in `src/scene/dishes.ts`.
5. Run `pnpm thumbnails`, then look at every step: `node scripts/contact-sheet.mjs steps out.png 1280 800 <id>`.

When a recipe changes later, raise its `v`. Records stay, unfinished games of the old version are dropped.

## Saved progress

Progress is one JSON file in `localStorage` under `com-oi:v1`. It is read again before every write, so two open tabs do
not overwrite each other. A broken file is moved to another key, never deleted.

When the same build runs as a page inside claude.ai, `Store.connect` also keeps a copy in the viewer's private store.
Copies from two devices are merged so that the better result always wins. On any other host `window.claude` does not
exist, and that code ends at its first line.

## Staying smooth

The target is 60 frames per second on an integrated graphics chip.

- One lit material class, and a fixed number of lights, so the graphics card compiles few programs.
- The first dish is compiled before the curtain opens, the kitchen and the other dishes in the background.
- A slow device gets a lower resolution, not a slower game.

`node scripts/performance.mjs` prints frame rates, draw calls, triangles and the longest frozen frame at every change of
screen.

## Tests

| Layer      | What                                                                                                  | Command                     |
| ---------- | ----------------------------------------------------------------------------------------------------- | --------------------------- |
| Unit       | Every recipe's data, every scoring rule, saved progress, the texts of the score sheet                 | `pnpm test`                 |
| End-to-end | A robot plays through the real interface: all dishes, every hazard, every penalty, seven screen sizes | `pnpm test:e2e`             |
| All modes  | The same with Practice and Learn for every dish                                                       | `ALL_MODES=1 pnpm test:e2e` |

On your computer Playwright uses your Chrome and your graphics card. The CI machines have none, so there the game is
played in its no-WebGL mode, and one test tagged `@3d` runs on software rendering.

## Delivery

```mermaid
flowchart LR
  PR["push or pull request"] --> CI["CI<br/>quality, unit, e2e, build"]
  CI -->|"green on main"| PAGES["GitHub Pages"]
  PAGES --> SMOKE["live files = built files"]
  TAG["tag v*"] --> REL["GitHub release<br/>notes + zip"]
```

CodeQL, gitleaks and dependency review run next to CI. To release, raise `version` in `package.json`, write
`docs/releases/v<version>.md`, merge, wait for a green CI run, then push the tag. The release workflow refuses any
other commit.
