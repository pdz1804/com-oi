// Chụp loạt màn rồi ghép thành một tờ: node scripts/sheet.mjs menu|tray|steps <tệp> <rộng> <cao> [món] [số cột]
import { chromium } from 'playwright';
const [kind, out, W = 1280, H = 800, dish = '', cols = 4] = process.argv.slice(2);
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: +W, height: +H } });
p.on('pageerror', (e) => console.log('LỖI', e.message));
p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 200)));
await p.goto('http://localhost:5188/');
await p.waitForFunction('window.ready', null, { timeout: 60000 });
const D = await p.evaluate(async () =>
  (await import('/src/data/recipes.ts')).RECIPES.map((d) => ({
    id: d.id,
    steps: d.steps.map((s) => ({ label: s.label, checks: s.checks.map((c) => c.k) })),
  })),
);
const shots = [],
  snap = async (name) => shots.push([name, (await p.screenshot()).toString('base64')]);
if (kind === 'menu')
  for (const d of D) {
    await p.evaluate((i) => comOi.menu(i), d.id);
    await p.waitForTimeout(1500);
    await snap(d.id);
  }
if (kind === 'tray')
  for (const d of D) {
    await p.evaluate(async (i) => {
      const { openCook } = await import('/src/ui/cook.ts'),
        { Session } = await import('/src/engine/session.ts'),
        { dishById } = await import('/src/data/recipes.ts');
      openCook(comOi, new Session(dishById(i), 'hoc'));
    }, d.id);
    await p.waitForTimeout(1500);
    await snap(d.id);
  }
if (kind === 'steps')
  for (const d of D.filter((d) => dish.split(',').includes(d.id)))
    for (let i = 1; i < d.steps.length; i++) {
      await p.evaluate(
        async ([id, i]) => {
          const { openCook } = await import('/src/ui/cook.ts'),
            { Session } = await import('/src/engine/session.ts'),
            { dishById } = await import('/src/data/recipes.ts');
          openCook(comOi, new Session(dishById(id), 'hoc', [i]));
        },
        [d.id, i],
      );
      await p.waitForTimeout(1500);
      await snap(`${d.id} ${i} ${d.steps[i].checks.join('+')}`);
    }
const q = await b.newPage({ viewport: { width: 1600, height: 900 } });
await q.setContent(
  `<style>body{margin:8px;display:grid;grid-template-columns:repeat(${cols},1fr);gap:8px;font:15px sans-serif;background:#222;color:#fff}img{width:100%;display:block}</style>${shots.map(([n, s]) => `<div>${n}<img src="data:image/png;base64,${s}"></div>`).join('')}`,
);
await q.waitForTimeout(400);
await q.screenshot({ path: out, fullPage: true });
await b.close();
