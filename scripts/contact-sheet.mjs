// Many screens on one picture, to look over a visual change:
//   node scripts/contact-sheet.mjs menu|tray|steps out.png [width] [height] [dish,dish] [columns]
import { openBrowser, openPage, openStep, recipes } from './browser.mjs';

const [kind, out, width = 1280, height = 800, only = '', columns = 4] = process.argv.slice(2);
const browser = await openBrowser();
const page = await openPage(browser, { width: +width, height: +height });
const dishes = (await recipes(page)).filter((d) => !only || only.split(',').includes(d.id));

const shots = [];
const snap = async (name) => {
  await page.waitForTimeout(1500);
  shots.push([name, (await page.screenshot()).toString('base64')]);
};
for (const dish of dishes) {
  if (kind === 'menu') {
    await page.evaluate((id) => comOi.menu(id), dish.id);
    await snap(dish.id);
  } else if (kind === 'tray') {
    await openStep(page, dish.id);
    await snap(dish.id);
  } else {
    for (let i = 1; i < dish.steps.length; i++) {
      await openStep(page, dish.id, i);
      await snap(`${dish.id} ${i} ${dish.steps[i].checks.join('+')}`);
    }
  }
}

const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await sheet.setContent(
  `<style>
    body { margin: 8px; display: grid; grid-template-columns: repeat(${columns}, 1fr); gap: 8px;
      font: 15px sans-serif; background: #222; color: #fff }
    img { width: 100%; display: block }
  </style>
  ${shots.map(([name, png]) => `<div>${name}<img src="data:image/png;base64,${png}"></div>`).join('')}`,
);
await sheet.waitForTimeout(400);
await sheet.screenshot({ path: out, fullPage: true });
await browser.close();
