// Take the right ingredients from a tray that also holds wrong ones.
import type { Pick, CheckResult, Step } from '../../data/types.ts';
import { h } from '../dom.ts';
import { buzz } from '../sound.ts';
import { shuffle, type Kitchen } from './context.ts';

export function pickIngredients(kitchen: Kitchen, s: Step, c: Pick): Promise<CheckResult> {
  const { stage, sound, learn, exam, panel, tags, put, press, notify, setHint, onTrayTap, title } = kitchen;
  const names = shuffle([...c.need, ...c.decoys]),
    on = new Set<string>();
  stage.tray(names);
  tags.replaceChildren();
  const count = h('output', {}),
    ok = h('button', { class: 'nut chinh', id: 'xong' }, 'Lấy xong rồi');
  const btns = new Map<string, HTMLButtonElement>();
  const toggle = (n: string) => {
    const v = !on.has(n);
    if (v) on.add(n);
    else on.delete(n);
    stage.trayToggle(n, v);
    btns.get(n)!.setAttribute('aria-pressed', String(v));
    if (v) sound.drop();
    else sound.tap();
    buzz(8);
    draw();
  };
  onTrayTap(toggle);
  const draw = () => {
    count.textContent = `Đã lấy ${on.size} món`;
    ok.disabled = on.size === 0;
  };
  for (const n of names)
    btns.set(
      n,
      h(
        'button',
        {
          class: `nhan${learn && c.need.includes(n) ? ' can' : ''}`,
          'aria-pressed': 'false',
          'data-ten': n,
          on: { click: () => toggle(n) },
        },
        n,
      ),
    );
  const place = () =>
    stage.trayItems.forEach((t) => {
      const p = stage.trayLabel(t),
        b = btns.get(t.name)!;
      b.style.transform = `translate(-50%,-50%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
    });
  if (stage.ok) {
    tags.append(...btns.values());
    stage.onTick = place;
  } else panel.classList.add('phang');
  put(
    title(s, c, 0),
    learn
      ? h('p', { class: 'chi-dan' }, 'Lấy những món có viền vàng. ', s.why)
      : h('p', { class: 'loi-nhac' }, 'Nhặt đúng những gì công thức cần. Trên bàn có món không thuộc công thức.'),
    !stage.ok && h('div', { class: 'phang-ds' }, [...btns.values()]),
    h('div', { class: 'hang' }, count, ok),
  );
  draw();
  setHint(
    learn || exam
      ? null
      : () => {
          btns.forEach((b, n) => b.classList.toggle('can', c.need.includes(n)));
          notify('Món cần lấy có viền vàng, trừ 2 điểm', 'vua', 2200);
        },
  );
  return press(ok).then(() => {
    onTrayTap(null);
    stage.onTick = null;
    tags.replaceChildren();
    return { missing: c.need.filter((n) => !on.has(n)), extra: [...on].filter((n) => !c.need.includes(n)) };
  });
}
