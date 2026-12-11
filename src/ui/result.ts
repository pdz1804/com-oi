// Score sheet: the finished dish and a receipt with every deduction.
import { STATE_NAME, type Score } from '../engine/scoring.ts';
import { Session } from '../engine/session.ts';
import type { DishProgress } from '../engine/store.ts';
import { followFrame, type App } from './app.ts';
import { openCook } from './cook.ts';
import { h, stars } from './dom.ts';
import { explain } from './format.ts';
import { chooseMode, MODES } from './menu.ts';

export function openResult(app: App, run: Session, sc: Score, before: DishProgress, after: DishProgress) {
  const { stage, sound } = app,
    d = run.dish,
    frame = h('div', { class: 'khung' }),
    big = h('b', {}, '0');
  const word = !sc.safe
    ? 'Chưa an toàn'
    : sc.total >= 90
      ? 'Ngon như tiệm!'
      : sc.total >= 75
        ? 'Ngon lắm rồi'
        : sc.total >= 60
          ? 'Ăn được rồi'
          : 'Nấu lại nhé';
  const wrong = [...new Set(sc.lines.flatMap((l) => (l.type === 'step' ? [l.step!] : [])))].sort((a, b) => a - b),
    up = after.state !== before.state;
  const tip =
    after.state === 'da-thuoc'
      ? 'Bạn đã thuộc món này.'
      : run.mode === 'hoc'
        ? 'Tiếp theo: thử chế độ Luyện, tự nhớ các bước.'
        : run.mode === 'luyen'
          ? sc.total >= 75
            ? 'Tiếp theo: thử chế độ Thi.'
            : 'Từ 75 điểm ở chế độ Luyện là Nấu được.'
          : sc.total >= 80 && sc.safe
            ? 'Muốn lên Đã thuộc: không mở công thức, không sai thứ tự và làm tốt bước cốt lõi.'
            : 'Từ 80 điểm ở chế độ Thi là Đã thuộc.';
  const el = h(
    'main',
    { class: 'ket-qua', style: `--bg:${d.bg};--ink:${d.ink}` },
    frame,
    h(
      'section',
      { class: 'phieu' },
      h(
        'header',
        {},
        h('div', {}, h('h1', {}, word), h('p', {}, `${d.name}, chế độ ${MODES[run.mode].name}`)),
        h(
          'div',
          { class: 'tong', role: 'img', 'aria-label': `${sc.total} trên 100 điểm` },
          big,
          h('span', {}, '/100'),
          stars(sc.stars, 26),
        ),
      ),
      h(
        'div',
        { class: `len${up ? ' moi' : ''}` },
        h('span', { class: `the ${after.state}` }, STATE_NAME[after.state]),
        h('p', {}, up ? `Lên hạng từ ${STATE_NAME[before.state]}. ` : '', tip),
      ),
      sc.lines.length
        ? h(
            'ul',
            { class: 'tru-diem' },
            sc.lines
              .filter((l) => l.lost)
              .map((l) => {
                const x = explain(d, l);
                return h(
                  'li',
                  { class: l.type },
                  h('b', { class: 'mat' }, l.lost > 0 ? `−${l.lost}` : `+${-l.lost}`),
                  h(
                    'div',
                    {},
                    h('b', {}, x.title),
                    h('p', {}, h('span', {}, `Bạn: ${x.got}`), h('span', {}, `Đúng: ${x.want}`)),
                    h('p', { class: 'visao' }, x.why),
                  ),
                );
              }),
          )
        : h('p', { class: 'sach' }, 'Không bị trừ điểm nào.'),
      h(
        'div',
        { class: 'cap' },
        h('button', { class: 'nut chinh', id: 'nau-lai', on: { click: () => chooseMode(app, d) } }, 'Nấu lại'),
        wrong.length > 0 &&
          h(
            'button',
            { class: 'nut vien', id: 'tap-lai', on: { click: () => openCook(app, new Session(d, 'luyen', wrong)) } },
            `Tập ${wrong.length} bước sai`,
          ),
        h('button', { class: 'nut vien', id: 've', on: { click: () => app.menu(d.id) } }, 'Thực đơn'),
      ),
      h('footer', {}, 'Phu Nguyen — HCMC, VN'),
    ),
  );
  document.documentElement.style.background = d.bg;
  app.show(el, () => off());
  const off = followFrame(app, frame);
  if (!stage.ok) frame.style.backgroundImage = `url(mon/${d.id}.webp)`;
  stage.menu(d.id, d.bg, [], 0, { w: 3.2, h: 2.5, el: 0.62 });
  const t0 = performance.now(),
    dur = stage.calm ? 1 : 1300,
    tick = () => {
      const p = Math.min(1, (performance.now() - t0) / dur);
      big.textContent = String(Math.round(sc.total * (1 - (1 - p) ** 3)));
      if (p < 1 && el.isConnected) requestAnimationFrame(tick);
    };
  tick();
  if (sc.stars >= 1) {
    sound.win();
    setTimeout(() => el.isConnected && stage.burst('win'), 350);
  } else sound.meh();
}
