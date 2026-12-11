// Render the menu thumbnails from the 3D models themselves. Needs `pnpm dev`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { openBrowser, openPage, recipes } from './browser.mjs';

const folder = 'public/mon';
mkdirSync(folder, { recursive: true });
const browser = await openBrowser();
const page = await openPage(browser);
for (const { id } of await recipes(page)) {
  const url = await page.evaluate((dish) => comOi.stage.thumb(dish, 320), id);
  const file = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(`${folder}/${id}.webp`, file);
  console.log(id, `${(file.length / 1024).toFixed(1)} kB`);
}
await browser.close();
