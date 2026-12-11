// Nothing may stick out of the screen, on the menu or at any moment of a game, from small phones to large monitors.
import { expect, type Page } from '@playwright/test';
import { RECIPES, dishById } from '../../src/data/recipes.ts';
import { play, start, test } from './player.ts';

/**
 * Texts of visible controls and headings that cross the edge of the window, or of the panel they stand in. Scrolling
 * areas do not count.
 */
const overflowing = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, h1, h2, output, .the')]
      .filter((e) => !e.closest('.dai, .loc, .phieu, dialog, .phang-ds') && getComputedStyle(e).visibility !== 'hidden')
      .filter((e) => {
        const b = e.getBoundingClientRect();
        const bottom = e.closest('.bang')?.getBoundingClientRect().bottom ?? innerHeight;
        return b.width && (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > bottom + 1);
      })
      .map((e) => (e.textContent || e.className).slice(0, 30)),
  );

/** Pairs of menu buttons that lie on top of each other. The strip of dishes and the filters scroll on their own. */
const overlapping = (page: Page) =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>('.thuc-don button, .thuc-don .loc')]
      .filter((e) => !e.parentElement!.closest('.loc, .dai') && e.getClientRects().length)
      .map((e) => ({ name: e.ariaLabel || e.className, b: e.getBoundingClientRect() }));
    return all.flatMap((x, i) =>
      all
        .slice(i + 1)
        .filter(
          (y) =>
            Math.min(x.b.right, y.b.right) - Math.max(x.b.left, y.b.left) > 1 &&
            Math.min(x.b.bottom, y.b.bottom) - Math.max(x.b.top, y.b.top) > 1,
        )
        .map((y) => `${x.name} / ${y.name}`),
    );
  });

const sizes = [
  [360, 640],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1280, 720],
  [1366, 630],
  [1920, 1080],
] as const;

for (const [width, height] of sizes)
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test('the menu stays on the screen', async ({ game }) => {
      for (const dish of RECIPES) {
        await game.click(`.mon[data-id="${dish.id}"]`);
        await expect.poll(() => overflowing(game), { message: `menu: ${dish.id}` }).toEqual([]);
        expect(await overlapping(game), `menu: ${dish.id}`).toEqual([]);
      }
    });

    for (const mode of ['hoc', 'luyen'] as const)
      test(`a whole game in ${mode} mode stays on the screen`, async ({ game }) => {
        await start(game, 'banh-xeo', mode);
        const seen = new Set<string>();
        await play(game, dishById('banh-xeo')!, {
          mode,
          onCheck: async () => (await overflowing(game)).forEach((text) => seen.add(text)),
        });
        expect([...seen]).toEqual([]);
      });

    test('the step with the longest guidance and a safety note keeps its controls in view', async ({ game }) => {
      const dish = dishById('bun-bo-hue')!;
      await start(game, dish.id, 'hoc');
      const seen = new Set<string>();
      await play(game, dish, {
        mode: 'hoc',
        onCheck: async () => (await overflowing(game)).forEach((text) => seen.add(text)),
      });
      expect([...seen]).toEqual([]);
    });
  });
