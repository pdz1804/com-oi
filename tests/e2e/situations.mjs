// Các tình huống dễ hỏng: an toàn, sai thứ tự, gợi ý, mở công thức, lưu dở, bàn phím, tắt WebGL, ngón tay thật.
import { RECIPES, dishById } from '../../src/data/recipes.ts';
import { hazardsOf } from '../../src/engine/scoring.ts';
import { launch, open, play, start, total } from './player.mjs';
let fail = 0;
const only = process.argv[2],
  jobs = [];
/** Gom các tình huống lại rồi chạy ba cái một lúc. `is` ghi kèm tên tình huống để đọc được kết quả xen kẽ. */
const it = (name, opt, f, gpu = true) => {
  if (!only || name.includes(only)) jobs.push({ name, opt, f, gpu });
};
async function run({ name, opt, f, gpu }) {
  const out = [],
    is = (n, a, b) => {
      const ok = JSON.stringify(a) === JSON.stringify(b);
      if (!ok) fail++;
      out.push(
        `${ok ? 'ĐẠT ' : 'HỎNG'} ${name}: ${n}${ok ? '' : ` được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`}`,
      );
    };
  const b = await launch(gpu),
    p = await open(b, opt);
  try {
    await f(p, is);
    is('không lỗi trang', p.errors, []);
  } catch (e) {
    fail++;
    out.push(`HỎNG ${name}: ${e.message.split('\n').slice(0, 3).join(' ')} ${p.errors.join(' | ')}`);
    await p.screenshot({ path: `${process.env.TEMP}/hong-${name.replace(/\W+/g, '-')}.png` }).catch(() => {});
  }
  await b.close();
  console.log(out.join('\n'));
}
const lines = (p) => p.$$eval('.tru-diem .mat', (e) => e.map((x) => x.textContent));

for (const d of RECIPES)
  for (const z of d.hazards)
    it(`an toàn ${d.id} ${z.ids.join('+')}`, {}, async (p, is) => {
      await start(p, d.id, 'thi');
      await play(p, d, {
        mode: 'thi',
        bad: (i, j, c) => (!z.ids.includes(c.id) ? undefined : c.k === 'act' ? c.alts[0] : c.k === 'cue' ? 3 : 'ít'),
      });
      const t = await total(p);
      is('điểm bị chặn ở 59', t <= 59, true);
      is('tên kết quả', await p.textContent('.phieu h1'), 'Chưa an toàn');
    });
const R = dishById('nuoc-mam-cham'),
  P = dishById('pho-bo');
it('sai thứ tự', {}, async (p, is) => {
  await start(p, 'pho-bo', 'luyen');
  await play(p, P, { mode: 'luyen', wrongFirst: true });
  is('trừ 5', await total(p), 95);
  is('dòng trừ', await lines(p), ['−5']);
});
it('gợi ý', {}, async (p, is) => {
  await start(p, R.id, 'luyen');
  let n = 0;
  await play(p, R, {
    mode: 'luyen',
    onCheck: async (_i, _j, c) => {
      if (c.k === 'num' && n++ === 0) {
        await p.click('.nau > .dau-trang .nho');
        await p.waitForSelector('.chi-dan');
      }
    },
  });
  is('trừ 2', await total(p), 98);
});
it('mở công thức', {}, async (p, is) => {
  await start(p, R.id, 'thi');
  let n = 0;
  await play(p, R, {
    mode: 'thi',
    onCheck: async (_i, _j, c) => {
      if (c.k === 'num' && n++ === 0) {
        await p.click('.nau > .dau-trang .nho');
        await p.click('.cong-thuc .dong');
      }
    },
  });
  is('trừ 5', await total(p), 95);
  is('chưa lên Đã thuộc', (await p.textContent('.len .the')) !== 'Đã thuộc', true);
});
it('lấy thiếu và thừa', {}, async (p, is) => {
  await start(p, R.id, 'luyen');
  await play(p, R, {
    mode: 'luyen',
    bad: (i, j, c) => (c.k === 'pick' ? [...c.need.slice(1), c.decoys[0]] : undefined),
  });
  is('trừ 8', await total(p), 92);
});
it('lưu dở', {}, async (p, is) => {
  await start(p, P.id, 'luyen');
  const done = await play(p, P, {
    mode: 'luyen',
    stop: (i) => i === 3,
    bad: (i, j, c) => (i === 0 ? c.need.slice(1) : undefined),
  });
  await p.reload();
  await p.waitForFunction('window.ready');
  await p.click('.nut.tiep');
  p.doneSteps = [...done];
  await play(p, P, { mode: 'luyen' });
  is('giữ điểm đã trừ trước khi tải lại', await total(p), 96);
  await p.click('#ve');
  is('hết ván dở', await p.locator('.nut.tiep').isVisible(), false);
  await p.click('.nut.so');
  is('sổ bếp ghi 1 ván', (await p.textContent('.ds li:first-child .tt .nho')).startsWith('1 ván'), true);
  await p.keyboard.press('Escape');
});
it('Học làm lại', {}, async (p, is) => {
  await start(p, R.id, 'hoc');
  await p.waitForSelector('#xong');
  await p.click(`.nhan[data-ten="${R.steps[0].checks[0].need[0]}"]`);
  await p.click('#xong');
  await p.click('#lam-lai');
  await play(p, R, { mode: 'hoc' });
  is('làm lại không mất điểm', await total(p), 100);
});
it('tập bước sai', {}, async (p, is) => {
  await start(p, R.id, 'luyen');
  await play(p, R, { mode: 'luyen', bad: (i, j, c) => (i === 3 && c.k === 'num' ? c.bad[1] : undefined) });
  await p.waitForSelector('#tap-lai');
  await p.click('#tap-lai');
  await play(p, R, { mode: 'hoc' });
  is('xong phần tập', await p.locator('dialog.nghi h2').textContent(), 'Tập xong rồi');
  await p.click('dialog.nghi .chinh');
  await p.waitForSelector('.thuc-don');
});
it('thoát giữa chừng', {}, async (p, is) => {
  await start(p, 'banh-xeo', 'hoc');
  await p.waitForSelector('#xong');
  await p.click('.nau [aria-label="Nghỉ tay"]');
  await p.click('dialog.nghi .vien');
  await p.waitForSelector('.thuc-don');
  await p.waitForTimeout(500);
  await start(p, R.id, 'hoc');
  await p.waitForSelector('.nhan-mon .nhan');
  is(
    'chỉ có đồ của món mới',
    await p.locator('.nhan-mon .nhan').count(),
    R.steps[0].checks[0].need.length + R.steps[0].checks[0].decoys.length,
  );
});
it('ngón tay thật', { reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } }, async (p, is) => {
  await start(p, R.id, 'hoc');
  await p.waitForSelector('.nhan-mon .nhan');
  await p.waitForTimeout(900);
  const names = R.steps[0].checks[0].need;
  for (const n of names) {
    const b = await p.locator(`.nhan[data-ten="${n}"]`).boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y - 22);
  }
  is('chạm thẳng vào món 3D', await p.locator('.nhan[aria-pressed="true"]').count(), names.length);
  await p.click('#xong');
  await p.waitForSelector('#rot');
  const r = await p.locator('#rot').boundingBox();
  await p.mouse.move(r.x + 20, r.y + 20);
  await p.mouse.down();
  await p.waitForTimeout(1500);
  await p.mouse.up();
  const v = +(await p.inputValue('.thuoc input'));
  is('giữ để rót có đong lên', v > 0.5, true);
  await p.waitForTimeout(400);
  is('nhả tay là dừng', +(await p.inputValue('.thuoc input')), v);
});
it('chỉ dùng bàn phím', {}, async (p, is) => {
  const tab = async (sel) => {
    for (let k = 0; k < 80; k++) {
      if (await p.evaluate((s) => document.activeElement?.matches(s), sel)) return;
      await p.keyboard.press('Tab');
    }
    throw new Error('không tới được ' + sel);
  };
  await tab('.mon[data-id="nuoc-mam-cham"]');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Shift+Tab');
  await tab('#vao-bep');
  await p.keyboard.press('Enter');
  await tab('[data-mode="hoc"]');
  await p.keyboard.press('Enter');
  await p.waitForSelector('.nhan-mon .nhan');
  for (const n of R.steps[0].checks[0].need) {
    await tab(`.nhan[data-ten="${n}"]`);
    await p.keyboard.press('Space');
  }
  await tab('#xong');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#rot');
  await tab('.thuoc input');
  for (let k = 0; k < 3; k++) await p.keyboard.press('ArrowRight');
  is('mũi tên đong được', +(await p.inputValue('.thuoc input')) > 0, true);
});
it(
  'không có WebGL',
  {},
  async (p, is) => {
    is(
      'nhận ra máy không có 3D',
      await p.evaluate(() => document.documentElement.classList.contains('khong-3d')),
      true,
    );
    await p.screenshot({ path: `${process.env.TEMP}/khong-3d.png` });
    await start(p, R.id, 'thi');
    await p.waitForSelector('.nhan');
    await p.screenshot({ path: `${process.env.TEMP}/khong-3d-2.png` });
    await play(p, R, { mode: 'thi' });
    is('vẫn nấu được 100', await total(p), 100);
    p.errors = p.errors.filter((e) => !/WebGL/.test(e));
  },
  false,
);
for (const [w, h] of [
  [360, 640],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1280, 720],
  [1920, 1080],
])
  it(`khổ màn ${w}x${h}`, { viewport: { width: w, height: h } }, async (p, is) => {
    const fit = () =>
      p.evaluate(() => {
        const r = [];
        for (const e of document.querySelectorAll('button, h1, h2, output, .the')) {
          if (e.closest('.dai, .loc, .phieu, dialog') || getComputedStyle(e).visibility === 'hidden') continue;
          const b = e.getBoundingClientRect();
          if (b.width && (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1))
            r.push((e.textContent || e.className).slice(0, 30));
        }
        return r;
      });
    for (const d of RECIPES) {
      await p.evaluate((i) => comOi.menu(i), d.id);
      await p.waitForTimeout(120);
      const o = await fit();
      if (o.length) is(`thực đơn ${d.id}`, o, []);
    }
    await start(p, 'banh-xeo', 'luyen');
    const d = dishById('banh-xeo');
    const out = new Set();
    await play(p, d, { mode: 'luyen', onCheck: async () => (await fit()).forEach((x) => out.add(x)) });
    is('không gì tràn khỏi màn', [...out], []);
  });
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let j; (j = jobs.shift());) await run(j);
  }),
);
console.log(fail ? `${fail} chỗ hỏng` : 'Tất cả tình huống đạt');
process.exit(fail ? 1 : 0);
