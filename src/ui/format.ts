// Numbers, units and explanations shown to the player.
import { HEAT } from '../data/recipes.ts';
import type { Check, Cue, Dish, Num, PickResult } from '../data/types.ts';
import type { Line } from '../engine/scoring.ts';

export const isTime = (u: string) => u === 'giây' || u === 'phút' || u === 'giờ';
/** Measuring increment, fine enough to always reach the exact target. */
export function stepOf(c: Num): number {
  switch (c.unit) {
    case 'ml':
      return c.target >= 300 ? 10 : 5;
    case 'g':
      return c.target > 50 ? 5 : 1;
    case 'mc':
    case 'mcf':
    case 'giờ':
      return 0.25;
    case 'lít':
      return 0.1;
    case 'cm':
      return 0.5;
    case 'giây':
      return c.target <= 10 ? 0.5 : 5;
    case 'phút':
      return c.target <= 10 ? 0.5 : c.target > 25 ? 5 : 1;
    default:
      return 1;
  }
}
/** Largest value on offer: goes past the right range without giving it away. */
export function maxOf(c: Num): number {
  if (c.atLeast) return c.ok[1];
  const s = stepOf(c),
    m = Math.min(c.bad[1], c.ok[1] * 2.6);
  return Math.max(Math.ceil(m / s) * s, c.ok[1] + s * 2);
}
export const snap = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(3));
export function num(v: number, unit = ''): string {
  if (!Number.isFinite(v)) return 'chưa làm';
  if (unit === 'mc' || unit === 'mcf' || unit === 'giờ') {
    const w = Math.floor(v + 1e-6),
      f = Math.round((v - w) * 4);
    if (Math.abs(v * 4 - Math.round(v * 4)) < 0.01) return `${w || !f ? w : ''}${['', '¼', '½', '¾'][f] ?? ''}`;
  }
  return String(Number(v.toFixed(2))).replace('.', ',');
}
export const UNIT_NOTE: Record<string, string> = { mc: 'muỗng canh (15 ml)', mcf: 'muỗng cà phê (5 ml)' };
export const unitName = (u: string) => (u === 'mc' ? 'muỗng canh' : u === 'mcf' ? 'muỗng cà phê' : u);
/** Which look the cue is at. Says what is seen, never whether it is right. */
export const lookOf = (c: Cue, v: number) => c.looks[v < c.ok[0] ? 0 : v > c.ok[1] && c.looks[2] ? 2 : 1]!;
/** Lower only the first letter and keep symbols such as °C. */
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export function say(c: Check, r: unknown): string {
  switch (c.k) {
    case 'pick': {
      const p = r as PickResult;
      return (
        [p.missing.length && `thiếu ${p.missing.join(', ')}`, p.extra.length && `thừa ${p.extra.join(', ')}`]
          .filter(Boolean)
          .join('; ') || 'đủ món'
      );
    }
    case 'num':
      return Number.isFinite(r) ? `${num(r as number, c.unit)} ${c.unit}` : 'chưa làm';
    case 'heat':
      return Number.isFinite(r) ? `lửa ${HEAT[r as number]!.toLowerCase()}` : 'chưa chỉnh';
    case 'cue':
      return Number.isFinite(r) ? low(lookOf(c, r as number)) : 'chưa làm';
    case 'act':
      return r === true ? low(c.what) : 'làm cách khác';
  }
}
export function goal(c: Check): string {
  switch (c.k) {
    case 'pick':
      return `đủ ${c.need.length} món, không thừa`;
    case 'num':
      if (c.atLeast) return `ít nhất ${num(c.ok[0], c.unit)} ${c.unit}`;
      return c.ok[0] === c.ok[1]
        ? `${num(c.target, c.unit)} ${c.unit}`
        : `${num(c.ok[0], c.unit)}-${num(c.ok[1], c.unit)} ${c.unit}`;
    case 'heat':
      return `lửa ${[c.target, ...(c.also ?? [])]
        .sort()
        .map((x) => HEAT[x]!.toLowerCase())
        .join(' hoặc ')}`;
    case 'cue':
      return low(c.looks[1]);
    case 'act':
      return low(c.what);
  }
}
export function explain(d: Dish, l: Line): { title: string; got: string; want: string; why: string } {
  if (l.type === 'step') {
    const c = d.steps[l.step!]!.checks[l.check!]!;
    return {
      title:
        c.k === 'pick' || c.k === 'act'
          ? l.label
          : c.k === 'heat'
            ? `${l.label}: lửa`
            : `${l.label}: ${c.what.charAt(0).toLowerCase()}${c.what.slice(1)}`,
      got: say(c, l.got),
      want: goal(c),
      why: l.why,
    };
  }
  const times =
    typeof l.got === 'number' && ['wrong-order', 'hint', 'peek'].includes(l.type) ? `${l.got} lần` : String(l.got);
  return {
    title: l.label,
    got: l.type === 'unsafe-cap' ? `đang được ${String(l.got)}` : times,
    want: String(l.target).charAt(0).toLowerCase() + String(l.target).slice(1),
    why: l.why,
  };
}
export const minutes = (m: number) =>
  m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60}` : ''}` : `${m} phút`;
