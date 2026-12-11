// Situations that break easily: food safety, wrong order, hints, saved games, keyboard only, no WebGL, a real finger.
import { expect, type Locator, type Page } from '@playwright/test';
import { RECIPES, dishById } from '../../src/data/recipes.ts';
import type { Pick } from '../../src/data/types.ts';
import { play, ready, start, test, total } from './player.ts';

const sauce = dishById('nuoc-mam-cham')!;
const pho = dishById('pho-bo')!;
const sauceTray = sauce.steps[0]!.checks[0] as Pick;

test.describe('food safety', () => {
  for (const dish of RECIPES)
    for (const hazard of dish.hazards)
      test(`${dish.id}: failing ${hazard.ids.join(' + ')} caps the score at 59`, async ({ game }) => {
        await start(game, dish.id, 'thi');
        await play(game, dish, {
          mode: 'thi',
          wrong: (_step, check) => {
            if (!check.id || !hazard.ids.includes(check.id)) return undefined;
            return check.k === 'act' ? check.alts[0] : check.k === 'cue' ? 3 : 'least';
          },
        });
        await game.waitForSelector('.ket-qua');
        await expect.poll(async () => Number(await game.textContent('.tong b'))).toBeLessThanOrEqual(59);
        await expect(game.locator('.phieu h1')).toHaveText('Chưa an toàn');
      });
});

test.describe('penalties', () => {
  test('a job out of order costs 5', async ({ game }) => {
    await start(game, pho.id, 'luyen');
    await play(game, pho, { mode: 'luyen', wrongOrder: true });
    await (await total(game)).toHaveText('95');
    await expect(game.locator('.tru-diem .mat')).toHaveText(['−5']);
  });

  test('a hint costs 2', async ({ game }) => {
    await start(game, sauce.id, 'luyen');
    let asked = false;
    await play(game, sauce, {
      mode: 'luyen',
      onCheck: async (check) => {
        if (check.k !== 'num' || asked) return;
        asked = true;
        await game.click('.nau > .dau-trang .nho');
        await game.waitForSelector('.chi-dan');
      },
    });
    await (await total(game)).toHaveText('98');
  });

  test('opening the recipe in Exam mode costs 5 and blocks mastery', async ({ game }) => {
    await start(game, sauce.id, 'thi');
    let opened = false;
    await play(game, sauce, {
      mode: 'thi',
      onCheck: async (check) => {
        if (check.k !== 'num' || opened) return;
        opened = true;
        await game.click('.nau > .dau-trang .nho');
        await game.click('.cong-thuc .dong');
      },
    });
    await (await total(game)).toHaveText('95');
    await expect(game.locator('.len .the')).not.toHaveText('Đã thuộc');
  });

  test('one missing and one extra ingredient cost 8', async ({ game }) => {
    await start(game, sauce.id, 'luyen');
    await play(game, sauce, {
      mode: 'luyen',
      wrong: (_step, check) => (check.k === 'pick' ? [...check.need.slice(1), check.decoys[0]!] : undefined),
    });
    await (await total(game)).toHaveText('92');
  });
});

test.describe('coming back', () => {
  test('a saved game resumes with the points already lost', async ({ game }) => {
    await start(game, pho.id, 'luyen');
    const done = await play(game, pho, {
      mode: 'luyen',
      stopBefore: 3,
      wrong: (step, check) => (step === 0 && check.k === 'pick' ? check.need.slice(1) : undefined),
    });
    await game.reload();
    await ready(game);
    await game.click('.nut.tiep');
    await play(game, pho, { mode: 'luyen', done });
    await (await total(game)).toHaveText('96');

    await game.click('#ve');
    await expect(game.locator('.nut.tiep')).toBeHidden();
    await game.click('.nut.so');
    await expect(game.locator('.ds li:first-child .tt .nho')).toHaveText(/^1 ván/);
  });

  test('a step redone in Learn mode costs nothing', async ({ game }) => {
    await start(game, sauce.id, 'hoc');
    await game.click(`.nhan[data-ten="${sauceTray.need[0]}"]`);
    await game.click('#xong');
    await game.click('#lam-lai');
    await play(game, sauce, { mode: 'hoc' });
    await (await total(game)).toHaveText('100');
  });

  test('wrong steps can be practised from the score sheet', async ({ game }) => {
    await start(game, sauce.id, 'luyen');
    await play(game, sauce, {
      mode: 'luyen',
      wrong: (step, check) => (step === 3 && check.k === 'num' ? check.bad[1] : undefined),
    });
    await game.click('#tap-lai');
    await play(game, sauce, { mode: 'hoc' });
    await expect(game.locator('dialog.nghi h2')).toHaveText('Tập xong rồi');
    await game.click('dialog.nghi .chinh');
    await expect(game.locator('.thuc-don')).toBeVisible();
  });

  test('leaving a dish clears its tray before the next dish', async ({ game }) => {
    await start(game, 'banh-xeo', 'hoc');
    await game.waitForSelector('#xong');
    await game.click('.nau [aria-label="Nghỉ tay"]');
    await game.click('dialog.nghi .vien');
    await expect(game.locator('.thuc-don')).toBeVisible();
    await start(game, sauce.id, 'hoc');
    await expect(game.locator('.nhan')).toHaveCount(sauceTray.need.length + sauceTray.decoys.length);
  });
});

test('the keyboard alone is enough', async ({ game }) => {
  const tabTo = async (selector: string) => {
    for (let k = 0; k < 80; k++) {
      if (await game.evaluate((s) => document.activeElement?.matches(s), selector)) return;
      await game.keyboard.press('Tab');
    }
    throw new Error(`the Tab key never reaches ${selector}`);
  };
  await tabTo('.mon[data-id="nuoc-mam-cham"]');
  await game.keyboard.press('Enter');
  await game.keyboard.press('Shift+Tab');
  await tabTo('#vao-bep');
  await game.keyboard.press('Enter');
  await tabTo('[data-mode="hoc"]');
  await game.keyboard.press('Enter');
  await game.waitForSelector('.nhan');
  for (const name of sauceTray.need) {
    await tabTo(`.nhan[data-ten="${name}"]`);
    await game.keyboard.press('Space');
  }
  await tabTo('#xong');
  await game.keyboard.press('Enter');
  await game.waitForSelector('#rot');
  await tabTo('.thuoc input');
  for (let k = 0; k < 3; k++) await game.keyboard.press('ArrowRight');
  expect(Number(await game.inputValue('.thuoc input'))).toBeGreaterThan(0);
});

test('without WebGL the game says so and can still be won @flat', async ({ game }) => {
  await expect(game.locator('html')).toHaveClass(/khong-3d/);
  await start(game, sauce.id, 'thi');
  await play(game, sauce, { mode: 'thi' });
  await (await total(game)).toHaveText('100');
});

test('when the game file gets lost, the player can load it again', async ({ page }) => {
  await page.route('**/com-oi.js', (route) => route.abort('connectionreset'), { times: 1 });
  await page.goto('./');
  await expect(page.locator('#cho')).toContainText('Không tải được game');
  await page.click('#cho button');
  await ready(page);
  await expect(page.locator('#vao-bep')).toBeVisible();
});

/** Time on the 3D stage is counted in drawn frames: without a graphics card one frame can take a second. */
const frames = (page: Page, count: number) =>
  page.evaluate(async (n) => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
  }, count);

/** Wait until an element has stayed in one place for ten frames. */
const atRest = (element: Locator) =>
  element.evaluate(async (e) => {
    let before = '';
    for (let still = 0; still < 10;) {
      await new Promise(requestAnimationFrame);
      const { x, y } = e.getBoundingClientRect();
      const now = `${x} ${y}`;
      still = now === before ? still + 1 : 0;
      before = now;
    }
  });

test.describe('on the 3D stage', () => {
  // A small window: without a graphics card every pixel costs time.
  test.use({ viewport: { width: 844, height: 390 }, contextOptions: { reducedMotion: 'no-preference' } });

  test('a finger picks the 3D models and pours by holding @3d', async ({ game }) => {
    test.slow(!!process.env.CI, 'Without a graphics card a game takes minutes.');
    await start(game, sauce.id, 'hoc');
    const tag = (name: string) => game.locator(`.nhan-mon .nhan[data-ten="${name}"]`);
    await atRest(tag(sauceTray.need.at(-1)!)); // the tray slides in
    for (const name of sauceTray.need) {
      // Tap the model itself, above its name.
      const box = await tag(name).boundingBox();
      await game.mouse.click(box!.x + box!.width / 2, box!.y - 22);
      await expect(tag(name)).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
    }
    await game.click('#xong');

    const pour = (await game.locator('#rot').boundingBox())!;
    const amount = async () => Number(await game.inputValue('.thuoc input'));
    await game.mouse.move(pour.x + 20, pour.y + 20);
    await game.mouse.down();
    await expect.poll(amount, { timeout: 60_000 }).toBeGreaterThan(0.5);
    await game.mouse.up();
    await frames(game, 2);
    const poured = await amount();
    await frames(game, 10);
    expect(await amount()).toBe(poured);
  });
});
