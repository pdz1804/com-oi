// Measure an amount by pouring, scooping or counting, or set a time and watch it pass.
import type { Num, CheckResult, Step } from '../../data/types.ts';
import { h } from '../dom.ts';
import { isTime, maxOf, num, snap, stepOf, unitName } from '../format.ts';
import { buzz } from '../sound.ts';
import { leaving, type Kitchen } from './context.ts';

export async function measure(kitchen: Kitchen, s: Step, c: Num, n: number): Promise<CheckResult> {
  const { stage, sound, learn, signal, put, press, setHint, paused, ambient, title, offerHowTo, guide } = kitchen;
  const st = stepOf(c),
    max = maxOf(c),
    timed = isTime(c.unit);
  let v = 0,
    raw = 0,
    holding = false,
    rafId = 0;
  const big = h('output', { class: 'so-lon' }),
    range = h('input', {
      type: 'range',
      min: 0,
      max,
      step: st,
      value: 0,
      'aria-label': `${c.what}, ${unitName(c.unit)}`,
    }),
    ok = h('button', { class: 'nut chinh', id: 'xong' }, timed ? 'Bắt đầu' : 'Đủ rồi');
  const track = h(
    'div',
    { class: 'thuoc' },
    learn &&
      h('i', {
        class: 'vung',
        style: `left:${(c.ok[0] / max) * 100}%;width:${Math.max(2.5, ((c.ok[1] - c.ok[0]) / max) * 100)}%`,
      }),
    range,
  );
  const draw = () => {
    big.replaceChildren(h('b', {}, num(v, c.unit)), ` ${unitName(c.unit)}`);
    range.value = String(v);
    range.style.setProperty('--p', `${(v / max) * 100}%`);
    range.setAttribute('aria-valuetext', `${num(v, c.unit)} ${unitName(c.unit)}`);
    ok.disabled = v === 0;
  };
  const set = (x: number, pouring = false) => {
    const y = Math.min(max, Math.max(0, snap(x, st)));
    if (y !== v) {
      v = y;
      if (timed || !pouring) sound.tick();
      buzz(4);
      draw();
    }
    if (!timed) stage.measure(c, v / c.target, pouring);
  };
  const nudge = (k: number) => {
    raw = v + k * st;
    set(raw);
  };
  const minus = h('button', { class: 'nut tron', 'aria-label': 'Bớt', on: { click: () => nudge(-1) } }, '−'),
    plus = h('button', { class: 'nut tron', 'aria-label': 'Thêm', on: { click: () => nudge(1) } }, '+');
  const verb = ['quả', 'tép', 'cánh', 'cái'].includes(c.unit)
      ? 'Thêm một'
      : c.unit === 'cm'
        ? /viên/i.test(c.what)
          ? 'Giữ để nặn'
          : 'Giữ để chỉnh cỡ'
        : /^(thịt|đồ chua)/i.test(c.what)
          ? 'Giữ để gắp'
          : /^mắm /i.test(c.what) || (['g', 'mc', 'mcf'].includes(c.unit) && !/nước|dầu|sữa|me|tương/i.test(c.what))
            ? 'Giữ để múc'
            : 'Giữ để rót',
    count = verb === 'Thêm một';
  const pour = h('button', { class: 'nut rot', id: 'rot' }, verb);
  let last = 0;
  const loop = (t: number) => {
    if (!holding) return;
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    raw += (max / 5.2) * dt;
    set(raw, true);
    rafId = requestAnimationFrame(loop);
  };
  const down = (e?: Event) => {
    e?.preventDefault();
    if (holding) return;
    if (count) {
      nudge(1);
      stage.measure(c, v / c.target, true);
      setTimeout(() => stage.measure(c, v / c.target, false), 260);
      sound.drop();
      return;
    }
    holding = true;
    raw = v;
    last = performance.now();
    pour.classList.add('giu');
    sound.loop('pour', verb === 'Giữ để rót' ? 1 : 0.35);
    rafId = requestAnimationFrame(loop);
  };
  const up = () => {
    if (!holding) return;
    holding = false;
    cancelAnimationFrame(rafId);
    pour.classList.remove('giu');
    sound.loop('pour', 0);
    stage.measure(c, v / c.target, false);
  };
  pour.addEventListener('pointerdown', (e) => {
    down(e);
    pour.setPointerCapture(e.pointerId);
  });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) pour.addEventListener(e, up);
  addEventListener('pointerup', up, { signal });
  pour.addEventListener('contextmenu', (e) => e.preventDefault());
  pour.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(e);
  });
  pour.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') up();
  });
  range.addEventListener('input', () => {
    raw = Number(range.value);
    set(raw);
  });
  put(
    title(s, c, n),
    ...guide(s, c),
    h('div', { class: 'dong-ho' }, minus, big, plus),
    track,
    h('div', { class: 'hang' }, !timed && pour, ok),
  );
  draw();
  offerHowTo(s);
  if (!timed) stage.measure(c, 0, false);
  signal.addEventListener('abort', up, { once: true });
  addEventListener('blur', up, { signal });
  try {
    await press(ok);
  } finally {
    up();
  }
  if (timed) {
    // fast-forward; the clock still shows real minutes
    setHint(null);
    const dur = stage.calm ? 900 : 2300;
    let elapsed = 0,
      was = performance.now();
    put(title(s, c, n), h('div', { class: 'dong-ho chay' }, big), h('p', { class: 'loi-nhac' }, 'Đang tua nhanh…'));
    ambient(s, 0.7);
    await new Promise<void>((done, no) => {
      let lastTick = 0;
      const f = () => {
        if (signal.aborted) {
          no(leaving());
          return;
        }
        const now = performance.now();
        if (!paused()) elapsed += now - was;
        was = now;
        const p = Math.min(1, elapsed / dur),
          x = v * p;
        big.replaceChildren(h('b', {}, num(snap(x, st), c.unit)), ` ${unitName(c.unit)}`);
        stage.time(v, c.target, p);
        if (p - lastTick > 0.08) {
          lastTick = p;
          sound.tick();
        }
        if (p < 1) requestAnimationFrame(f);
        else done();
      };
      f();
    });
    sound.bell();
  }
  return v;
}
