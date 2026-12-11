<div align="center">

# 🍲 Cơm Ơi!

**Học nấu 16 món Việt theo công thức của đầu bếp, ngay trên trình duyệt. Làm sai đâu, trừ điểm đó, và biết vì sao.**

**Learn to cook 16 Vietnamese dishes from professional recipes, in 3D, in the browser. Every mistake costs points and tells you why.**

[![CI](https://github.com/pdz1804/com-oi/actions/workflows/ci.yml/badge.svg)](https://github.com/pdz1804/com-oi/actions/workflows/ci.yml)
[![Deploy](https://github.com/pdz1804/com-oi/actions/workflows/deploy.yml/badge.svg)](https://github.com/pdz1804/com-oi/actions/workflows/deploy.yml)
[![CodeQL](https://github.com/pdz1804/com-oi/actions/workflows/codeql.yml/badge.svg)](https://github.com/pdz1804/com-oi/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![three.js](https://img.shields.io/badge/three.js-0.187-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)

### [▶ Chơi ngay / Play it: pdz1804.github.io/com-oi](https://pdz1804.github.io/com-oi/)

![The menu: a steaming bowl of phở in 3D, with its cooking time, servings, difficulty and the other dishes below](docs/media/menu-desktop.jpg)

<table>
  <tr>
    <td align="center"><img src="docs/media/tray-desktop.jpg" alt="Choosing ingredients for cá kho tộ from a tray on banana leaves" width="420" /><br /><sub>Pick what the recipe needs, leave the rest</sub></td>
    <td align="center"><img src="docs/media/cook-desktop.jpg" alt="Frying bánh xèo and choosing one of five heat levels" width="420" /><br /><sub>Set the heat, watch the pan</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/media/result-desktop.jpg" alt="A score sheet: 91 out of 100 for phở, with every deduction explained" width="420" /><br /><sub>A receipt for every point you lost</sub></td>
    <td align="center"><img src="docs/media/menu-phone.jpg" alt="Bún chả on a phone" width="104" />&nbsp;<img src="docs/media/cook-phone.jpg" alt="Setting the simmering time of phở broth on a phone" width="104" />&nbsp;<img src="docs/media/result-phone.jpg" alt="A score sheet on a phone" width="104" /><br /><sub>The same game on a phone</sub></td>
  </tr>
</table>

</div>

> **Giao diện hoàn toàn bằng tiếng Việt.** The game itself is in Vietnamese only. The code and these documents are in
> English.

## The menu

|                                                                    | Dish                                              | Recipe by                                       | Source                                                                                                                                 |
| ------------------------------------------------------------------ | ------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="public/mon/pho-bo.webp" width="72" alt="" />             | **Phở bò** · beef noodle soup                     | Andrea Nguyen, _Into the Vietnamese Kitchen_    | [vietworldkitchen.com](https://www.vietworldkitchen.com/blog/2008/10/pho-beef-noodle-soup.html)                                        |
| <img src="public/mon/banh-xeo.webp" width="72" alt="" />           | **Bánh xèo** · sizzling crepe                     | Andrea Nguyen, _Vietnamese Food Any Day_        | [splendidtable.org](https://www.splendidtable.org/story/2019/02/25/sizzling-rice-crepes)                                               |
| <img src="public/mon/bun-cha.webp" width="72" alt="" />            | **Bún chả** · grilled pork and noodles            | Helen Lê                                        | [helenrecipes.com](https://helenrecipes.com/recipe-43-bun-cha/)                                                                        |
| <img src="public/mon/thit-kho-trung.webp" width="72" alt="" />     | **Thịt kho trứng** · braised pork, egg            | Diep Tran, Food Network Kitchen                 | [foodnetwork.com](https://www.foodnetwork.com/recipes/food-network-kitchen/thit-kho-trung-12154096)                                    |
| <img src="public/mon/ca-kho-to.webp" width="72" alt="" />          | **Cá kho tộ** · caramelized fish                  | Helen Lê                                        | [helenrecipes.com](https://helenrecipes.com/recipe-34-ca-kho-vietnamese-caramelized-fish/)                                             |
| <img src="public/mon/canh-chua-ca.webp" width="72" alt="" />       | **Canh chua cá** · sour fish soup                 | Andrea Nguyen, Saveur                           | [saveur.com](https://www.saveur.com/article/Recipes/Classic-Sour-Fish-Soup)                                                            |
| <img src="public/mon/rau-muong-xao-toi.webp" width="72" alt="" />  | **Rau muống xào tỏi** · water spinach             | Chef Tu David Phu                               | [cheftu.com](https://cheftu.com/recipelibrary/raumuong)                                                                                |
| <img src="public/mon/goi-cuon.webp" width="72" alt="" />           | **Gỏi cuốn** · fresh spring rolls                 | Helen Lê                                        | [helenrecipes.com](https://helenrecipes.com/recipe-13-goi-cuon-fresh-spring-rolls/)                                                    |
| <img src="public/mon/bun-bo-hue.webp" width="72" alt="" />         | **Bún bò Huế** · Huế beef noodle soup             | Andrea Nguyen, _Into the Vietnamese Kitchen_    | [explorepartsunknown.com](https://explorepartsunknown.com/vietnam/recipe-bun-bo-hue/)                                                  |
| <img src="public/mon/banh-mi.webp" width="72" alt="" />            | **Bánh mì thịt nướng** · grilled pork sandwich    | Andrea Nguyen, _The Banh Mi Handbook_           | [vietworldkitchen.com](https://www.vietworldkitchen.com/blog/2025/07/banh-mi-recipe-for-making-vietnamese-sandwiches-anytime.html)     |
| <img src="public/mon/com-tam-suon-nuong.webp" width="72" alt="" /> | **Cơm tấm sườn nướng** · broken rice, pork chop   | Steve Dunn, America's Test Kitchen              | [americastestkitchen.com](https://www.americastestkitchen.com/recipes/16852-vietnamese-grilled-lemongrass-pork-chops-with-broken-rice) |
| <img src="public/mon/banh-cuon.webp" width="72" alt="" />          | **Bánh cuốn** · steamed rice rolls                | Helen Lê                                        | [helenrecipes.com](https://helenrecipes.com/recipe-30-banh-cuon-vietnamese-steamed-rice-rollscrepes/)                                  |
| <img src="public/mon/bun-dau-mam-tom.webp" width="72" alt="" />    | **Bún đậu mắm tôm** · tofu, noodles, shrimp paste | Helen Lê                                        | [helenrecipes.com](https://helenrecipes.com/recipe-55-bun-dau-mam-tom-fermented-shrimp-paste-with-fried-tofu-and-rice-vermicelli/)     |
| <img src="public/mon/nuoc-mam-cham.webp" width="72" alt="" />      | **Nước mắm chấm** · dipping sauce                 | Andrea Nguyen                                   | [vietworldkitchen.com](https://www.vietworldkitchen.com/blog/2008/11/basic-vietnamese-dipping-sauce-nuoc-cham.html)                    |
| <img src="public/mon/ca-phe-sua-da.webp" width="72" alt="" />      | **Cà phê sữa đá** · iced milk coffee              | CoffeeGeek (a coffee site, not a chef)          | [coffeegeek.com](https://coffeegeek.com/guides/howtos/how-to-make-vietnamese-iced-coffee/)                                             |
| <img src="public/mon/ca-phe-trung.webp" width="72" alt="" />       | **Cà phê trứng** · egg coffee                     | Sofitel Legend Metropole Hà Nội, Michelin Guide | [guide.michelin.com](https://guide.michelin.com/vn/en/article/dining-in/how-to-make-vietnam-egg-coffee-the-michelin-way)               |

Each dish follows **one** source. The amounts, order, heat and times come from that page; the wording is our own.
What the game added, and what still needs a cook's eye, is listed in [docs/recipes.md](docs/recipes.md).

## How to play

Choose a dish, choose a mode, then cook it step by step with eight kinds of action.

| Mode      | In Vietnamese | What you see                                                | Use it to         |
| --------- | ------------- | ----------------------------------------------------------- | ----------------- |
| **Học**   | Learn         | Every target and the reason behind it. Steps can be redone. | Meet a dish       |
| **Luyện** | Practice      | Nothing in advance. Mistakes are explained at once.         | Build the habit   |
| **Thi**   | Exam          | Nothing until the score sheet.                              | Prove you know it |

### The score

| What happened                             | Points                                        |
| ----------------------------------------- | --------------------------------------------- |
| Everything right                          | 100                                           |
| Amount, time or doneness off target       | Falls evenly to 0 between "fine" and "ruined" |
| Heat one level off                        | Half of that check                            |
| Ingredient missing or not in the recipe   | −4 each                                       |
| Step out of order                         | −5 each, at most −20                          |
| Hint (Practice) · recipe opened (Exam)    | −2 each, at most −10 · −5 each, at most −15   |
| **Unsafe food**, such as undercooked pork | −15 each, and the total is capped at 59: fail |

60 earns one star, 75 two, 90 three. The score sheet lists every deduction with what you did, what was right and why,
and can start a practice of only the steps that went wrong. Progress is kept per dish, from _chưa nấu_ to _đã thuộc_
(mastered: 80 or more in Exam mode, in the right order, without opening the recipe). The full rules are in
[docs/game-design.md](docs/game-design.md).

Everything works by touch, mouse and keyboard (`Tab`, arrow keys, `Enter`, `Space`), and there is a switch for less
motion.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/diagrams/overview-dark.svg">
  <img src="docs/media/diagrams/overview.svg" alt="data/ hands 16 recipes to engine/; engine/ and ui/ exchange choices and points; ui/ sends only commands to scene/, which never sees points; engine/ saves and loads progress in localStorage" width="930">
</picture>

- **The rules know nothing about the screen.** `engine/` is plain TypeScript with no DOM and no three.js, so every rule
  is tested in milliseconds.
- **The 3D stage only takes orders.** It never holds the state of the game. Without WebGL the same game runs with flat
  pictures, and CI plays all of it that way.
- **Every model is made by code.** No model files and no textures are downloaded: 125 ingredients, 16 finished dishes and the
  kitchen are sculpted, painted and lit when the page opens. See [docs/art.md](docs/art.md).

More in [docs/architecture.md](docs/architecture.md).

## Tech stack

| Area      | Choice                                                                                 |
| --------- | -------------------------------------------------------------------------------------- |
| 3D        | [three.js](https://threejs.org/), procedural geometry and one custom physical material |
| Interface | Plain DOM and CSS, no framework                                                        |
| Sound     | WebAudio, synthesised, no audio files                                                  |
| Language  | TypeScript 6 (strict)                                                                  |
| Tooling   | Vite 8, pnpm 11, Node 24                                                               |
| Tests     | Vitest (over 300 tests on recipes, scoring and progress), Playwright (72 scenarios)    |
| Quality   | ESLint (type-aware), Prettier, Husky, lint-staged, commitlint                          |
| Delivery  | GitHub Actions: CI, CodeQL, gitleaks, dependency review, Pages                         |

## Development

Requires Node 24 and pnpm 11.

```bash
pnpm install       # also installs the git hooks
pnpm dev           # http://localhost:5188
pnpm check         # format, lint, types, unit tests, build, release notes
pnpm test:e2e      # plays the whole game in Chrome
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and [AGENTS.md](AGENTS.md) for the rules of the codebase,
which hold for people and coding agents alike. Adding a dish is mostly data: see
[docs/architecture.md](docs/architecture.md#adding-a-dish).

```text
com-oi/
├── src/
│   ├── data/       The 16 recipes and their types
│   ├── engine/     Scoring, one game, saved progress (no DOM, no 3D)
│   ├── scene/      3D stage: sculpting, material, light, food, vessels, kitchen
│   └── ui/         Screens, the eight kinds of action, sound, style
├── tests/          Unit tests, and end-to-end games in tests/e2e
├── scripts/        Screenshots, thumbnails, performance, release checks
└── docs/           Architecture, rules, art, recipes, release notes
```

## Limits worth knowing

- The "fine" and "ruined" ranges around each target are tuned for a game. They are not cooking advice.
- The safety rules teach caution, but they do not replace a thermometer or official food-safety guidance.
- Nobody has measured yet whether playing makes people cook better at home.
- Progress stays in the browser you play in.

## Privacy

There is no account, no analytics and no server. The site is static, and your progress lives in `localStorage` on your
device. (The same build can also run as a page inside claude.ai, where it syncs progress to the viewer's private
store. On any other site that code does nothing.)

## Contributing and security

Cooks are as welcome as programmers: if a step would fail in a real kitchen, please
[open an issue](https://github.com/pdz1804/com-oi/issues/new/choose). See [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md). Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Acknowledgements

The game was designed and planned with the agent skills of [Game-Anything](https://github.com/HKUDS/Game-Anything) by
the Game-Anything contributors (MIT). Its game-design references (MDA, product rules) and its accessibility, audio,
art-direction and screen-flow skills shaped the rules, the controls and the look. No Game-Anything code ships in the game.

## License

[MIT](LICENSE) © 2026 Nguyen Quang Phu

The fonts Dela Gothic One and Be Vietnam Pro are under the SIL Open Font License, three.js is MIT; their texts ship in
[third-party-licenses.txt](public/third-party-licenses.txt). The recipes belong to the cooks credited above. This
project is not affiliated with them.

---

<div align="center">

Phu Nguyen — HCMC, VN

</div>
