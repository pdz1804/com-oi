// Kitchen log: progress per dish, the last 10 games, the steps that go wrong most often.
import { RECIPES } from '../data/recipes.ts';
import { STATE_NAME, STATES } from '../engine/scoring.ts';
import { Session } from '../engine/session.ts';
import type { DishProgress } from '../engine/store.ts';
import type { App } from './app.ts';
import { openCook } from './cook.ts';
import { h, sheet, stars, thumb } from './dom.ts';
import { MODES } from './menu.ts';

/** Score bars of recent games. Colour shows the mode, the line marks the pass score of 60. */
const bars = (p: DishProgress) =>
  h(
    'div',
    {
      class: 'cot',
      role: 'img',
      'aria-label': p.last.length
        ? `Các ván gần nhất: ${p.last.map(([m, v]) => `${MODES[m].name} ${v}`).join(', ')}`
        : 'Chưa có ván nào',
    },
    p.last.map(([m, v]) => h('i', { class: m, style: `height:${Math.max(4, v)}%`, title: `${MODES[m].name}: ${v}` })),
  );

export function openProgress(app: App) {
  const { store } = app,
    n = (s: keyof typeof STATES) => RECIPES.filter((d) => store.dish(d.id).state === s).length,
    pct = store.percent(RECIPES.map((d) => d.id));
  sheet('so-bep', (close) => [
    h('h2', {}, 'Sổ bếp của bạn'),
    h(
      'div',
      { class: 'tong-ket' },
      h('div', { class: 'noi', style: `--p:${pct}%` }, h('b', {}, `${pct}%`)),
      h(
        'div',
        {},
        h(
          'p',
          { class: 'cau' },
          n('da-thuoc') === RECIPES.length
            ? 'Bạn đã thuộc cả thực đơn.'
            : `Đã thuộc ${n('da-thuoc')} trên ${RECIPES.length} món.`,
        ),
        h(
          'ul',
          { class: 'chu-thich' },
          (Object.keys(STATES) as (keyof typeof STATES)[])
            .reverse()
            .map((s) => h('li', {}, h('span', { class: `the ${s}` }, STATE_NAME[s]), h('b', {}, n(s)))),
        ),
      ),
    ),
    h(
      'p',
      { class: 'nho mau' },
      h('i', { class: 'hoc' }),
      'Học',
      h('i', { class: 'luyen' }),
      'Luyện',
      h('i', { class: 'thi' }),
      'Thi',
      h('span', {}, 'Cột: điểm 10 ván gần nhất'),
    ),
    h(
      'ul',
      { class: 'ds' },
      RECIPES.map((d) => {
        const p = store.dish(d.id),
          worst = Object.entries(p.missed)
            .filter(([k, v]) => v > 0 && d.steps[+k])
            .sort((a, b) => b[1] - a[1])[0];
        return h(
          'li',
          { style: `--c:${d.bg}` },
          h(
            'button',
            {
              class: 'mo',
              'aria-label': `Mở món ${d.name}`,
              on: {
                click: () => {
                  close();
                  app.menu(d.id);
                },
              },
            },
            thumb(d.id),
          ),
          h(
            'div',
            { class: 'tt' },
            h('b', {}, d.name),
            h(
              'div',
              {},
              h('span', { class: `the ${p.state}` }, STATE_NAME[p.state]),
              p.stars > 0 && stars(p.stars, 16),
            ),
            h(
              'p',
              { class: 'nho' },
              p.plays
                ? `${p.plays} ván${p.best.luyen !== undefined ? `, Luyện cao nhất ${p.best.luyen}` : ''}${p.best.thi !== undefined ? `, Thi cao nhất ${p.best.thi}` : ''}`
                : 'Chưa nấu lần nào',
            ),
          ),
          bars(p),
          worst
            ? h(
                'button',
                {
                  class: 'nut nho tap',
                  on: {
                    click: () => {
                      close();
                      openCook(app, new Session(d, 'luyen', [+worst[0]]));
                    },
                  },
                },
                `Tập: ${d.steps[+worst[0]]!.label}`,
              )
            : null,
        );
      }),
    ),
    h(
      'p',
      { class: 'nho' },
      store.sync === 'cloud'
        ? 'Tiến độ được đồng bộ theo tài khoản của bạn, mở máy khác vẫn còn.'
        : store.sync === 'local'
          ? 'Tiến độ chỉ lưu trên trình duyệt này.'
          : 'Trình duyệt đang chặn lưu trữ nên tiến độ sẽ mất khi đóng trang.',
    ),
    h('footer', {}, 'Phu Nguyen — HCMC, VN'),
  ]);
}
