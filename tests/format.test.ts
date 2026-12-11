import { describe, expect, it } from 'vitest';
import { RECIPES } from '../src/data/recipes.ts';
import { goal, lookOf, maxOf, num, say, snap, stepOf } from '../src/ui/format.ts';
import { lossOf } from '../src/engine/scoring.ts';

describe('đong và hiển thị', () => {
  for (const d of RECIPES)
    for (const c of d.steps.flatMap((s) => s.checks)) {
      if (c.k === 'num')
        it(`${d.id}: ${c.what} chỉnh được đúng lượng chuẩn`, () => {
          const s = stepOf(c);
          expect(snap(c.target, s)).toBe(c.target);
          expect(maxOf(c)).toBeGreaterThan(c.ok[1]);
          let hits = 0;
          for (let v = 0; v <= maxOf(c) + 1e-9; v = snap(v + s, s)) if (lossOf(c, v) === 0) hits++;
          expect(hits).toBeGreaterThan(0);
          expect(say(c, c.target)).toContain(num(c.target, c.unit));
          expect(goal(c)).toContain(c.unit);
        });
      if (c.k === 'cue')
        it(`${d.id}: ${c.what} đọc đúng ba mức`, () => {
          expect([lookOf(c, 0), lookOf(c, 50)]).toEqual([c.looks[0], c.looks[1]]);
          if (c.looks[2]) expect(lookOf(c, 100)).toBe(c.looks[2]);
          expect([lossOf(c, c.ok[0]), lookOf(c, c.ok[0]), lookOf(c, c.ok[1])]).toEqual([0, c.looks[1], c.looks[1]]);
          expect(lookOf(c, c.ok[0] - 1)).toBe(c.looks[0]);
        }); // hình đúng thì điểm đúng
    }
  it('viết số kiểu Việt', () =>
    expect([num(1.5, 'mc'), num(0.75, 'giờ'), num(5.7, 'lít'), num(2, 'mc'), num(0, 'mc'), num(NaN)]).toEqual([
      '1½',
      '¾',
      '5,7',
      '2',
      '0',
      'chưa làm',
    ]));
});
