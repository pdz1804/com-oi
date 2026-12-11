# How the food is made

There are no model files and no texture files in this repository. Every ingredient, dish, pot and the kitchen itself is
built by code when the page opens. The only files loaded are two fonts.

![Ingredients of the game, sculpted by code](media/ingredients.jpg)

## Three layers

```mermaid
flowchart LR
  SHAPE["1. Sculpt<br/>push and paint<br/>each vertex"] --> SKIN["2. Surface<br/>grain, relief,<br/>light inside soft things"] --> LIGHT["3. Light<br/>a kitchen to reflect"] --> FOOD["Food"]
```

| Layer   | File                 | What it does                                                                                                                  |
| ------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Sculpt  | `scene/sculpt.ts`    | Starts from a dense ball, chunk, limb or blade. A small function moves and colours every vertex: fat in pork, veins on a leaf |
| Surface | `scene/surface.ts`   | One physical material for everything. Noise adds grain and relief; light bleeds through soft and thin parts; coals glow       |
| Light   | `scene/light-rig.ts` | A window, a lamp and a dim room, rendered once, so that glaze, broth and steel have something to reflect                      |

Broth deserves a note. A see-through surface in front of food looks milky, because it only adds light. Real broth filters
light, like stained glass. So each bowl has a disc that **multiplies** what lies below it with the colour of the broth,
and a faint glossy disc on top for ripples and highlights (`stain` in `scene/kit.ts`).

## Rules for a new model

- About one unit wide, standing on `y = 0`, so that any tray or pot can hold it.
- Cache the geometry under a key. The same garlic is shown a dozen times.
- No new light and no new material class: both make the graphics card compile programs in the middle of a game.
- If a step cooks the ingredient, give it a cooked twin (`Tôm chín`, `Thịt kho`). No step may show raw food that the step
  before has already cooked.

Look at your work in the gallery while `pnpm dev` runs:

```text
http://localhost:5188/dev-gallery.html?show=prop&names=Chanh,Tôm      some ingredients
http://localhost:5188/dev-gallery.html?show=prop                      all of them
http://localhost:5188/dev-gallery.html?show=hero                      the finished dishes
http://localhost:5188/dev-gallery.html?show=vessel                    pots, pans and bowls
```

`COST=1 node scripts/gallery.mjs "show=prop" out.png` prints the number of triangles per model.
