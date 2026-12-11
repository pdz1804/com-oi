// Luật chấm điểm và tiến độ. Thuần tính toán, không đụng giao diện.
import type { Band, Check, Dish, Mode, PickResult, Results } from '../data/types.ts';

export const RULES = {
  wrongOrder: 5,
  wrongOrderMax: 20,
  hint: 2,
  hintMax: 10,
  peek: 5,
  peekMax: 15,
  unsafe: 15,
  unsafeCap: 59,
  pickEach: 4,
  pass: 60,
  good: 75,
  great: 90,
  mastery: 80,
} as const;

export interface Events {
  wrongOrder?: number;
  hints?: number;
  peeks?: number;
}
export type PenaltyType = 'wrong-order' | 'hint' | 'peek' | 'unsafe' | 'unsafe-cap' | 'floor';
/** Một dòng trừ điểm: bạn làm gì (got), đúng là gì (target), vì sao (why), trừ bao nhiêu (lost). */
export interface Line {
  type: 'step' | PenaltyType;
  step?: number;
  check?: number;
  label: string;
  what?: string;
  got: unknown;
  target: unknown;
  why: string;
  lost: number;
}
export interface Score {
  total: number;
  stars: 0 | 1 | 2 | 3;
  lines: Line[];
  safe: boolean;
  coreOk: boolean;
  clean: boolean;
}

const PENALTY: Record<PenaltyType, { label: string; target: string; why: string }> = {
  'wrong-order': {
    label: 'Sai thứ tự',
    target: 'Làm đúng trình tự của công thức',
    why: 'Thứ tự quyết định món nào chín tới, món nào bị nhũn.',
  },
  hint: { label: 'Bấm gợi ý', target: 'Tự nhớ bước tiếp theo', why: 'Luyện là để nhớ dần mà không cần nhắc.' },
  peek: { label: 'Mở công thức', target: 'Nấu không nhìn công thức', why: 'Thi là để biết bạn đã thuộc món này chưa.' },
  unsafe: { label: 'Lỗi an toàn', target: 'Nấu chín đủ trước khi dọn', why: 'Món chưa chín có thể gây ngộ độc.' },
  'unsafe-cap': {
    label: 'Món không an toàn thì không đạt',
    target: `Tối đa ${RULES.unsafeCap} điểm`,
    why: 'Ngon mấy mà ăn không an toàn thì vẫn phải nấu lại.',
  },
  floor: { label: 'Điểm không xuống dưới 0', target: '0', why: 'Phần trừ quá 100 được bỏ qua.' },
};

export const STATES = { 'chua-nau': 0, 'da-thu': 10, 'da-hoc': 30, 'nau-duoc': 60, 'da-thuoc': 100 } as const;
export type DishState = keyof typeof STATES;
export const STATE_NAME: Record<DishState, string> = {
  'chua-nau': 'Chưa nấu',
  'da-thu': 'Đã thử',
  'da-hoc': 'Đã học',
  'nau-duoc': 'Nấu được',
  'da-thuoc': 'Đã thuộc',
};

/** Trong khoảng ok: đủ điểm. Từ mép ok ra giới hạn bad: giảm đều về 0. */
export function bandShare(v: number, ok: Band, bad: Band): number {
  if (!Number.isFinite(v)) return 0;
  if (v >= ok[0] && v <= ok[1]) return 1;
  if (v <= bad[0] || v >= bad[1]) return 0;
  return v < ok[0] ? (v - bad[0]) / (ok[0] - bad[0]) : (bad[1] - v) / (bad[1] - ok[1]);
}

/** Kết quả thiếu hoặc hỏng luôn thành "chưa làm", không bao giờ thành điểm tốt và không làm sập bảng điểm. */
function cleanOne(c: Check, r: unknown): PickResult | number | boolean {
  if (c.k === 'pick') {
    const p = r as PickResult | undefined;
    return Array.isArray(p?.missing) && Array.isArray(p?.extra) ? p : { missing: [...c.need], extra: [] };
  }
  if (c.k === 'act') return r === true;
  return typeof r === 'number' && Number.isFinite(r) ? r : NaN;
}

/** Số điểm nguyên bị mất ở một lần chấm. */
export function lossOf(c: Check, raw: unknown): number {
  const r = cleanOne(c, raw);
  if (c.k === 'pick') {
    const p = r as PickResult;
    return Math.min(c.pts, (p.missing.length + p.extra.length) * RULES.pickEach);
  }
  let share: number;
  if (c.k === 'heat') share = c.also?.includes(r as number) ? 1 : ([1, 0.5][Math.abs((r as number) - c.target)] ?? 0);
  else if (c.k === 'act') share = r ? 1 : 0;
  else share = bandShare(r as number, c.ok, c.bad);
  return share === 1 ? 0 : Math.max(1, Math.round(c.pts * (1 - share)));
}

export function hazardsOf(dish: Dish, results: Results) {
  const val: Record<string, number> = {};
  dish.steps.forEach((s, i) =>
    s.checks.forEach((c, j) => {
      if (c.id) val[c.id] = cleanOne(c, results?.[i]?.[j]) as number;
    }),
  );
  // Viết dạng phủ định để giá trị thiếu hoặc NaN luôn bị coi là không an toàn.
  return dish.hazards.filter(
    (h) => !(h.ids.reduce((a, id) => a + val[id]!, 0) >= h.min) || (h.heat !== undefined && !(val[h.heat]! >= 1)),
  );
}

/** lines: mọi khoản bị trừ, xếp từ nhiều đến ít. 100 - tổng(lines.lost) luôn bằng total. */
export function scoreDish(dish: Dish, results: Results, events: Events = {}): Score {
  const n = (k: keyof Events) => Math.max(0, Math.trunc(Number(events[k]) || 0));
  const lines: Line[] = [];
  let coreOk = true;
  dish.steps.forEach((s, i) =>
    s.checks.forEach((c, j) => {
      const r = results?.[i]?.[j],
        lost = lossOf(c, r);
      if (c.core && lost > c.pts / 2) coreOk = false;
      if (lost)
        lines.push({
          type: 'step',
          step: i,
          check: j,
          label: s.label,
          what: c.what ?? 'Nguyên liệu',
          got: cleanOne(c, r),
          target: c.k === 'pick' ? c.need : c.k === 'act' ? true : c.target,
          why: s.why,
          lost,
        });
    }),
  );
  const add = (type: PenaltyType, lost: number, got: unknown) => {
    if (lost) lines.push({ type, got, ...PENALTY[type], lost });
  };
  add('wrong-order', Math.min(n('wrongOrder') * RULES.wrongOrder, RULES.wrongOrderMax), n('wrongOrder'));
  add('hint', Math.min(n('hints') * RULES.hint, RULES.hintMax), n('hints'));
  add('peek', Math.min(n('peeks') * RULES.peek, RULES.peekMax), n('peeks'));
  const unsafe = hazardsOf(dish, results);
  unsafe.forEach((h) => add('unsafe', RULES.unsafe, h.msg));
  const raw = 100 - lines.reduce((a, l) => a + l.lost, 0);
  if (unsafe.length && raw > RULES.unsafeCap) add('unsafe-cap', raw - RULES.unsafeCap, raw);
  if (raw < 0) add('floor', raw, raw); // trả lại phần âm để tổng không dưới 0
  lines.sort((a, b) => b.lost - a.lost);
  const total = 100 - lines.reduce((a, l) => a + l.lost, 0);
  const stars = total >= RULES.great ? 3 : total >= RULES.good ? 2 : total >= RULES.pass ? 1 : 0;
  return { total, stars, lines, safe: unsafe.length === 0, coreOk, clean: !n('wrongOrder') && !n('peeks') };
}

/** Trạng thái món sau một ván đã nấu xong. Không bao giờ tụt hạng. */
export function nextState(prev: DishState, mode: Mode, r: Score): DishState {
  let s: DishState = 'da-thu';
  if (mode === 'hoc') s = 'da-hoc';
  if (r.safe && ((mode === 'luyen' && r.total >= RULES.good) || (mode === 'thi' && r.total >= RULES.pass)))
    s = 'nau-duoc';
  if (mode === 'thi' && r.safe && r.clean && r.coreOk && r.total >= RULES.mastery) s = 'da-thuoc';
  return STATES[s] > STATES[prev] ? s : prev;
}
