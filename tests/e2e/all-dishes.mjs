// Nấu trọn 11 món ở chế độ Thi, làm đúng hết thì phải được 100: node tests/e2e/all-dishes.mjs [mode] [món,món]
import { RECIPES } from '../../src/data/recipes.ts';
import { launch, open, play, start, total } from './player.mjs';
const mode = process.argv[2] ?? 'thi',
  only = process.argv[3]?.split(',');
const b = await launch();
const list = RECIPES.filter((d) => !only || only.includes(d.id));
let bad = 0;
await Promise.all(
  [0, 1, 2].map(async (w) => {
    for (const [i, d] of list.entries())
      if (i % 3 === w) {
        const p = await open(b);
        try {
          await start(p, d.id, mode);
          await play(p, d, { mode });
          const t = await total(p),
            st = await p.textContent('.len .the');
          const ok = t === 100 && !p.errors.length;
          if (!ok) bad++;
          console.log(ok ? 'ĐẠT ' : 'HỎNG', d.id, t, st, p.errors.join(' | '));
        } catch (e) {
          bad++;
          console.log('HỎNG', d.id, e.message.split('\n')[0], p.errors.join(' | '));
          await p.screenshot({ path: `${process.env.TEMP}/hong-${d.id}.png` });
        }
        await p.context().close();
      }
  }),
);
await b.close();
console.log(bad ? `${bad} món hỏng` : `Cả ${list.length} món đạt 100`);
process.exit(bad ? 1 : 0);
