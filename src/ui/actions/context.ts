// What every kind of cooking action needs from the cooking screen.
import type { Check, Step } from '../../data/types.ts';
import type { Stage } from '../../scene/stage.ts';
import type { Sound } from '../sound.ts';

export type Tone = 'tot' | 'vua' | 'hu' | 'thuong';

export interface Kitchen {
  stage: Stage;
  sound: Sound;
  /** Learn mode (or practice): targets and explanations are on show, a step can be redone. */
  learn: boolean;
  /** Exam mode: no feedback until the score sheet. */
  exam: boolean;
  /** Aborted when the player leaves the kitchen. */
  signal: AbortSignal;
  panel: HTMLElement;
  /** Layer over the 3D tray that holds the name tags. */
  tags: HTMLElement;
  /** Replace the content of the control panel. */
  put: (...nodes: (Node | null | false)[]) => void;
  /** Resolves on the next click of a button, rejects when the player leaves. */
  press: (button: HTMLElement) => Promise<void>;
  focus: (element: HTMLElement) => void;
  notify: (text: string, tone: Tone, ms?: number) => void;
  /** What the hint button does for the current action. Null turns the button off. */
  setHint: (hint: (() => void) | null) => void;
  /** What a tap on an ingredient in the 3D tray does. */
  onTrayTap: (tap: ((name: string) => void) | null) => void;
  /** True while a dialog is open: every clock in the kitchen stops. */
  paused: () => boolean;
  /** Boiling or frying sound for a hot step, strength 0 to 1. */
  ambient: (step: Step, strength: number) => void;
  title: (step: Step, check: Check, index: number) => HTMLElement;
  /** Food-safety note, plus the target and the how-to in Learn mode. */
  guide: (step: Step, check: Check) => (Node | null)[];
  /** Offer the how-to text of a step behind the hint button. */
  offerHowTo: (step: Step) => void;
}

/** The player left the kitchen: ends every pending action quietly. */
export const leaving = () => new DOMException('left the kitchen', 'AbortError');

export function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
