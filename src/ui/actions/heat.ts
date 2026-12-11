// Set the stove to one of five heat levels.
import { HEAT } from '../../data/recipes.ts';
import type { Heat, CheckResult, Step } from '../../data/types.ts';
import { h, icon } from '../dom.ts';
import { buzz } from '../sound.ts';
import type { Kitchen } from './context.ts';

export async function setHeat(kitchen: Kitchen, s: Step, c: Heat, n: number): Promise<CheckResult> {
  const { stage, sound, put, press, ambient, title, offerHowTo, guide } = kitchen;
  let v = -1;
  const ok = h('button', { class: 'nut chinh', id: 'xong', disabled: true }, 'Chốt lửa');
  const btns = HEAT.map((t, i) =>
    h(
      'button',
      {
        class: 'lua',
        'aria-pressed': 'false',
        'data-lua': i,
        style: `--k:${i ? 0.5 + i * 0.16 : 1}`,
        on: {
          click: () => {
            v = i;
            btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
            ok.disabled = false;
            stage.heat(i);
            sound.knob();
            buzz(10);
            ambient(s, i / 4);
          },
        },
      },
      i ? icon('flame', 30) : icon('close', 24),
      h('span', {}, t),
    ),
  );
  put(
    title(s, c, n),
    ...guide(s, c),
    h('div', { class: 'luas', role: 'group', 'aria-label': 'Mức lửa' }, btns),
    h('div', { class: 'hang' }, ok),
  );
  offerHowTo(s);
  await press(ok);
  return v;
}
