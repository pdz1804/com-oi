import { describe, expect, it } from 'vitest';
import { RECIPES } from '../src/data/recipes.ts';
import { explain, goal, lookOf, maxOf, minutes, num, say, snap, stepOf } from '../src/ui/format.ts';
import type { Dish, Results } from '../src/data/types.ts';
import { lossOf, scoreDish } from '../src/engine/scoring.ts';

describe('measuring and display', () => {
  for (const d of RECIPES)
    for (const c of d.steps.flatMap((s) => s.checks)) {
      if (c.k === 'num')
        it(`${d.id}: ${c.what} can reach the exact target`, () => {
          const s = stepOf(c);
          expect(snap(c.target, s)).toBe(c.target);
          if (c.atLeast) {
            expect(maxOf(c)).toBe(c.ok[1]);
            expect(goal(c)).toMatch(/^ít nhất/);
          } else expect(maxOf(c)).toBeGreaterThan(c.ok[1]);
          let hits = 0;
          for (let v = 0; v <= maxOf(c) + 1e-9; v = snap(v + s, s)) if (lossOf(c, v) === 0) hits++;
          expect(hits).toBeGreaterThan(0);
          expect(say(c, c.target)).toContain(num(c.target, c.unit));
          expect(goal(c)).toContain(c.unit);
        });
      if (c.k === 'cue')
        it(`${d.id}: ${c.what} shows the look that matches the score`, () => {
          expect([lookOf(c, 0), lookOf(c, 50)]).toEqual([c.looks[0], c.looks[1]]);
          if (c.looks[2]) expect(lookOf(c, 100)).toBe(c.looks[2]);
          expect([lossOf(c, c.ok[0]), lookOf(c, c.ok[0]), lookOf(c, c.ok[1])]).toEqual([0, c.looks[1], c.looks[1]]);
          expect(lookOf(c, c.ok[0] - 1)).toBe(c.looks[0]);
        }); // the right look must mean the right score
    }
  it('numbers are written the Vietnamese way', () =>
    expect([num(1.5, 'mc'), num(0.75, 'giờ'), num(5.7, 'lít'), num(2, 'mc'), num(0, 'mc'), num(NaN)]).toEqual([
      '1½',
      '¾',
      '5,7',
      '2',
      '0',
      'chưa làm',
    ]));
});

describe('the score sheet', () => {
  const nothingDone = (d: Dish): Results => d.steps.map(() => []);
  for (const d of RECIPES)
    it(`${d.id}: every deduction says what you did, what is right and why`, () => {
      const score = scoreDish(d, nothingDone(d), { wrongOrder: 2, hints: 1, peeks: 1 });
      for (const line of score.lines) {
        const text = explain(d, line);
        for (const part of Object.values(text)) {
          expect(part.trim(), `${line.type} ${line.label}`).not.toBe('');
          expect(part).not.toMatch(/undefined|NaN|null|\[object/);
        }
      }
      const penalties = score.lines.filter((l) => l.type === 'wrong-order').map((l) => explain(d, l).got);
      expect(penalties).toEqual(['2 lần']);
    });
  it('names missing and extra ingredients', () => {
    const tray = RECIPES[0]!.steps[0]!.checks[0]!;
    expect(say(tray, { missing: ['Gừng'], extra: ['Tôm'] })).toBe('thiếu Gừng; thừa Tôm');
    expect(say(tray, { missing: [], extra: [] })).toBe('đủ món');
  });
  it('writes cooking times in hours and minutes', () =>
    expect([minutes(45), minutes(60), minutes(95)]).toEqual(['45 phút', '1 giờ', '1 giờ 35']));
});
