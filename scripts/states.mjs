// Chụp các trạng thái giữa ván và các hộp thoại ở một khổ màn: node scripts/states.mjs <tệp> <rộng> <cao> <cột>
import { chromium } from 'playwright';
const [out, W, H, cols] = process.argv.slice(2);
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: +W, height: +H } });
p.setDefaultTimeout(15000);
p.on('pageerror', (e) => console.log('LỖI', e.message));
await p.goto('http://localhost:5188/');
await p.waitForFunction('window.ready');
await p.waitForTimeout(1500);
const shots = [],
  snap = async (n, t = 500) => {
    await p.waitForTimeout(t);
    shots.push([n, (await p.screenshot()).toString('base64')]);
  };
const cook = (id, mode, steps) =>
  p.evaluate(
    async ([id, mode, steps]) => {
      const { openCook } = await import('/src/ui/cook.ts'),
        { Session } = await import('/src/engine/session.ts'),
        { dishById } = await import('/src/data/recipes.ts');
      openCook(comOi, new Session(dishById(id), mode, steps));
    },
    [id, mode, steps],
  );
const val = (v) =>
  p.locator('.thuoc input').evaluate((e, v) => {
    e.value = String(v);
    e.dispatchEvent(new Event('input'));
  }, v);
await p.click('#vao-bep');
await snap('chọn chế độ');
await p.keyboard.press('Escape');
await p.click('.lam .vien');
await snap('công thức');
await p.keyboard.press('Escape');
await cook('pho-bo', 'luyen');
await p.waitForTimeout(900);
for (const t of ['Xương bò', 'Nạm bò', 'Gừng']) await p.click(`.nhan[data-ten="${t}"]`);
await snap('đã nhặt 3 món');
await p.click('#xong');
await snap('lấy thiếu', 700);
await p.click('#tiep');
await snap('chọn việc', 700);
const bad = p.locator('.viec[data-step="6"], .viec[data-step="7"], .viec[data-step="9"], .viec[data-step="8"]').first();
if (await bad.count()) {
  await bad.click();
  await snap('sai thứ tự', 500);
}
await cook('pho-bo', 'hoc', [3]);
await p.waitForTimeout(900);
{
  const r = await p.locator('#rot').boundingBox();
  await p.mouse.move(r.x + 40, r.y + 20);
  await p.mouse.down();
  await snap('đang rót', 1700);
  await p.mouse.up();
}
await cook('pho-bo', 'hoc', [4]);
await p.waitForTimeout(700);
await p.click('[data-lua="4"]');
await snap('lửa lớn', 1200);
await p.click('[data-lua="1"]');
await snap('lửa nhỏ', 1000);
await cook('pho-bo', 'hoc', [7]);
await p.waitForTimeout(700);
await val(3);
await p.click('#xong');
await snap('tua nhanh', 1100);
await cook('ca-kho-to', 'hoc', [8]);
await p.waitForTimeout(700);
await p.click('#bat-dau');
await snap('canh 1', 900);
await snap('canh 2', 2500);
await snap('canh quá', 3000);
await cook('rau-muong-xao-toi', 'hoc', [6]);
await p.waitForTimeout(700);
await p.click('#bat-dau');
await snap('rau đang xào', 3600);
await cook('nuoc-mam-cham', 'hoc', [4]);
await p.waitForTimeout(700);
{
  const r = await p.locator('#ban-tay').boundingBox();
  await p.mouse.move(r.x + 60, r.y + 50);
  await p.mouse.down();
  await snap('đang khuấy', 900);
  await p.mouse.up();
}
await snap('làm đúng', 1500);
await cook('bun-cha', 'hoc', [5]);
await p.waitForTimeout(700);
await val(5);
await snap('nặn chả', 600);
await cook('bun-cha', 'hoc', [6]);
await p.waitForTimeout(700);
await p.focus('#ban-tay');
for (let k = 0; k < 5; k++) await p.keyboard.press('Enter');
await snap('nướng', 250);
await cook('goi-cuon', 'hoc', [9]);
await p.waitForTimeout(700);
await p.focus('#ban-tay');
for (let k = 0; k < 8; k++) {
  await p.keyboard.press('Enter');
}
await snap('cuốn', 250);
await cook('ca-phe-trung', 'hoc', [4]);
await p.waitForTimeout(700);
await p.click('#bat-dau');
await snap('đánh trứng', 3000);
const res = (id, edit) =>
  p.evaluate(
    async ([id, edit]) => {
      const { openResult } = await import('/src/ui/result.ts'),
        { Session } = await import('/src/engine/session.ts'),
        { dishById } = await import('/src/data/recipes.ts');
      const d = dishById(id),
        s = new Session(d, 'luyen');
      d.steps.forEach((x, i) =>
        s.finishStep(
          i,
          x.checks.map((c, j) =>
            c.k === 'pick'
              ? { missing: edit && i === 0 ? [c.need[0]] : [], extra: edit && i === 0 ? [c.decoys[0]] : [] }
              : c.k === 'act'
                ? !(edit && i === d.steps.length - 1)
                : c.k === 'cue'
                  ? edit
                    ? 85
                    : 50
                  : edit && i === 2
                    ? (c.bad?.[0] ?? c.target)
                    : c.target,
          ),
        ),
      );
      if (edit) {
        s.events.hints = 2;
        s.events.wrongOrder = 1;
      }
      const sc = s.score(),
        a = comOi.store.dish(id),
        z = comOi.store.record(id, 'luyen', sc);
      openResult(comOi, s, sc, a, z);
    },
    [id, edit],
  );
await res('pho-bo', false);
await snap('100 điểm', 1900);
await res('bun-cha', true);
await snap('bị trừ nhiều', 2200);
await res('banh-xeo', true);
await p.waitForTimeout(400);
await res('banh-xeo', false);
await p.waitForTimeout(300);
await p.evaluate(() => comOi.menu('pho-bo'));
await p.click('.nut.so');
await snap('sổ bếp', 700);
const q = await b.newPage({ viewport: { width: 1600, height: 900 } });
await q.setContent(
  `<style>body{margin:8px;display:grid;grid-template-columns:repeat(${cols},1fr);gap:8px;font:15px sans-serif;background:#222;color:#fff}img{width:100%;display:block}</style>${shots.map(([n, s]) => `<div>${n}<img src="data:image/png;base64,${s}"></div>`).join('')}`,
);
await q.waitForTimeout(400);
await q.screenshot({ path: out, fullPage: true });
await b.close();
