// Do the work by hand: choose the right method, then stir, chop, wash, flip, roll, drop, pour, spread, dry or probe.
import type { Act, CheckResult, Step } from '../../data/types.ts';
import { h } from '../dom.ts';
import { buzz } from '../sound.ts';
import { leaving, shuffle, type Kitchen } from './context.ts';

export async function workByHand(kitchen: Kitchen, s: Step, c: Act, n: number): Promise<CheckResult> {
  const { stage, sound, learn, exam, signal, panel, put, focus, notify, setHint, title } = kitchen;
  let right = true;
  if (!learn) {
    const opts = shuffle([c.what, ...c.alts]);
    setHint(
      exam
        ? null
        : () => {
            panel
              .querySelectorAll<HTMLElement>('.viec')
              .forEach((b) => b.dataset.cach === c.what && b.classList.add('goi-y'));
            notify('Cách đúng đang sáng lên, trừ 2 điểm', 'vua', 2200);
          },
    );
    right = await new Promise<boolean>((ok, no) => {
      signal.addEventListener('abort', () => no(leaving()), { once: true });
      put(
        h('div', { class: 'dau' }, h('h2', {}, s.label), h('small', {}, 'Bạn làm cách nào?')),
        h(
          'div',
          { class: 'viecs' },
          opts.map((o) =>
            h(
              'button',
              {
                class: 'viec',
                'data-cach': o,
                on: {
                  click: () => {
                    sound.tap();
                    ok(o === c.what);
                  },
                },
              },
              h('b', {}, o),
            ),
          ),
        ),
      );
      focus(panel);
    });
  }
  setHint(null);
  if (!right && c.g === 'probe') return false; // chose not to measure, so there is nothing to insert
  stage.openTool(c.g);
  const PAD: Record<Act['g'], string> = {
    stir: 'Xoay ngón tay để khuấy',
    chop: 'Chạm liên tục',
    wash: 'Vuốt qua lại để rửa',
    flip: 'Vuốt lên để lật',
    roll: 'Vuốt lên để cuốn',
    drop: 'Chạm để thả vào',
    pour: 'Giữ để rót',
    probe: 'Giữ để cắm nhiệt kế',
    spread: 'Vuốt qua lại để phết',
    dry: 'Vuốt qua lại để thấm khô',
  };
  let p = 0,
    holding = false,
    lx = 0,
    ly = 0,
    idle = 0;
  const bar = h('i'),
    pad = h('button', { class: 'ban-tay', id: 'ban-tay' }, bar, h('span', {}, PAD[c.g]));
  put(
    title(s, c, n),
    learn &&
      h(
        'p',
        { class: 'chi-dan' },
        h('b', {}, `${c.what}. `),
        `Đừng ${c.alts[0]!.charAt(0).toLowerCase()}${c.alts[0]!.slice(1)}. `,
        s.why,
      ),
    pad,
  );
  focus(pad);
  const add = (x: number) => {
    const q = Math.min(1, p + x);
    if (Math.floor(q * 6) > Math.floor(p * 6)) {
      if (c.g === 'chop') sound.chop();
      else if (c.g === 'drop') sound.drop();
      else sound.tick();
      buzz(8);
    }
    p = q;
    bar.style.transform = `scaleX(${p})`;
    idle = 0.25;
    stage.gesture(p, true);
  };
  pad.addEventListener('pointerdown', (e) => {
    holding = true;
    lx = e.clientX;
    ly = e.clientY;
    pad.setPointerCapture(e.pointerId);
    add(c.g === 'chop' || c.g === 'drop' ? 0.17 : 0.03);
  });
  pad.addEventListener('pointermove', (e) => {
    if (!holding) return;
    add(Math.hypot(e.clientX - lx, e.clientY - ly) / 1500);
    lx = e.clientX;
    ly = e.clientY;
  });
  for (const e of ['pointerup', 'pointercancel'])
    pad.addEventListener(e, () => {
      holding = false;
    });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  pad.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      add(0.1);
    }
  });
  pad.addEventListener('click', (e) => {
    if (e.detail === 0) add(0.2);
  }); // screen readers only send click
  if (c.g === 'wash' || c.g === 'pour') sound.loop('pour', 0.8);
  await new Promise<void>((ok, no) => {
    let last = performance.now();
    const f = (t: number) => {
      if (signal.aborted) return no(leaving());
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (holding) add(dt * 0.42);
      else {
        idle -= dt;
        if (idle < 0) stage.gesture(p, false);
      }
      if (p > 0.999) return ok();
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  sound.loop('pour', 0);
  stage.gesture(1, false);
  return right;
}
