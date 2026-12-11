// Một ván nấu: chọn việc tiếp theo, làm từng thao tác, nhận phản hồi. Điểm do engine tính, ở đây chỉ thu kết quả.
import { HEAT, VERBS } from '../data/recipes.ts';
import type { Act, Check, CheckResult, Cue, Heat, Num, Pick, Step } from '../data/types.ts';
import { lossOf } from '../engine/scoring.ts';
import type { Session } from '../engine/session.ts';
import { followFrame, type App } from './app.ts';
import { h, icon, sheet, wait } from './dom.ts';
import { goal, isTime, lookOf, maxOf, num, say, snap, stepOf, unitName } from './format.ts';
import { MODES } from './menu.ts';
import { openRecipe } from './recipe-sheet.ts';
import { openResult } from './result.ts';
import { buzz } from './sound.ts';

const shuffle = <T>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j]!, b[i]!];
  }
  return b;
};

export function openCook(app: App, run: Session) {
  const { stage, store, sound } = app,
    d = run.dish,
    learn = run.mode === 'hoc' || !!run.practice,
    exam = run.mode === 'thi' && !run.practice;
  const ac = new AbortController(),
    sig = ac.signal;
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
    icon(learn ? 'book' : exam ? 'book' : 'bulb', 20),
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

  let hint: (() => void) | null = null; // gợi ý của việc đang làm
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
  const say1 = (text: string, kind: 'tot' | 'vua' | 'hu' | 'thuong', ms = 1500) => {
    clearTimeout(toastT);
    toast.replaceChildren(h('span', { class: kind }, text));
    toastT = window.setTimeout(() => toast.replaceChildren(), ms);
  };
  const put = (...k: (Node | null | false)[]) => {
    panel.replaceChildren(...k.filter((x): x is Node => !!x));
    panel.classList.remove('moi');
    void panel.offsetWidth;
    panel.classList.add('moi');
  };
  const modal = () => !!document.querySelector('dialog[open]'); // mở hộp thoại là mọi đồng hồ trong bếp đứng lại
  const press = (b: HTMLElement) =>
    new Promise<void>((ok, no) => {
      b.addEventListener('click', () => ok(), { once: true });
      sig.addEventListener('abort', () => no(new DOMException('thoát', 'AbortError')), { once: true });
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
      say1('Mở công thức, trừ 5 điểm', 'hu');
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

  // ---- Chọn việc tiếp theo ----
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
      sig.addEventListener('abort', () => no(new DOMException('thoát', 'AbortError')), { once: true });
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
                if (exam) say1('Chưa tới lượt việc này, trừ 5 điểm', 'hu');
                else {
                  const w = run.blockers(i)[0];
                  say1('Sai thứ tự, trừ 5 điểm', 'hu');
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
            say1('Việc nên làm đang sáng lên, trừ 2 điểm', 'vua', 2200);
          },
    );
    focus(panel);
    return got;
  }

  // ---- Từng loại thao tác ----
  const title = (s: Step, c: Check, n: number) =>
    h(
      'div',
      { class: 'dau' },
      h('h2', {}, c.k === 'num' || c.k === 'cue' ? c.what : c.k === 'act' ? s.label : s.label),
      c.k !== 'pick' &&
        h(
          'small',
          {},
          c.k === 'num' || c.k === 'cue' ? s.label : VERBS[s.verb],
          s.checks.length > 1 && ` · ${n + 1}/${s.checks.length}`,
        ),
    );
  const guide = (s: Step, c: Check) =>
    [
      s.warn ? h('p', { class: 'nhac-an-toan' }, s.warn) : null,
      learn ? h('p', { class: 'chi-dan' }, h('b', {}, `Chuẩn: ${goal(c)}. `), s.how) : null,
    ] as const;
  const giveHint = (s: Step) =>
    setHint(
      learn || exam
        ? null
        : () => {
            const p = h('p', { class: 'chi-dan' }, s.how);
            panel.querySelector('.dau')?.after(p);
            say1('Gợi ý, trừ 2 điểm', 'vua');
          },
    );

  function doPick(s: Step, c: Pick): Promise<CheckResult> {
    const names = shuffle([...c.need, ...c.decoys]),
      on = new Set<string>(),
      amount = new Map(d.ing);
    stage.tray(names);
    tags.replaceChildren();
    const count = h('output', {}),
      ok = h('button', { class: 'nut chinh', id: 'xong' }, 'Lấy xong rồi');
    const btns = new Map<string, HTMLButtonElement>();
    const toggle = (n: string) => {
      const v = !on.has(n);
      v ? on.add(n) : on.delete(n);
      stage.trayToggle(n, v);
      btns.get(n)!.setAttribute('aria-pressed', String(v));
      v ? sound.drop() : sound.tap();
      buzz(8);
      draw();
    };
    pickToggle = toggle;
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
    void amount;
    setHint(
      learn || exam
        ? null
        : () => {
            btns.forEach((b, n) => b.classList.toggle('can', c.need.includes(n)));
            say1('Món cần lấy có viền vàng, trừ 2 điểm', 'vua', 2200);
          },
    );
    return press(ok).then(() => {
      pickToggle = null;
      stage.onTick = null;
      tags.replaceChildren();
      return { missing: c.need.filter((n) => !on.has(n)), extra: [...on].filter((n) => !c.need.includes(n)) };
    });
  }

  async function doNum(s: Step, c: Num, n: number): Promise<CheckResult> {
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
        timed ? sound.tick() : pouring || sound.tick();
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
          ? 'Giữ để nặn'
          : ['g', 'mc', 'mcf'].includes(c.unit) && !/nước|mắm|dầu|sữa|me|tương/i.test(c.what)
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
    addEventListener('pointerup', up, { signal: sig });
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
    giveHint(s);
    if (!timed) stage.measure(c, 0, false);
    sig.addEventListener('abort', up, { once: true });
    addEventListener('blur', up, { signal: sig });
    try {
      await press(ok);
    } finally {
      up();
    }
    if (timed) {
      // tua nhanh, đồng hồ vẫn ghi phút thật
      setHint(null);
      const dur = stage.calm ? 900 : 2300;
      let run1 = 0,
        was = performance.now();
      put(title(s, c, n), h('div', { class: 'dong-ho chay' }, big), h('p', { class: 'loi-nhac' }, 'Đang tua nhanh…'));
      ambient(s, 0.7);
      await new Promise<void>((done, no) => {
        let lastTick = 0;
        const f = () => {
          if (sig.aborted) {
            no(new DOMException('thoát', 'AbortError'));
            return;
          }
          const now = performance.now();
          if (!modal()) run1 += now - was;
          was = now;
          const p = Math.min(1, run1 / dur),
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

  async function doHeat(s: Step, c: Heat, n: number): Promise<CheckResult> {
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
    giveHint(s);
    await press(ok);
    return v;
  }

  async function doCue(s: Step, c: Cue, n: number): Promise<CheckResult> {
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
    giveHint(s);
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
      run1 = 0,
      was = performance.now();
    const pressed = press(stop).then(() => {
      done = true;
    });
    const run2 = new Promise<void>((ok, no) => {
      const f = () => {
        if (sig.aborted) return no(new DOMException('thoát', 'AbortError'));
        if (done) return ok();
        const now = performance.now();
        if (!modal()) run1 += now - was;
        was = now;
        v = Math.min(100, (run1 / dur) * 100);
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
    await Promise.race([run2, pressed]);
    done = true;
    pressed.catch(() => {});
    run2.catch(() => {});
    return Math.round(v);
  }

  async function doAct(s: Step, c: Act, n: number): Promise<CheckResult> {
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
              say1('Cách đúng đang sáng lên, trừ 2 điểm', 'vua', 2200);
            },
      );
      right = await new Promise<boolean>((ok, no) => {
        sig.addEventListener('abort', () => no(new DOMException('thoát', 'AbortError')), { once: true });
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
    if (!right && c.g === 'probe') return false; // đã chọn không đo thì không có gì để cắm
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
        c.g === 'chop' ? sound.chop() : c.g === 'drop' ? sound.drop() : sound.tick();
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
    }); // trình đọc màn hình chỉ gửi click
    if (c.g === 'wash' || c.g === 'pour') sound.loop('pour', 0.8);
    await new Promise<void>((ok, no) => {
      let last = performance.now();
      const f = (t: number) => {
        if (sig.aborted) return no(new DOMException('thoát', 'AbortError'));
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
  function ambient(s: Step, k: number) {
    if (!s.fx.hot) return;
    const dry = s.fx.v === 'pan' || s.fx.v === 'grill';
    sound.loop(dry ? 'sizzle' : 'boil', k);
    sound.loop('fire', k * 0.5);
  }

  // ---- Một bước ----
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
        const r =
          c.k === 'pick'
            ? await doPick(s, c)
            : c.k === 'num'
              ? await doNum(s, c, j)
              : c.k === 'heat'
                ? await doHeat(s, c, j)
                : c.k === 'cue'
                  ? await doCue(s, c, j)
                  : await doAct(s, c, j);
        res[j] = r;
        panel.dataset.check = '';
        const lost = lossOf(c, r);
        if (!picking) stage.endCheck(c);
        sound.quiet();
        setHint(null);
        if (exam) {
          sound.tap();
          say1('Đã ghi', 'thuong', 700);
          await wait(420, sig);
          break;
        }
        if (!lost) {
          sound.good();
          buzz(20);
          say1(['Chuẩn!', 'Đúng rồi!', 'Khéo tay!', 'Tuyệt!'][Math.floor(Math.random() * 4)]!, 'tot', 1100);
          stage.burst('good');
          await wait(stage.calm ? 450 : 780, sig);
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
      await wait(350, sig);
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
    await wait(350, sig);
    openResult(app, run, sc, before, after);
  })().catch((e) => {
    if ((e as Error).name !== 'AbortError') throw e;
  });
}
