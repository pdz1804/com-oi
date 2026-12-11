// Cook every dish without a mistake: the score must be 100. `ALL_MODES=1` adds the Learn and Practice modes.
import { RECIPES } from '../../src/data/recipes.ts';
import type { Mode } from '../../src/data/types.ts';
import { play, start, test, total } from './player.ts';

const modes: Mode[] = process.env.ALL_MODES ? ['thi', 'luyen', 'hoc'] : ['thi'];
for (const mode of modes)
  for (const dish of RECIPES)
    test(`${dish.id} in ${mode} mode scores 100`, async ({ game }) => {
      await start(game, dish.id, mode);
      await play(game, dish, { mode });
      await (await total(game)).toHaveText('100');
    });
