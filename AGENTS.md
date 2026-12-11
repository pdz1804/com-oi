# Working on Cơm Ơi!

The contract for everyone who changes this repository, people and coding agents alike. Setup and scripts are in
[CONTRIBUTING.md](CONTRIBUTING.md).

## What this is

A 3D game in Vietnamese that teaches real recipes. A wrong number in a recipe is a worse bug than a crash, because
somebody will cook it.

## Read before you change

| Area                    | Read                                                                 |
| ----------------------- | -------------------------------------------------------------------- |
| Modules, data, delivery | [docs/architecture.md](docs/architecture.md)                         |
| Points, modes, progress | [docs/game-design.md](docs/game-design.md)                           |
| Models, light, shaders  | [docs/art.md](docs/art.md)                                           |
| Recipes                 | [docs/recipes.md](docs/recipes.md), then open the source page itself |

## Rules

**Recipes**

1. Every amount, time and heat comes from the dish's `source`. What the game adds is listed in `docs/recipes.md`.
2. Never loosen a hazard to make a test or a dish pass.
3. A step never shows the answer before the player decides, and never shows raw food that an earlier step has cooked.
4. When a recipe changes, raise its `v`.

**Code**

5. `src/engine` and `src/data` stay free of DOM and three.js. `src/scene` knows nothing about points.
6. Text on the screen is Vietnamese. Ids and CSS class names are Vietnamese words without accents. All other names,
   comments, tests, commits and docs are English.
7. The game must stay playable without WebGL, with the keyboard alone and at 390 px width.
8. No model files, no textures, no requests to other sites. No new light or material class.
9. `noUncheckedIndexedAccess` is on. Write `!` only where the index is certain.

**Delivery**

10. `pnpm check` is green before every push, `pnpm test:e2e` too when gameplay, the scene or the interface changed. Never
    use `--no-verify` and never lower a threshold to get through.
11. Look at what you drew: run `node scripts/gallery.mjs` or `node scripts/contact-sheet.mjs` and open the picture.
12. Conventional Commits. Every release has player-facing notes in `docs/releases/`.
13. Never commit secrets, personal data or paths from your machine.

## Traps

- Test titles with `@3d` need WebGL, and `@flat` forces it off. On CI everything else runs without WebGL.
- Every step draws its scene from its own `fx` alone. What an earlier step put in the pot is gone unless `fx.has` of the
  next step lists it, in its cooked form.
- The build uses fixed file names (`assets/com-oi.js`), because the game is also published as a claude.ai page. After a
  deploy a browser may keep the old file for a few minutes.
- Dish ids are keys of saved progress. Never rename one.
