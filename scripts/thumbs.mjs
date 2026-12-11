// Kết xuất ảnh nhỏ 11 món từ chính mô hình 3D: node scripts/thumbs.mjs (cần dev server ở cổng 5188)
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
mkdirSync('public/mon', { recursive: true });
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage();
await p.goto('http://localhost:5188/');
await p.waitForFunction('window.ready', null, { timeout: 60000 });
const ids = await p.evaluate(async () => (await import('/src/data/recipes.ts')).RECIPES.map((d) => d.id));
for (const id of ids) {
  const u = await p.evaluate((i) => window.comOi.stage.thumb(i, 320), id);
  const f = Buffer.from(u.split(',')[1], 'base64');
  writeFileSync(`public/mon/${id}.webp`, f);
  console.log(id, f.length);
}
await b.close();
