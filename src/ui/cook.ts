// One game: choose the next job, do each action, get feedback. The engine scores; this only collects results.
import { VERBS } from '../data/recipes.ts';
import type { Check, CheckResult, Step } from '../data/types.ts';
import { lossOf } from '../engine/scoring.ts';
import type { Session } from '../engine/session.ts';
import { leaving, type Kitchen } from './actions/context.ts';
import { perform } from './actions/index.ts';
import { followFrame, type App } from './app.ts';
import { h, icon, sheet, wait } from './dom.ts';
import { goal, say } from './format.ts';
import { MODES } from './menu.ts';
import { openRecipe } from './recipe-sheet.ts';
import { openResult } from './result.ts';
import { buzz } from './sound.ts';

export function openCook(app: App, run: Session) {
  const { stage, store, sound } = app,
    d = run.dish,
    learn = run.mode === 'hoc' || !!run.practice,
    exam = run.mode === 'thi' && !run.practice;
  const ac = new AbortController(),
    signal = ac.signal;
  const pips = h(
      'ol',
      { class: 'cham', 'aria-label': 'Các bước' },
      d.steps.map(() => h('li')),
    ),
    score = h('output', { class: 'diem' }),
    frame = h('div', { class: 'khung' }),
    tags = h('div', { class: 'nhan-mon' });
  const panel = h('section', { class: 'bang', tabindex: '-1', 'aria-label': 'Bảng điều khiển' }),
    toast = h('div', { class: 'bao', role: 'status', 'aria-live': 'polite' });
  const quit = h('button', { class: 'nut tron', 'aria-label': 'Nghỉ tay', on: { click: pause } }, icon('close'));
  const help = h(
    'button',
    { class: 'nut nho', on: { click: () => peek() } },
    icon(learn || exam ? 'book' : 'bulb', 20),
    h('span', { class: 'chu' }, learn ? 'Công thức' : exam ? 'Mở công thức' : 'Gợi ý'),
    !learn && h('b', {}, exam ? '−5' : '−2'),
  );
  help.setAttribute('aria-label', learn ? 'Công thức' : exam ? 'Mở công thức, trừ 5 điểm' : 'Gợi ý, trừ 2 điểm');
  const el = h(
    'main',
    { class: 'nau' },
    h(
      'header',
      { class: 'dau-trang' },
      quit,
      h(
        'div',
        { class: 'giua' },
        h('b', {}, d.name),
        h('span', { class: 'kieu-ten' }, run.practice ? 'Tập bước sai' : MODES[run.mode].name),
        pips,
      ),
      score,
      help,
    ),
    frame,
    tags,
    toast,
    panel,
  );
  app.show(el, () => {
    ac.abort();
    off();
    stage.onTick = null;
    sound.quiet();
    frame.removeEventListener('click', tapTray);
  });
  const off = followFrame(app, frame, 6);
  if (!stage.ok) frame.style.backgroundImage = `url(mon/${d.id}.webp)`;
  stage.setMode('cook');
  document.documentElement.style.background = '#1d5b57';
  sound.quiet();

  let hint: (() => void) | null = null; // hint for the current action
  let pickToggle: ((n: string) => void) | null = null;
  const tapTray = (e: MouseEvent) => {
    const n = stage.trayAt(e.clientX, e.clientY);
    if (n) pickToggle?.(n);
  };
  frame.addEventListener('click', tapTray);

  function head() {
    const now = run.remaining().length ? current : -1;
    [...pips.children].forEach((li, i) => {
      li.className = run.done.includes(i) ? 'xong' : i === now ? 'dang' : '';
      (li as HTMLElement).hidden = !!run.practice && !run.practice.includes(i);
    });
    pips.setAttribute('aria-label', `Xong ${run.done.length} trên ${run.practice?.length ?? d.steps.length} bước`);
    score.hidden = exam || !!run.practice;
    const s = run.running();
    if (score.textContent !== String(s)) {
      const less = score.textContent && Number(score.textContent) > s;
      score.textContent = String(s);
      if (less) {
        score.classList.remove('tru');
        void score.offsetWidth;
        score.classList.add('tru');
      }
    }
    score.setAttribute('aria-label', `Còn ${s} điểm`);
  }
  let current = -1,
    toastT = 0;
  const notify = (text: string, kind: 'tot' | 'vua' | 'hu' | 'thuong', ms = 1500) => {
    clearTimeout(toastT);
    toast.replaceChildren(h('span', { class: kind }, text));
    toastT = window.setTimeout(() => toast.replaceChildren(), ms);
  };
  const put = (...k: (Node | null | false)[]) => {
    panel.replaceChildren(...k.filter((x): x is Node => !!x));
    // the layout for ingredients listed in the panel, only while they are there
    panel.classList.toggle('phang', !!panel.querySelector(':scope > .phang-ds'));
    panel.classList.remove('moi');
    void panel.offsetWidth;
    panel.classList.add('moi');
  };
  const press = (b: HTMLElement) =>
    new Promise<void>((ok, no) => {
      b.addEventListener('click', () => ok(), { once: true });
      signal.addEventListener('abort', () => no(leaving()), { once: true });
    });
  const focus = (b: HTMLElement) =>
    requestAnimationFrame(() => {
      if (!document.querySelector('dialog[open]')) b.focus({ preventScroll: true });
    });

  function peek() {
    if (learn) {
      openRecipe(d);
      return;
    }
    if (exam) {
      run.events.peeks++;
      head();
      notify('Mở công thức, trừ 5 điểm', 'hu');
      save();
      openRecipe(d);
      return;
    }
    if (hint) {
      run.events.hints++;
      head();
      save();
      hint();
      hint = null;
      help.disabled = true;
    }
  }
  const save = () => {
    if (!run.practice && run.done.length) store.setResume(run.save());
  };
  const setHint = (f: (() => void) | null) => {
    hint = f;
    help.disabled = !learn && !exam && !f;
  };
  function pause() {
    sheet('nghi', (close) => [
      h('h2', {}, 'Nghỉ tay một chút?'),
      h(
        'p',
        {},
        run.practice
          ? 'Phần tập này không tính điểm.'
          : run.done.length
            ? 'Các bước đã xong được giữ lại, lần sau nấu tiếp từ đây.'
            : 'Bạn chưa xong bước nào nên ván này sẽ không được lưu.',
      ),
      h(
        'div',
        { class: 'cap' },
        h('button', { class: 'nut chinh', on: { click: close } }, 'Nấu tiếp'),
        h(
          'button',
          {
            class: 'nut vien',
            on: {
              click: () => {
                close();
                app.menu(d.id);
              },
            },
          },
          'Về thực đơn',
        ),
      ),
      h(
        'label',
        { class: 'bat' },
        h('input', {
          type: 'checkbox',
          ...(store.file.opts.calm && { checked: true }),
          on: {
            change: (e: Event) => {
              const v = (e.target as HTMLInputElement).checked;
              store.setOpt('calm', v);
              stage.calm = v;
              document.documentElement.classList.toggle('tinh', v);
            },
          },
        }),
        ' Giảm chuyển động',
      ),
    ]);
  }

  // ---- Choose the next job ----
  async function nextJob(): Promise<number> {
    const can = run.available();
    if (learn || run.remaining().length === 1 || !run.done.length) return can[0]!;
    const opts = run.choices();
    current = -1;
    panel.dataset.step = 'chon';
    head();
    const btns = new Map<number, HTMLButtonElement>();
    let done!: (i: number) => void;
    const got = new Promise<number>((ok, no) => {
      done = ok;
      signal.addEventListener('abort', () => no(leaving()), { once: true });
    });
    for (const i of opts) {
      const s = d.steps[i]!;
      btns.set(
        i,
        h(
          'button',
          {
            class: 'viec',
            'data-step': i,
            on: {
              click: () => {
                if (run.choose(i)) {
                  sound.tap();
                  done(i);
                  return;
                }
                const b = btns.get(i)!;
                b.disabled = true;
                b.classList.add('sai');
                sound.bad();
                buzz([30, 40, 30]);
                stage.bump();
                head();
                save();
                if (exam) notify('Chưa tới lượt việc này, trừ 5 điểm', 'hu');
                else {
                  const w = run.blockers(i)[0];
                  notify('Sai thứ tự, trừ 5 điểm', 'hu');
                  note.textContent =
                    w !== undefined
                      ? `Phải ${d.steps[w]!.label.charAt(0).toLowerCase()}${d.steps[w]!.label.slice(1)} trước. ${d.steps[w]!.why}`
                      : '';
                }
              },
            },
          },
          h('small', {}, VERBS[s.verb]),
          h('b', {}, s.label),
        ),
      );
    }
    const note = h('p', { class: 'loi-nhac' });
    put(h('h2', {}, 'Làm gì tiếp theo?'), h('div', { class: 'viecs' }, [...btns.values()]), note);
    setHint(
      exam
        ? null
        : () => {
            btns.forEach((b, i) => run.canDo(i) && b.classList.add('goi-y'));
            notify('Việc nên làm đang sáng lên, trừ 2 điểm', 'vua', 2200);
          },
    );
    focus(panel);
    return got;
  }

  const title = (s: Step, c: Check, n: number) =>
    h(
      'div',
      { class: 'dau' },
      h('h2', {}, c.k === 'num' || c.k === 'cue' ? c.what : s.label),
      c.k !== 'pick' &&
        h(
          'small',
          {},
          c.k === 'num' || c.k === 'cue' ? s.label : VERBS[s.verb],
          s.checks.length > 1 && ` · ${n + 1}/${s.checks.length}`,
        ),
    );
  // One block, so that on a short screen it can scroll as a whole while the controls stay in view
  const guide = (s: Step, c: Check) => [
    s.warn || learn
      ? h(
          'div',
          { class: 'huong' },
          s.warn ? h('p', { class: 'nhac-an-toan' }, s.warn) : null,
          learn ? h('p', { class: 'chi-dan' }, h('b', {}, `Chuẩn: ${goal(c)}. `), s.how) : null,
        )
      : null,
  ];
  const offerHowTo = (s: Step) =>
    setHint(
      learn || exam
        ? null
        : () => {
            const p = h('p', { class: 'chi-dan' }, s.how);
            panel.querySelector('.dau')?.after(p);
            notify('Gợi ý, trừ 2 điểm', 'vua');
          },
    );

  function ambient(s: Step, k: number) {
    if (!s.fx.hot) return;
    const dry = s.fx.v === 'pan' || s.fx.v === 'grill';
    sound.loop(dry ? 'sizzle' : 'boil', k);
    sound.loop('fire', k * 0.5);
  }

  const kitchen: Kitchen = {
    stage,
    sound,
    learn,
    exam,
    signal,
    panel,
    tags,
    put,
    press,
    focus,
    notify,
    setHint,
    onTrayTap: (tap) => (pickToggle = tap),
    paused: () => !!document.querySelector('dialog[open]'),
    ambient,
    title,
    guide,
    offerHowTo,
  };

  // ---- One step ----
  async function doStep(i: number) {
    const s = d.steps[i]!,
      res: CheckResult[] = [];
    current = i;
    head();
    const picking = s.checks[0]!.k === 'pick';
    if (!picking) stage.openStep(s);
    for (let j = 0; j < s.checks.length; j++) {
      const c = s.checks[j]!;
      panel.dataset.step = String(i);
      panel.dataset.check = String(j);
      if (!picking) stage.beginCheck(c, j);
      for (;;) {
        const r = await perform(kitchen, s, c, j);
        res[j] = r;
        panel.dataset.check = '';
        const lost = lossOf(c, r);
        if (!picking) stage.endCheck(c);
        sound.quiet();
        setHint(null);
        if (exam) {
          sound.tap();
          notify('Đã ghi', 'thuong', 700);
          await wait(420, signal);
          break;
        }
        if (!lost) {
          sound.good();
          buzz(20);
          notify(['Chuẩn!', 'Đúng rồi!', 'Khéo tay!', 'Tuyệt!'][Math.floor(Math.random() * 4)]!, 'tot', 1100);
          stage.burst('good');
          await wait(stage.calm ? 450 : 780, signal);
          break;
        }
        sound.meh();
        buzz([20, 40, 20]);
        if (lost > c.pts / 2) stage.bump();
        const next = h('button', { class: 'nut chinh', id: 'tiep' }, 'Nấu tiếp'),
          redo = learn ? h('button', { class: 'nut vien', id: 'lam-lai' }, 'Làm lại') : null;
        put(
          h(
            'div',
            { class: 'dau' },
            h('h2', {}, lost > c.pts / 2 ? 'Chưa đúng' : 'Gần đúng'),
            h('small', {}, `Trừ ${lost} điểm`),
          ),
          h(
            'dl',
            { class: 'so-sanh' },
            h('dt', {}, 'Bạn làm'),
            h('dd', {}, say(c, r)),
            h('dt', {}, 'Công thức'),
            h('dd', {}, goal(c)),
          ),
          h('p', { class: 'loi-nhac' }, s.why),
          h('div', { class: 'hang' }, redo, next),
        );
        focus(redo ?? next);
        const again = await Promise.race([
          press(next).then(() => false),
          ...(redo ? [press(redo).then(() => true)] : []),
        ]);
        if (!again) break;
        panel.dataset.check = String(j);
        if (!picking) {
          stage.openStep(s);
          stage.beginCheck(c, j);
        }
      }
    }
    run.finishStep(i, res);
    panel.dataset.step = '';
    head();
    save();
  }

  (async () => {
    head();
    if (!run.done.length && !run.practice) store.setResume(null);
    while (!run.finished) await doStep(await nextJob());
    if (run.practice) {
      await wait(350, signal);
      sound.win();
      sheet(
        'nghi',
        (close) => [
          h('h2', {}, 'Tập xong rồi'),
          h('p', {}, 'Giờ thử nấu trọn món để lấy điểm.'),
          h('div', { class: 'cap' }, h('button', { class: 'nut chinh', on: { click: close } }, 'Về thực đơn')),
        ],
        () => app.menu(d.id),
      );
      return;
    }
    const sc = run.score(),
      before = store.dish(d.id),
      after = store.record(d.id, run.mode, sc);
    await wait(350, signal);
    openResult(app, run, sc, before, after);
  })().catch((e) => {
    if ((e as Error).name !== 'AbortError') throw e;
  });
}
