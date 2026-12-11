import { describe, expect, it, vi } from 'vitest';
import { RECIPES } from '../src/data/recipes.ts';
import { scoreDish } from '../src/engine/scoring.ts';
import { Session } from '../src/engine/session.ts';
import { applyRun, emptyDish, mergeDish, parseFile, readDish, Store } from '../src/engine/store.ts';
import { perfect } from './scoring.test.ts';

type Listener = (snapshot: { docs: { id: string; data(): unknown }[] }) => void;

const d = RECIPES[0]!,
  good = scoreDish(d, perfect(d));
const mem = (init: Record<string, string> = {}) => ({
  m: { ...init },
  getItem(k: string) {
    return this.m[k] ?? null;
  },
  setItem(k: string, v: string) {
    this.m[k] = v;
  },
});

describe('progress', () => {
  it('sets no record in Learn mode, but does in Exam mode', () => {
    const a = applyRun(emptyDish(), 'hoc', good, '1');
    expect([a.state, a.best, a.stars, a.plays]).toEqual(['da-hoc', {}, 0, 1]);
    const b = applyRun(a, 'thi', good, '2');
    expect([b.state, b.best.thi, b.stars, b.plays]).toEqual(['da-thuoc', 100, 3, 2]);
  });
  it('keeps the last 10 games and counts a wrong step once per game', () => {
    let p = emptyDish();
    for (let i = 0; i < 14; i++) p = applyRun(p, 'luyen', scoreDish(d, []), String(i));
    expect([p.last.length, p.missed[0], p.plays]).toEqual([10, 14, 14]);
  });
  it('merges two devices without losing an achievement', () => {
    const a = applyRun(emptyDish(), 'thi', good, '2026-01-01'),
      b = applyRun(emptyDish(), 'luyen', scoreDish(d, []), '2026-02-01');
    const m = mergeDish(a, b);
    expect([m.state, m.best, m.stars, m.at]).toEqual(['da-thuoc', { luyen: 0, thi: 100 }, 3, '2026-02-01']);
    expect(mergeDish(b, a)).toEqual(m);
  });
  it('reads the form used by the synced store too', () =>
    expect(readDish({ last: ['thi:88', 'xx:1', ['hoc', 30]] }).last).toEqual([
      ['thi', 88],
      ['hoc', 30],
    ]));
  it('puts a broken save aside instead of deleting it', () => {
    const ls = mem({ 'com-oi:v1': '{hỏng' }),
      s = new Store(ls);
    expect([s.corrupt, ls.m['com-oi:v1:hong'], s.file.dishes]).toEqual([true, '{hỏng', {}]);
    expect(() => parseFile('{"v":9}')).toThrow();
  });
  it('does not let two open tabs overwrite each other', () => {
    const ls = mem(),
      a = new Store(ls),
      b = new Store(ls),
      e = RECIPES[1]!;
    a.record(d.id, 'thi', good);
    b.record(e.id, 'thi', scoreDish(e, perfect(e)));
    b.record(d.id, 'luyen', good);
    a.setOpt('calm', true);
    const c = new Store(ls);
    expect([Object.keys(c.file.dishes).sort(), c.dish(d.id).plays, c.file.opts.calm]).toEqual([
      [d.id, e.id].sort(),
      2,
      true,
    ]);
  });
  it('sends again after a network failure and never claims to be synced', async () => {
    vi.useFakeTimers();
    let down = true,
      snap: Listener = () => {};
    const sent: string[] = [];
    vi.stubGlobal('claude', {
      use: async (k: string) =>
        k === 'user'
          ? { id: async () => 'u' }
          : {
              collection: () => ({
                onSnapshot: (f: Listener) => {
                  snap = f;
                  return () => {};
                },
                doc: (id: string) => ({
                  set: async () => {
                    if (down) throw new Error('offline');
                    sent.push(id);
                  },
                }),
              }),
            },
    });
    const s = new Store(mem());
    await s.connect([d.id]);
    snap({ docs: [] });
    expect(s.sync).toBe('cloud');
    s.record(d.id, 'thi', good);
    await vi.advanceTimersByTimeAsync(10);
    expect([s.sync, sent]).toEqual(['local', []]);
    down = false;
    await vi.advanceTimersByTimeAsync(16000);
    expect([s.sync, sent]).toEqual(['cloud', [d.id]]);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('sends the merged copy once after another device overwrote it', async () => {
    let snap: Listener = () => {};
    const docs: Record<string, unknown> = {},
      sent: string[] = [];
    vi.stubGlobal('claude', {
      use: async (k: string) =>
        k === 'user'
          ? { id: async () => 'u' }
          : {
              collection: () => ({
                onSnapshot: (f: Listener) => {
                  snap = f;
                  return () => {};
                },
                doc: (id: string) => ({
                  set: async (p: unknown) => {
                    sent.push(id);
                    docs[id] = p;
                  },
                }),
              }),
            },
    });
    const push = async () => {
      snap({ docs: Object.entries(docs).map(([id, p]) => ({ id, data: () => p })) });
      await new Promise((r) => setTimeout(r, 5));
    };
    const s = new Store(mem());
    await s.connect([d.id]);
    await push();
    s.record(d.id, 'thi', good);
    await push();
    expect(sent).toHaveLength(1);
    docs[d.id] = { ...applyRun(emptyDish(), 'luyen', scoreDish(d, []), '2099-01-01'), last: ['luyen:0'] };
    await push();
    expect(sent).toHaveLength(2);
    expect(docs[d.id]).toMatchObject({ best: { thi: 100 }, state: 'da-thuoc' });
    await push();
    expect(sent).toHaveLength(2);
    vi.unstubAllGlobals();
  });
  it('keeps everything after a reload', () => {
    const ls = mem(),
      s = new Store(ls);
    s.record(d.id, 'thi', good);
    expect(new Store(ls).dish(d.id)).toEqual(s.dish(d.id));
    expect(s.percent(RECIPES.map((x) => x.id))).toBe(Math.round(100 / RECIPES.length));
  });
  it('keeps the unfinished game and the options across a reload', () => {
    const ls = mem(),
      s = new Store(ls),
      run = new Session(d, 'luyen');
    run.finishStep(0, [{ missing: [], extra: [] }]);
    s.setResume(run.save());
    s.setOpt('sound', false);
    const again = new Store(ls);
    expect([again.file.resume?.dish, again.file.resume?.done, again.file.opts.sound]).toEqual([d.id, [0], false]);
    again.record(d.id, 'luyen', good);
    expect(new Store(ls).file.resume).toBeNull();
  });
  it('stays local on a host without the claude.ai store, or when the store refuses', async () => {
    const s = new Store(mem());
    await s.connect([d.id]);
    expect(s.sync).toBe('local');
    for (const use of [async () => null, async () => Promise.reject(new Error('refused'))]) {
      vi.stubGlobal('claude', { use });
      await s.connect([d.id]);
      expect(s.sync).toBe('local');
    }
    vi.unstubAllGlobals();
  });
  it('still works when nothing can be saved', () => {
    const s = new Store(null);
    s.record(d.id, 'thi', good);
    expect([s.sync, s.dish(d.id).plays]).toEqual(['memory', 1]);
  });
});
