// Frame rate, draw calls and triangles on the menu and in the kitchen: node scripts/fps.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5188/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(url);
await page.waitForFunction('window.ready', null, { timeout: 60000 });
await page.waitForTimeout(12000);
const sample = async (name) => {
  const r = await page.evaluate(
    () =>
      new Promise((done) => {
        const t = [];
        const start = performance.now();
        let last = start;
        const f = (now) => {
          t.push(now - last);
          last = now;
          if (now - start < 3000) requestAnimationFrame(f);
          else {
            const i = comOi.stage.r.info.render;
            t.sort((a, b) => a - b);
            done({
              fps: Math.round(1000 / (t.reduce((a, b) => a + b, 0) / t.length)),
              p95: Math.round(t[Math.floor(t.length * 0.95)]),
              calls: i.calls,
              triangles: i.triangles,
            });
          }
        };
        requestAnimationFrame(f);
      }),
  );
  console.log(name.padEnd(10), JSON.stringify(r));
};
console.log(
  await page.evaluate(() => {
    const g = comOi.stage.r.getContext();
    return g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? g.RENDERER);
  }),
);
await sample('menu');
await page.click('#vao-bep');
await page.click('[data-mode=hoc]');
await page.waitForTimeout(1500);
await sample('tray');
for (const t of await page.$$('.nhan.can')) await t.click();
await page.click('#xong');
await page.waitForTimeout(1500);
await sample('cook');
await browser.close();
