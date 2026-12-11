// Screenshot the development gallery: node scripts/gallery.mjs "show=prop&names=Chanh,Tôm" out.png [width] [height]
import { chromium } from 'playwright';
const [query, out, w = 1600, h = 900] = process.argv.slice(2);
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('pageerror', (e) => console.log('ERROR', e.message));
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 600)));
const start = Date.now();
await page.goto(`http://localhost:5188/dev-gallery.html?${query}`);
await page.waitForFunction('window.ready', null, { timeout: 90000 });
console.log(Date.now() - start, 'ms', await page.evaluate('window.triangles'), 'triangles');
if (process.env.COST)
  console.log(
    (await page.evaluate('window.cost'))
      .sort((a, b) => b[1] - a[1])
      .map((c) => c.join(' '))
      .join('\n'),
  );
await page.screenshot({ path: out });
await browser.close();
