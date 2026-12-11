// Một bước, một hành động, một ảnh: node scripts/one.mjs <món> <bước> "<mã chạy trong trang>" <tệp> [rộng] [cao] [chờ]
import { chromium } from 'playwright';
const [id, i, code, out, w = 1280, h = 800, t = 1200] = process.argv.slice(2);
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('LỖI', e.message));
await p.goto('http://localhost:5188/');
await p.waitForFunction('window.ready');
await p.evaluate(
  async ([id, i]) => {
    const { openCook } = await import('/src/ui/cook.ts'),
      { Session } = await import('/src/engine/session.ts'),
      { dishById } = await import('/src/data/recipes.ts');
    openCook(comOi, new Session(dishById(id), 'hoc', [+i]));
  },
  [id, i],
);
await p.waitForTimeout(1500);
await p.evaluate(code);
await p.waitForTimeout(+t);
await p.screenshot({ path: out });
await b.close();
