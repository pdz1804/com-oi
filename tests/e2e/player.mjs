// Người chơi tự động: chỉ bấm những gì người thật bấm được trên màn hình.
import { chromium } from 'playwright';
export const URL0 = process.env.COM_OI_URL ?? 'http://localhost:5188/';
export const launch = (gpu = true) =>
  chromium.launch({
    channel: 'chrome',
    args: gpu
      ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
      : ['--disable-gpu', '--disable-webgl', '--disable-3d-apis'],
  });
export async function open(b, opt = {}) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', ...opt }),
    p = await c.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  await p.goto(URL0);
  await p.waitForFunction('window.ready', null, { timeout: 60000 });
  p.setDefaultTimeout(20000);
  return p;
}
export const start = async (p, id, mode) => {
  await p.click(`.mon[data-id="${id}"]`);
  await p.click('#vao-bep');
  await p.click(`[data-mode="${mode}"]`);
};
const need = (d, i) => d.steps[i].need ?? d.steps.map((_, k) => k).filter((k) => d.steps[k].g < d.steps[i].g);
/** bad(i, j, check) trả về giá trị cố tình sai, hoặc undefined để làm đúng. stop(i) dừng trước bước i. */
export async function play(p, d, { mode, bad = () => undefined, stop, wrongFirst = false, onCheck } = {}) {
  const done = new Set(p.doneSteps ?? []);
  let tried = !wrongFirst;
  for (;;) {
    await p.waitForFunction(
      () =>
        document.querySelector('.ket-qua') ||
        document.querySelector('.bang')?.dataset.step === 'chon' ||
        document.querySelector('.bang')?.dataset.check ||
        document.querySelector('dialog.nghi'),
      null,
      { timeout: 30000 },
    );
    if (await p.$('.ket-qua, dialog.nghi')) return done;
    const step = await p.getAttribute('.bang', 'data-step');
    if (step === 'chon') {
      const shown = await p.$$eval('.viec:not(:disabled)', (e) => e.map((x) => +x.dataset.step));
      const ok = shown.filter((i) => need(d, i).every((k) => done.has(k))),
        no = shown.filter((i) => !ok.includes(i));
      if (!tried && no.length) {
        tried = true;
        await p.click(`.viec[data-step="${no[0]}"]`);
        await p.waitForSelector(`.viec.sai`);
      }
      await p.click(`.viec[data-step="${ok[0]}"]`);
      await p.waitForFunction(() => document.querySelector('.bang')?.dataset.step !== 'chon');
      continue;
    }
    const i = +step,
      j = +(await p.getAttribute('.bang', 'data-check')),
      c = d.steps[i].checks[j];
    if (stop !== undefined && stop(i)) return done;
    const w = bad(i, j, c);
    await onCheck?.(i, j, c);
    if (c.k === 'pick') {
      for (const n of w ?? c.need) await p.click(`.nhan[data-ten="${n}"]`);
      await p.click('#xong');
    }
    if (c.k === 'num') {
      await p.locator('.thuoc input').evaluate((e, v) => {
        e.value = v === 'ít' ? e.step : String(v);
        e.dispatchEvent(new Event('input'));
      }, w ?? c.target);
      await p.click('#xong');
    }
    if (c.k === 'heat') {
      await p.click(`.lua[data-lua="${w ?? c.target}"]`);
      await p.click('#xong');
    }
    if (c.k === 'cue') {
      await p.click('#bat-dau');
      const t = w ?? 50;
      await p.waitForFunction((t) => +(document.querySelector('.canh')?.dataset.v ?? -1) >= t, t);
      await p.evaluate(() => document.querySelector('#xong').click());
    }
    if (c.k === 'act') {
      if (mode !== 'hoc') await p.click(`.viec[data-cach="${w ?? c.what}"]`);
      if (w === undefined || c.g !== 'probe') await p.focus('#ban-tay');
      for (let k = 0; k < 14 && (await p.$('#ban-tay')) && (await p.getAttribute('.bang', 'data-check')); k++)
        await p.keyboard.press('Enter');
    }
    await p.waitForFunction(
      ([a, b]) =>
        document.querySelector('.ket-qua, dialog.nghi') ||
        document.querySelector('.bang')?.dataset.step !== a ||
        document.querySelector('.bang')?.dataset.check !== b,
      [step, String(j)],
    );
    if (w !== undefined && mode !== 'thi') {
      await p.waitForSelector('#tiep');
      await p.click('#tiep');
    }
    if (j === d.steps[i].checks.length - 1) done.add(i);
  }
}
export const total = async (p) => {
  await p.waitForSelector('.ket-qua');
  await p.waitForTimeout(250);
  return +(await p.textContent('.tong b'));
};
