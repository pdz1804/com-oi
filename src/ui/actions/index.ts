// One function per kind of check.
import type { Check, CheckResult, Step } from '../../data/types.ts';
import type { Kitchen } from './context.ts';
import { workByHand } from './hands.ts';
import { setHeat } from './heat.ts';
import { measure } from './measure.ts';
import { pickIngredients } from './pick.ts';
import { watchCue } from './watch.ts';

export function perform(kitchen: Kitchen, step: Step, check: Check, index: number): Promise<CheckResult> {
  switch (check.k) {
    case 'pick':
      return pickIngredients(kitchen, step, check);
    case 'num':
      return measure(kitchen, step, check, index);
    case 'heat':
      return setHeat(kitchen, step, check, index);
    case 'cue':
      return watchCue(kitchen, step, check, index);
    case 'act':
      return workByHand(kitchen, step, check, index);
  }
}
