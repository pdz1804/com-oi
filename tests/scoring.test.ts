import { describe, expect, it } from 'vitest';
import { RECIPES } from '../src/data/recipes.ts';
import type { Dish, Results } from '../src/data/types.ts';
import { bandShare, lossOf, nextState, RULES, scoreDish, type Score } from '../src/engine/scoring.ts';
import { needsOf, Session } from '../src/engine/session.ts';
import { maxOf } from '../src/ui/format.ts';

export const perfect = (d: Dish): Results =>
  d.steps.map((s) =>
    s.checks.map((c) => (c.k === 'pick' ? { missing: [], extra: [] } : c.k === 'act' ? true : c.target)),
  );
const addsUp = (r: Score) => expect(100 - r.lines.reduce((a, l) => a + l.lost, 0)).toBe(r.total);

describe.each(RECIPES.map((d) => [d.id, d] as const))('recipe data of %s', (_, d) => {
  const all = d.steps.flatMap((s) => s.checks),
    ids = all.flatMap((c) => (c.id ? [c.id] : []));
  it('adds up to 100 points, has one core check and a source', () => {
    expect(all.reduce((a, c) => a + c.pts, 0)).toBe(100);
    expect(all.filter((c) => c.core)).toHaveLength(1);
    expect(d.source).toMatch(/^https:\/\//);
    expect(d.chef && d.ing.length && d.v).toBeTruthy();
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('has scoring ranges that nest correctly', () => {
    for (const c of all)
      if (c.k === 'num' || c.k === 'cue') {
        const [b0, b1] = c.bad,
          [o0, o1] = c.ok;
        expect(b0 <= o0 && o0 <= c.target && c.target <= o1 && o1 <= b1, c.what).toBe(true);
      }
    for (const c of all) if (c.k === 'act') expect(c.alts.length).toBeGreaterThan(0);
  });
  it('never gives away a number in a job name', () => {
    for (const s of d.steps) expect(s.label, s.label).not.toMatch(/\d/);
  });
  it('scores 100 and reaches mastery when everything is right', () => {
    const r = scoreDish(d, perfect(d));
    expect([r.total, r.stars, r.lines.length, r.safe]).toEqual([100, 3, 0, true]);
    expect(nextState('chua-nau', 'thi', r)).toBe('da-thuoc');
  });
  it('raises every hazard on a wrong or missing result', () => {
    for (const h of d.hazards) {
      expect(h.ids.every((id) => ids.includes(id))).toBe(true);
      const tries: [string[], unknown][] = [
        [h.ids, 0],
        [h.ids, undefined],
        [h.ids, NaN],
        [h.ids, Infinity],
        [h.ids, '30'],
      ];
      if (h.heat) {
        expect(ids).toContain(h.heat);
        tries.push([[h.heat], 0], [[h.heat], undefined]);
      }
      for (const [who, v] of tries) {
        const r = perfect(d);
        d.steps.forEach((s, i) =>
          s.checks.forEach((c, j) => {
            if (c.id && who.includes(c.id)) r[i]![j] = v as number;
          }),
        );
        const x = scoreDish(d, r);
        addsUp(x);
        expect(x.safe).toBe(false);
        expect(x.total).toBeLessThanOrEqual(RULES.unsafeCap);
        expect(nextState('chua-nau', 'thi', x)).toBe('da-thu');
      }
    }
  });
  it('never takes points for waiting longer when the source only gives a minimum', () => {
    for (const c of all)
      if (c.k === 'num' && c.atLeast) expect([lossOf(c, c.ok[0]), lossOf(c, maxOf(c))], c.what).toEqual([0, 0]);
  });
  it('treats an underdone safety cue as unsafe, always', () => {
    for (const h of d.hazards)
      for (const c of all)
        if (c.k === 'cue' && h.ids.length === 1 && h.ids[0] === c.id)
          expect(h.min, c.what).toBeGreaterThanOrEqual(c.ok[0]);
  });
  it('never passes an empty result and never drops below 0', () => {
    for (const bad of [[], d.steps.map(() => []), d.steps.map((s) => s.checks.map(() => null))]) {
      const x = scoreDish(d, bad as Results);
      addsUp(x);
      expect(x.stars).toBe(0);
    }
    const z = scoreDish(d, [], { wrongOrder: 100, hints: 100, peeks: 100 });
    addsUp(z);
    expect(z.total).toBeGreaterThanOrEqual(0);
  });
  it('always offers a job that can be done, in any random order', () => {
    d.steps.forEach((_, i) => expect(needsOf(d, i)).not.toContain(i));
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 30; t++) {
      const s = new Session(d, 'thi');
      for (let k = 0; k < d.steps.length; k++) {
        const ch = s.choices(rnd);
        expect(ch.some((i) => s.canDo(i))).toBe(true);
        const can = ch.filter((i) => s.canDo(i)),
          i = can[Math.floor(rnd() * can.length)]!;
        expect(s.choose(i)).toBe(true);
        s.finishStep(i, perfect(d)[i]!);
      }
      expect(s.finished).toBe(true);
      expect(s.score().total).toBe(100);
    }
  });
});

describe('scoring rules', () => {
  const coffee = RECIPES.find((d) => d.id === 'ca-phe-sua-da')!;
  const gram = coffee.steps.flatMap((s) => s.checks).find((c) => c.k === 'num' && c.what === 'Cà phê')!;
  it('falls evenly from the accepted edge to the bad limit', () => {
    expect([lossOf(gram, 13), lossOf(gram, 15), lossOf(gram, 11), lossOf(gram, 8), lossOf(gram, 20)]).toEqual([
      0, 0, 7, 18, 18,
    ]);
    expect(bandShare(2, [3, 4], [1, 7])).toBe(0.5);
  });
  it('gives half the points for heat one level off, all of them for an accepted level', () => {
    const c = { k: 'heat', pts: 6, what: 'Lửa', target: 1, also: [2] } as const;
    expect([1, 2, 0, 3, 4].map((v) => lossOf({ ...c, also: [2] }, v))).toEqual([0, 0, 3, 6, 6]);
  });
  it('caps the penalties for wrong order, hints and opening the recipe', () => {
    const t = (e: object) => scoreDish(coffee, perfect(coffee), e).total;
    expect([
      t({ wrongOrder: 1 }),
      t({ wrongOrder: 9 }),
      t({ hints: 1 }),
      t({ hints: 9 }),
      t({ peeks: 1 }),
      t({ peeks: 9 }),
      t({ wrongOrder: -3 }),
    ]).toEqual([95, 80, 98, 90, 95, 85, 100]);
  });
  it('blocks mastery after opening the recipe or a wrong order, and never demotes', () => {
    expect(nextState('chua-nau', 'thi', scoreDish(coffee, perfect(coffee), { peeks: 1 }))).toBe('nau-duoc');
    expect(nextState('chua-nau', 'thi', scoreDish(coffee, perfect(coffee), { wrongOrder: 1 }))).toBe('nau-duoc');
    expect(nextState('da-thuoc', 'luyen', scoreDish(coffee, []))).toBe('da-thuoc');
  });
});

describe('order and safety of single dishes', () => {
  const by = (id: string) => RECIPES.find((d) => d.id === id)!;
  it('bun cha: taking the patties off before the centre is hot enough fails', () => {
    const d = by('bun-cha'),
      r = perfect(d);
    d.steps.forEach((s, i) =>
      s.checks.forEach((c, j) => {
        if (c.id === 'nhiet') r[i]![j] = 39;
      }),
    );
    const x = scoreDish(d, r);
    expect([x.safe, x.total <= RULES.unsafeCap]).toEqual([false, true]);
  });
  it('goi cuon: dip the paper, lay the filling, then roll', () => {
    const d = by('goi-cuon'),
      i = d.steps.findIndex((s) => s.label.startsWith('Cuốn'));
    expect(needsOf(d, i)).toEqual([i - 1]);
    expect(needsOf(d, i - 1)).toEqual([i - 2]);
  });
  it('ca phe trung: the raw egg warning is on the step that separates the eggs', () =>
    expect(by('ca-phe-trung').steps.filter((s) => s.warn)).toHaveLength(1));
});

describe('a game', () => {
  const d = RECIPES[0]!;
  it('penalises a job chosen too early and stays the same otherwise', () => {
    const s = new Session(d, 'luyen');
    expect(s.choose(5)).toBe(false);
    expect([s.events.wrongOrder, s.done.length, s.running()]).toEqual([1, 0, 95]);
    expect(s.blockers(5)).toEqual([1, 4]);
  });
  it('offers at most three jobs, always with one that can be done', () => {
    const s = new Session(d, 'luyen');
    s.finishStep(0, [{ missing: [], extra: [] }]);
    while (!s.finished) {
      const jobs = s.choices();
      expect(jobs.length).toBeLessThanOrEqual(3);
      const open = jobs.filter((i) => s.canDo(i));
      expect(open.length).toBeGreaterThan(0);
      expect(s.choose(open[0]!)).toBe(true);
      s.finishStep(open[0]!, perfect(d)[open[0]!]!);
    }
    expect([s.score().total, s.events.wrongOrder]).toEqual([100, 0]);
  });
  it('practises the chosen steps in order and without penalties', () => {
    const s = new Session(d, 'hoc', [3, 5]);
    expect([s.canDo(5), s.choose(5), s.events.wrongOrder, s.available()]).toEqual([false, false, 0, [3]]);
    s.finishStep(3, []);
    expect(s.available()).toEqual([5]);
  });
  it('survives save and load, and drops a broken or outdated save', () => {
    const s = new Session(d, 'thi');
    s.finishStep(0, [{ missing: ['Gừng'], extra: [] }]);
    s.events.peeks = 1;
    const j = JSON.parse(JSON.stringify(s.save()));
    const b = Session.load(d, j)!;
    expect([b.done, b.events, b.running()]).toEqual([[0], s.events, s.running()]);
    expect(Session.load(d, { ...j, recipeV: 99 })).toBeNull();
    expect(Session.load(d, { ...j, results: {} })).toBeNull();
    expect(Session.load(d, { ...j, done: [42] })).toBeNull();
  });
});
