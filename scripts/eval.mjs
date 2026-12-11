// Chạy một đoạn mã trong trang rồi in kết quả: node scripts/eval.mjs "<mã>" [rộng] [cao] [tệp ảnh]
import { chromium } from 'playwright';
const [code, w = 1280, h = 800, out] = process.argv.slice(2);
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('LỖI', e.message));
await p.goto('http://localhost:5188/');
await p.waitForFunction('window.ready', null, { timeout: 60000 });
await p.waitForTimeout(1500);
console.log(JSON.stringify(await p.evaluate(code), null, 1));
if (out) await p.screenshot({ path: out });
await b.close();
