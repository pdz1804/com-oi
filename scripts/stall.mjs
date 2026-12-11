// Đo khung hình dài nhất khi vào bếp và khi đổi bước: node scripts/stall.mjs [url]
import { chromium } from 'playwright';
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto(process.argv[2] ?? 'http://localhost:5188/');
const t0 = Date.now();
await p.waitForFunction('window.ready', null, { timeout: 60000 });
console.log('sẵn sàng sau', Date.now() - t0);
await p.waitForTimeout(+(process.argv[3] ?? 4000));
await p.evaluate(() => {
  window.mx = 0;
  let l = performance.now();
  const f = (t) => {
    const q = performance.now();
    window.mx = Math.max(window.mx, q - l);
    l = q;
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
});
const lap = async (n, f) => {
  await p.evaluate('mx=0');
  await f();
  await p.waitForTimeout(1500);
  console.log(n, Math.round(await p.evaluate('mx')), 'ms');
};
await lap('đổi món', () => p.keyboard.press('ArrowRight'));
await lap('đổi món 2', () => p.keyboard.press('ArrowRight'));
await lap('mở chọn chế độ', () => p.click('#vao-bep'));
await lap('vào bếp', () => p.click('[data-mode=hoc]'));
await lap('bước đầu', async () => {
  for (const t of await p.$$('.nhan.can')) await t.click();
  await p.click('#xong');
});
await b.close();
