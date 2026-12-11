// Frame rate, draw calls, triangles and the longest frozen frame at each change of screen:
//   node scripts/performance.mjs [url]   (measure the build: pnpm build && pnpm preview, then http://localhost:5189/)
import { DEV_URL, openBrowser, openPage } from './browser.mjs';

const browser = await openBrowser();
const opened = Date.now();
const page = await openPage(browser, { url: process.argv[2] ?? DEV_URL });
console.log('ready after', Date.now() - opened, 'ms');
console.log(
  await page.evaluate(() => {
    const gl = comOi.stage.r.getContext();
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  }),
);
// The kitchen and the other dishes are prepared in the background.
await page.waitForTimeout(12_000);

/** Run an action and report the longest time between two frames in the next 1.5 seconds. */
const longestFrame = async (name, action) => {
  await page.evaluate(() => {
    window.longest = 0;
    let last = performance.now();
    const token = (window.watching = {});
    const frame = () => {
      if (window.watching !== token) return;
      const now = performance.now();
      window.longest = Math.max(window.longest, now - last);
      last = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await action();
  await page.waitForTimeout(1500);
  console.log(name.padEnd(18), 'longest frame', Math.round(await page.evaluate('longest')), 'ms');
};
const frameRate = async (name) => {
  const r = await page.evaluate(
    () =>
      new Promise((done) => {
        const times = [];
        const start = performance.now();
        let last = start;
        const frame = (now) => {
          times.push(now - last);
          last = now;
          if (now - start < 3000) return requestAnimationFrame(frame);
          const { calls, triangles } = comOi.stage.r.info.render;
          done({ fps: Math.round((1000 * times.length) / times.reduce((a, b) => a + b, 0)), calls, triangles });
        };
        requestAnimationFrame(frame);
      }),
  );
  console.log(name.padEnd(18), r.fps, 'fps,', r.calls, 'draw calls,', r.triangles, 'triangles');
};

await frameRate('menu');
await longestFrame('next dish', () => page.keyboard.press('ArrowRight'));
await longestFrame('choose a mode', () => page.click('#vao-bep'));
await longestFrame('enter the kitchen', () => page.click('[data-mode=hoc]'));
await frameRate('ingredient tray');
await longestFrame('first step', async () => {
  for (const tag of await page.$$('.nhan.can')) await tag.click();
  await page.click('#xong');
});
await frameRate('cooking');
await browser.close();
