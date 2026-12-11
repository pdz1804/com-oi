// Watch the food change and stop at the right moment.
import type { Cue, CheckResult, Step } from '../../data/types.ts';
import { h } from '../dom.ts';
import { lookOf } from '../format.ts';
import { leaving, type Kitchen } from './context.ts';

export async function watchCue(kitchen: Kitchen, s: Step, c: Cue, n: number): Promise<CheckResult> {
  const { stage, sound, learn, signal, put, press, focus, paused, ambient, title, offerHowTo, guide } = kitchen;
  const start = h('button', { class: 'nut chinh', id: 'bat-dau' }, 'Bắt đầu'),
    look = h('output', { class: 'nhin' }),
    looks = h(
      'ol',
      { class: 'ba-muc' },
      c.looks.filter((x): x is string => !!x).map((x, i) => h('li', { class: learn && i === 1 ? 'dung' : '' }, x)),
    ),
    wrap = h('div', { class: 'canh' });
  put(
    title(s, c, n),
    ...guide(s, c),
    learn && looks,
    h('p', { class: 'loi-nhac' }, 'Nhìn vào bếp, thấy vừa thì bấm dừng.'),
    h('div', { class: 'hang' }, start),
  );
  offerHowTo(s);
  stage.cue(0);
  await press(start);
  const stop = h('button', { class: 'nut chinh to', id: 'xong' }, 'Được rồi!');
  wrap.append(look);
  put(title(s, c, n), learn && looks, wrap, h('div', { class: 'hang' }, stop));
  focus(stop);
  ambient(s, 0.7);
  let v = 0,
    done = false;
  const dur = c.looks[2] ? 8200 : 5600;
  let shown = '',
    elapsed = 0,
    was = performance.now();
  const pressed = press(stop).then(() => {
    done = true;
  });
  const finished = new Promise<void>((ok, no) => {
    const f = () => {
      if (signal.aborted) return no(leaving());
      if (done) return ok();
      const now = performance.now();
      if (!paused()) elapsed += now - was;
      was = now;
      v = Math.min(100, (elapsed / dur) * 100);
      wrap.dataset.v = v.toFixed(0);
      stage.cue(v);
      const l = lookOf(c, v);
      if (l !== shown) {
        shown = l;
        look.textContent = l;
        const i = c.looks.indexOf(l);
        [...looks.children].forEach((li, k) => li.classList.toggle('nay', k === i));
        sound.tick();
      }
      if (v >= 100 && c.looks[2]) return ok();
      requestAnimationFrame(f);
    };
    f();
  });
  await Promise.race([finished, pressed]);
  done = true;
  pressed.catch(() => {});
  finished.catch(() => {});
  return Math.round(v);
}
