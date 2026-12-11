# Contributing to Cơm Ơi!

Thanks for helping out. You do not have to write code: a cook who tells us that a step would fail in a real kitchen helps
just as much. Use the [recipe or bug forms](https://github.com/pdz1804/com-oi/issues/new/choose).

## Setup

Requirements: Node 24 (see `.nvmrc`) and [pnpm](https://pnpm.io/installation) 11.

```bash
git clone https://github.com/pdz1804/com-oi.git
cd com-oi
pnpm install    # also installs the git hooks
pnpm dev        # http://localhost:5188
```

Playwright uses your installed Chrome. Without Chrome, run `pnpm exec playwright install chromium` and set `CI=true`.

## Scripts

| Script                     | What it does                                                           |
| -------------------------- | ---------------------------------------------------------------------- |
| `pnpm dev`                 | Dev server on port 5188, with the model gallery at `/dev-gallery.html` |
| `pnpm build`               | Typecheck, then production build into `web-build/`                     |
| `pnpm preview`             | Serves that build on port 5189                                         |
| `pnpm lint`                | ESLint, type-aware                                                     |
| `pnpm format`              | Prettier, write                                                        |
| `pnpm test`                | Unit tests                                                             |
| `pnpm test:coverage`       | Unit tests with coverage and its thresholds                            |
| `pnpm test:e2e`            | A robot plays every dish in a real browser, about 10 minutes           |
| `pnpm check:release-notes` | The current version has release notes                                  |
| `pnpm check`               | Format, lint, unit tests, build, notes                                 |
| `pnpm thumbnails`          | Renders the dish pictures of the menu again                            |

Run `pnpm check` before opening a pull request, and `pnpm test:e2e` when gameplay, the scene or the interface changed.
To repeat one dish: `pnpm test:e2e -g pho-bo`. To rehearse what CI runs: `CI=1 E2E_CHANNEL=chrome pnpm test:e2e`, with
`COM_OI_URL` set to a server that already runs.

## Git hooks

- `pre-commit`: ESLint and Prettier on the staged files.
- `commit-msg`: commitlint checks the commit message.
- `pre-push`: typecheck, unit tests and release notes.

Please do not bypass them with `--no-verify`. CI runs the same gates.

## Commit convention

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): subject`, for example
`feat(recipes): add bún bò Huế`. Keep the subject short and imperative.

## Where to put code

| You want to             | Go to                                                                      |
| ----------------------- | -------------------------------------------------------------------------- |
| Add or correct a recipe | [Adding a dish](docs/architecture.md#adding-a-dish)                        |
| Change a rule or points | `src/engine/`, with a test, and [docs/game-design.md](docs/game-design.md) |
| Make a better model     | `src/scene/food/`, following [docs/art.md](docs/art.md)                    |
| Change the screen       | `src/ui/`                                                                  |

Recipes need a page that can be opened and the name of the person who wrote it. Use your own words: do not copy the text
or the photos of the page.

## Pull requests

Fork, branch from `main`, keep the change focused and fill in the template. CI must be green. By contributing you agree
that your work is released under the [MIT license](LICENSE), and to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
