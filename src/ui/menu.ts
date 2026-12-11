// Thực đơn: món đang xoay ở giữa, dải món ở dưới, chọn chế độ rồi vào bếp.
import { RECIPES, dishById } from '../data/recipes.ts';
import type { Cat, Dish, Mode } from '../data/types.ts';
import { STATE_NAME } from '../engine/scoring.ts';
import { Session } from '../engine/session.ts';
import { followFrame, type App } from './app.ts';
import { openCook } from './cook.ts';
import { h, icon, sheet, stars, thumb } from './dom.ts';
import { minutes } from './format.ts';
import { openProgress } from './progress.ts';
import { openRecipe } from './recipe-sheet.ts';

export const MODES: Record<Mode, { name: string; line: string; detail: string }> = {
  hoc: {
    name: 'Học',
    line: 'Làm theo từng bước',
    detail: 'Có chỉ dẫn và lý do. Sai thì làm lại ngay. Không ghi kỷ lục.',
  },
  luyen: { name: 'Luyện', line: 'Tự nhớ, có gợi ý', detail: 'Mỗi gợi ý trừ 2 điểm. Sai được giải thích ngay.' },
  thi: { name: 'Thi', line: 'Nấu không nhìn công thức', detail: 'Mở công thức trừ 5 điểm. Từ 80 điểm là Đã thuộc.' },
};
const FLOATS = (d: Dish) => {
  const c = d.steps[0]!.checks[0]!;
  return c.k === 'pick' ? c.need.filter((n) => !['Nước mắm', 'Đường', 'Muối'].includes(n)).slice(0, 7) : [];
};
let current = RECIPES[0]!.id,
  filter: Cat | 'all' = 'all';

export function openMenu(app: App, id?: string) {
  const { store, stage, sound } = app;
  if (id) current = id;
  const list = () => RECIPES.filter((d) => filter === 'all' || d.cat === filter);
  const name = h('h1', {}),
    tag = h('p', { class: 'loi' }),
    chef = h('p', { class: 'bep' }),
    meta = h('ul', { class: 'meta' }),
    state = h('div', { class: 'trang-thai' }),
    frame = h('div', { class: 'khung', role: 'img' });
  const strip = h('div', { class: 'dai', role: 'list' }),
    chips = h('div', { class: 'loc', role: 'group', 'aria-label': 'Lọc món' });
  const pct = h('b', {}),
    soundBtn = h('button', {
      class: 'nut tron',
      on: {
        click: () => {
          const on = !store.file.opts.sound;
          store.setOpt('sound', on);
          sound.set(on);
          drawSound();
        },
      },
    });
  const drawSound = () => {
    soundBtn.replaceChildren(icon(store.file.opts.sound ? 'sound' : 'mute'));
    soundBtn.setAttribute('aria-label', store.file.opts.sound ? 'Tắt âm thanh' : 'Bật âm thanh');
  };
  const resume = h('button', {
    class: 'nut tiep',
    on: {
      click: () => {
        const r = store.file.resume,
          d = r && dishById(r.dish),
          s = d && Session.load(d, r);
        if (s) openCook(app, s);
        else store.setResume(null);
      },
    },
  });
  const sync = h('p', { class: 'dong-bo' });

  const draw = (dir = 0) => {
    const d = dishById(current)!,
      p = store.dish(d.id);
    stage.menu(d.id, d.bg, FLOATS(d), dir, innerWidth < 760 ? { w: 3.5, h: 3.0, el: 0.72 } : {});
    el.style.setProperty('--bg', d.bg);
    el.style.setProperty('--ink', d.ink);
    document.documentElement.style.background = d.bg;
    name.textContent = d.name;
    name.classList.remove('vao');
    void name.offsetWidth;
    name.classList.add('vao');
    tag.textContent = d.tag;
    chef.textContent = `Công thức của ${d.chef}`;
    if (!stage.ok) frame.style.backgroundImage = `url(mon/${d.id}.webp)`;
    frame.setAttribute('aria-label', `Món ${d.name} đã nấu xong`);
    meta.replaceChildren(
      h('li', {}, icon('clock', 20), minutes(d.minutes)),
      h('li', {}, icon('bowl', 20), d.serves),
      h(
        'li',
        { class: 'kho' },
        h(
          'span',
          { class: 'nac', 'aria-hidden': 'true' },
          [1, 2, 3].map((i) => h('i', { class: i > d.level ? 'tat' : '' })),
        ),
        ['Dễ', 'Vừa', 'Khó'][d.level - 1]!,
      ),
    );
    const best = Math.max(p.best.thi ?? -1, p.best.luyen ?? -1);
    state.replaceChildren(
      h('span', { class: `the ${p.state}` }, STATE_NAME[p.state]),
      ...(best >= 0 ? [stars(p.stars, 22), h('span', { class: 'ky-luc' }, `Cao nhất ${best}`)] : []),
    );
    strip.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.id === current;
      b.setAttribute('aria-current', String(on));
      if (on) {
        const r = strip.getBoundingClientRect(),
          q = b.getBoundingClientRect();
        strip.scrollBy({ left: q.left + q.width / 2 - r.left - r.width / 2, behavior: stage.calm ? 'auto' : 'smooth' });
      }
    });
  };
  const go = (dir: number) => {
    const l = list(),
      i = l.findIndex((d) => d.id === current);
    current = l[(i + dir + l.length) % l.length]!.id;
    sound.tap();
    draw(dir);
  };
  const fillStrip = () => {
    strip.replaceChildren(
      ...list().map((d) => {
        const p = store.dish(d.id);
        return h(
          'button',
          {
            class: `mon ${p.state}`,
            'data-id': d.id,
            role: 'listitem',
            style: `--c:${d.bg}`,
            on: {
              click: () => {
                const a = RECIPES.findIndex((x) => x.id === current),
                  b = RECIPES.findIndex((x) => x.id === d.id);
                if (a === b) return;
                current = d.id;
                sound.tap();
                draw(b > a ? 1 : -1);
              },
            },
          },
          thumb(d.id),
          h('span', {}, d.name),
          p.state === 'da-thuoc' && h('i', { class: 'dau', title: 'Đã thuộc' }, icon('check', 16)),
        );
      }),
    );
    chips.replaceChildren(
      ...(['all', 'Món nước', 'Món mặn', 'Cuốn & chấm', 'Đồ uống'] as const).map((c) =>
        h(
          'button',
          {
            'aria-pressed': String(filter === c),
            on: {
              click: () => {
                filter = c;
                if (!list().some((d) => d.id === current)) current = list()[0]!.id;
                sound.tap();
                fillStrip();
                draw(1);
              },
            },
          },
          c === 'all' ? 'Tất cả' : c,
        ),
      ),
    );
  };
  const refresh = () => {
    pct.textContent = `${store.percent(RECIPES.map((d) => d.id))}%`;
    const r = store.file.resume,
      d = r && dishById(r.dish);
    resume.hidden = !(r && d && Session.load(d, r));
    if (!resume.hidden)
      resume.replaceChildren(h('b', {}, 'Nấu tiếp'), ` ${d!.name}, xong ${r!.done.length}/${d!.steps.length} bước`);
    sync.textContent =
      store.sync === 'cloud'
        ? 'Tiến độ được đồng bộ theo tài khoản của bạn.'
        : store.sync === 'local'
          ? 'Tiến độ lưu trên máy này.'
          : 'Trình duyệt chặn lưu trữ, tiến độ sẽ mất khi đóng trang.';
  };

  const el = h(
    'main',
    { class: 'thuc-don' },
    h(
      'header',
      { class: 'dau-trang' },
      h('span', { class: 'logo' }, 'Cơm Ơi!'),
      h(
        'button',
        { class: 'nut so', on: { click: () => openProgress(app) } },
        icon('book'),
        h('span', {}, 'Tiến độ'),
        pct,
      ),
      soundBtn,
      document.createElement('claude-share'),
    ),
    h('section', { class: 'ten' }, name, tag, chef),
    frame,
    h(
      'button',
      { class: 'nut tron mui trai', 'aria-label': 'Món trước', on: { click: () => go(-1) } },
      icon('left', 26),
    ),
    h('button', { class: 'nut tron mui phai', 'aria-label': 'Món sau', on: { click: () => go(1) } }, icon('right', 26)),
    h(
      'section',
      { class: 'lam' },
      meta,
      state,
      h(
        'div',
        { class: 'cap' },
        h(
          'button',
          { class: 'nut chinh', id: 'vao-bep', on: { click: () => chooseMode(app, dishById(current)!) } },
          'Vào bếp',
        ),
        h('button', { class: 'nut vien', on: { click: () => openRecipe(dishById(current)!) } }, 'Công thức'),
      ),
      resume,
    ),
    h('section', { class: 'chon' }, chips, strip, h('footer', {}, sync, h('p', {}, 'Phu Nguyen — HCMC, VN'))),
  );
  let x0 = 0,
    moved = 0,
    down = false;
  frame.addEventListener('pointerdown', (e) => {
    down = true;
    x0 = e.clientX;
    moved = 0;
    frame.setPointerCapture(e.pointerId);
  });
  frame.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - x0;
    x0 = e.clientX;
    moved += dx;
    stage.turn(dx);
  });
  frame.addEventListener('pointerup', () => {
    down = false;
  });
  const key = (e: KeyboardEvent) => {
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  };
  addEventListener('keydown', key);
  drawSound();
  fillStrip();
  refresh();
  app.show(el, () => {
    off();
    removeEventListener('keydown', key);
    store.onChange = () => {};
    sound.music(false);
  });
  const off = followFrame(app, frame);
  sound.quiet();
  sound.music(true);
  store.onChange = () => {
    refresh();
    fillStrip();
    draw();
  };
  draw();
}

export function chooseMode(app: App, d: Dish) {
  const p = app.store.dish(d.id),
    next: Mode = p.state === 'chua-nau' || p.state === 'da-thu' ? 'hoc' : p.state === 'da-hoc' ? 'luyen' : 'thi';
  sheet('che-do', (close) => [
    h('h2', {}, d.name),
    h('p', {}, 'Bạn muốn nấu kiểu nào?'),
    h(
      'div',
      { class: 'ba' },
      (Object.keys(MODES) as Mode[]).map((m) =>
        h(
          'button',
          {
            class: `kieu ${m}${m === next ? ' nen' : ''}`,
            'data-mode': m,
            on: {
              click: () => {
                close();
                openCook(app, new Session(d, m));
              },
            },
          },
          h('b', {}, MODES[m].name),
          h('strong', {}, MODES[m].line),
          h('span', {}, MODES[m].detail),
          m !== 'hoc' && p.best[m] !== undefined && h('em', {}, `Cao nhất ${p.best[m]}`),
          m === next && h('i', {}, 'Nên chọn'),
        ),
      ),
    ),
    app.store.file.resume && h('p', { class: 'nho' }, 'Bắt đầu ván mới sẽ thay ván đang nấu dở.'),
  ]);
}
