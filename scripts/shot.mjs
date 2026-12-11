// Chụp một trang bằng Chrome thật: node scripts/shot.mjs <url> <tệp> [rộng] [cao]
import { chromium } from 'playwright';
const [url, out, w = 1400, h = 1000] = process.argv.slice(2);
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
p.on('pageerror', (e) => console.log('LỖI', e.message));
await p.goto(url);
await p.waitForFunction('window.ready', null, { timeout: 40000 }).catch(() => console.log('chưa sẵn sàng'));
await p.waitForTimeout(600);
await p.screenshot({ path: out });
await b.close();
