// Screenshots for the README, and the picture of shared links (public/og.jpg): node scripts/media.mjs   (needs `pnpm dev`)
import { mkdirSync } from 'node:fs';
import { openBrowser, openPage } from './browser.mjs';

const folder = 'docs/media';
mkdirSync(folder, { recursive: true });
const browser = await openBrowser();
const save = async (page, name, wait = 1800) => {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${folder}/${name}.jpg`, type: 'jpeg', quality: 88 });
  console.log(name);
};

/** Learn mode at one step, with every earlier step already done right. */
const cook = (page, id, step) =>
  page.evaluate(
    async ([dishId, i]) => {
      const { openCook } = await import('/src/ui/cook.ts');
      const { Session } = await import('/src/engine/session.ts');
      const { dishById } = await import('/src/data/recipes.ts');
      const dish = dishById(dishId);
      const run = new Session(dish, 'hoc');
      dish.steps.slice(0, i).forEach((s, k) =>
        run.finishStep(
          k,
          s.checks.map((c) => (c.k === 'pick' ? { missing: [], extra: [] } : c.k === 'act' ? true : c.target)),
        ),
      );
      openCook(comOi, run);
    },
    [id, step],
  );

/** A score sheet of a game with a few typical mistakes. */
const showResult = (page, id) =>
  page.evaluate(async (dishId) => {
    const { openResult } = await import('/src/ui/result.ts');
    const { Session } = await import('/src/engine/session.ts');
    const { dishById } = await import('/src/data/recipes.ts');
    const dish = dishById(dishId);
    const run = new Session(dish, 'luyen');
    let overshot = false;
    dish.steps.forEach((step, i) =>
      run.finishStep(
        i,
        step.checks.map((c, j) => {
          if (c.k === 'pick') return { missing: [c.need[0]], extra: [] };
          if (c.k === 'act') return true;
          if (c.k === 'num' && !c.id && !overshot && i + j > 1) {
            overshot = true;
            return Math.round(c.ok[1] + (c.bad[1] - c.ok[1]) / 3);
          }
          return c.target;
        }),
      ),
    );
    run.events.hints = 1;
    const before = comOi.store.dish(dishId);
    const score = run.score();
    openResult(comOi, run, score, before, comOi.store.record(dishId, 'luyen', score));
  }, id);

const desktop = await openPage(browser, { width: 1280, height: 720, deviceScaleFactor: 1.5 });
await save(desktop, 'menu-desktop', 4000);
await cook(desktop, 'ca-kho-to', 0);
await save(desktop, 'tray-desktop');
await cook(desktop, 'banh-xeo', 7);
await save(desktop, 'cook-desktop');
await showResult(desktop, 'pho-bo');
await save(desktop, 'result-desktop', 3000);

const phone = await openPage(browser, { width: 390, height: 844, deviceScaleFactor: 2 });
await phone.evaluate(() => comOi.menu('bun-cha'));
await save(phone, 'menu-phone', 3000);
await cook(phone, 'pho-bo', 7);
await save(phone, 'cook-phone');
await showResult(phone, 'ca-phe-sua-da');
await save(phone, 'result-phone', 3000);
const card = await openPage(browser, { width: 1200, height: 630 });
await card.waitForTimeout(4000);
await card.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 86 });
await browser.close();
