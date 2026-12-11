# Architecture

Cơm Ơi! is a static single-page app: TypeScript, three.js and plain DOM. There is no server. The player-facing rules are
in [game-design.md](game-design.md), and how the food is made is in [art.md](art.md).

## Modules

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/diagrams/modules-dark.svg">
  <img src="media/diagrams/modules.svg" alt="Module map: ui/ (menu, cook, result) calls engine/ to play and save and sends commands to scene/; engine/ (session, store, scoring) and scene/ (stage, models, toolkit) both import data/" width="820">
</picture>

| Rule                                                      | Why                                                                  |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| `engine/` imports only `data/`: no DOM, no three.js       | Every rule can be tested without a browser                           |
| `scene/` never learns about points, modes or progress     | The picture cannot change the score, and the game runs without WebGL |
| The DOM holds the state of the screen, `Session` the game | The stage can be rebuilt at any step from the step's `fx` alone      |
| One direction: `ui → engine → data`, `ui → scene → data`  | No cycles                                                            |

Text on the screen is Vietnamese, and so are ids of dishes, states and modes and the CSS class names (`mon` is a dish,
`bang` the control panel), because they name the same things. Everything else in the code is English.

## One check, from finger to points

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/diagrams/one-check-dark.svg">
  <img src="media/diagrams/one-check.svg" alt="One check: the player holds pour, ui/actions measures the stage, the player stops at 110 ml, ui/actions calls finishStep, engine/session computes lossOf and returns the points left, and the player sees what they did, what is right and why" width="820">
</picture>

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

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/diagrams/delivery-dark.svg">
  <img src="media/diagrams/delivery.svg" alt="Delivery: a push or pull request runs CI; green CI on main deploys GitHub Pages and a smoke test; a v* tag runs release checks that need green CI on main, a matching package.json version and pnpm check, then publishes the GitHub release" width="900">
</picture>

CodeQL, gitleaks and dependency review run next to CI. To release, raise `version` in `package.json`, write
`docs/releases/v<version>.md`, merge, wait for a green CI run, then push the tag. The release workflow refuses any
other commit.
