import { chromium } from 'playwright';
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto('http://localhost:5188/');
await p.waitForFunction('window.ready', null, { timeout: 60000 });
const n = () =>
  p.evaluate(() => {
    const a = comOi.stage.r.info.programs;
    return (
      a.length +
      ' ' +
      JSON.stringify(
        a.reduce((o, x) => {
          o[x.name] = (o[x.name] || 0) + 1;
          return o;
        }, {}),
      )
    );
  });
await p.waitForTimeout(3000);
console.log('món 1', await n());
const keys1 = await p.evaluate(() =>
  comOi.stage.r.info.programs.map((x) => (x.cacheKey.length > 400 ? x.cacheKey.slice(-400) : x.cacheKey)),
);
for (const i of ['banh-xeo', 'ca-kho-to', 'ca-phe-sua-da']) {
  await p.evaluate((i) => comOi.menu(i), i);
  await p.waitForTimeout(2500);
  console.log(i, await n());
}
await p.evaluate(() => comOi.menu('pho-bo'));
await p.click('#vao-bep');
await p.click('[data-mode=hoc]');
await p.waitForTimeout(3000);
console.log('bếp', await n());
console.log(keys1.join('\n---\n').slice(0, 5000));
await b.close();
