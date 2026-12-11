// One game: which steps are open, what was done, what was penalised. Never touches the UI.
import type { CheckResult, Dish, Mode, Results } from '../data/types.ts';
import { scoreDish, type Events, type Score } from './scoring.ts';

export interface SavedRun {
  dish: string;
  recipeV: number;
  mode: Mode;
  done: number[];
  results: Record<string, CheckResult[]>;
  events: Required<Events>;
}

export const needsOf = (dish: Dish, i: number): number[] =>
  dish.steps[i]!.need ?? dish.steps.flatMap((s, k) => (s.g < dish.steps[i]!.g ? [k] : []));

export class Session {
  readonly dish: Dish;
  readonly mode: Mode;
  /** Practise only these steps: no score, nothing saved. */
  readonly practice: number[] | null;
  done: number[] = [];
  results: Results;
  events: Required<Events> = { wrongOrder: 0, hints: 0, peeks: 0 };

  constructor(dish: Dish, mode: Mode, practice: number[] | null = null) {
    this.dish = dish;
    this.mode = mode;
    this.practice = practice;
    this.results = dish.steps.map(() => []);
  }

  get finished(): boolean {
    return this.remaining().length === 0;
  }
  remaining(): number[] {
    const pool = this.practice ?? this.dish.steps.map((_, i) => i);
    return pool.filter((i) => !this.done.includes(i));
  }
  canDo(i: number): boolean {
    if (this.done.includes(i)) return false;
    return this.practice ? this.remaining()[0] === i : needsOf(this.dish, i).every((k) => this.done.includes(k));
  }
  available(): number[] {
    return this.remaining().filter((i) => this.canDo(i));
  }
  /** Unfinished steps that keep step i closed. */
  blockers(i: number): number[] {
    return needsOf(this.dish, i).filter((k) => !this.done.includes(k));
  }

  /** At most 3 job cards: at least one can be done now, the others belong to later. */
  choices(rand: () => number = Math.random): number[] {
    const can = this.available(),
      later = this.remaining().filter((i) => !can.includes(i));
    const out = [...can.slice(0, 2), ...later.slice(0, 4).sort(() => rand() - 0.5)].slice(0, 3);
    return out.sort(() => rand() - 0.5);
  }
  /** Choose a job. A wrong order is recorded as a penalty and returns false. */
  choose(i: number): boolean {
    if (this.canDo(i)) return true;
    if (!this.practice) this.events.wrongOrder++;
    return false;
  }
  finishStep(i: number, res: CheckResult[]): void {
    if (this.done.includes(i)) return;
    this.results[i] = res;
    this.done.push(i);
  }
  score(): Score {
    return scoreDish(this.dish, this.results, this.events);
  }
  /** Points still in hand: steps not done yet count as nothing lost. */
  running(): number {
    const full = this.score().lines.filter((l) =>
      l.type === 'step'
        ? this.done.includes(l.step!)
        : l.type === 'wrong-order' || l.type === 'hint' || l.type === 'peek',
    );
    return Math.max(0, 100 - full.reduce((a, l) => a + l.lost, 0));
  }

  save(): SavedRun {
    return {
      dish: this.dish.id,
      recipeV: this.dish.v,
      mode: this.mode,
      done: [...this.done],
      events: { ...this.events },
      results: Object.fromEntries(this.done.map((i) => [i, this.results[i]!])),
    };
  }
  static load(dish: Dish, s: SavedRun): Session | null {
    if (
      !s ||
      s.dish !== dish.id ||
      s.recipeV !== dish.v ||
      !Array.isArray(s.done) ||
      !['hoc', 'luyen', 'thi'].includes(s.mode)
    )
      return null;
    const run = new Session(dish, s.mode);
    for (const i of s.done) {
      if (!Number.isInteger(i) || !dish.steps[i] || !Array.isArray(s.results?.[i])) return null;
      run.finishStep(i, s.results[i]);
    }
    for (const k of ['wrongOrder', 'hints', 'peeks'] as const)
      run.events[k] = Math.max(0, Math.trunc(Number(s.events?.[k]) || 0));
    return run.finished ? null : run;
  }
}
