// Screenshot of the model gallery: node scripts/gallery.mjs "show=prop&names=Chanh,Tôm" out.png [width] [height]
// COST=1 also prints the number of triangles per model.
import { openBrowser, openPage } from './browser.mjs';

const [query, out, width = 1600, height = 900] = process.argv.slice(2);
const browser = await openBrowser();
const start = Date.now();
const page = await openPage(browser, { path: `dev-gallery.html?${query}`, width: +width, height: +height });
console.log(`${Date.now() - start} ms, ${await page.evaluate('window.triangles')} triangles`);
if (process.env.COST) {
  const cost = await page.evaluate('window.cost');
  for (const [name, triangles] of cost.sort((a, b) => b[1] - a[1])) console.log(name, triangles);
}
await page.screenshot({ path: out });
await browser.close();
