// In nhanh tình trạng dữ liệu món: node scripts/check-data.ts
import { RECIPES } from '../src/data/recipes.ts';

const props = new Set<string>();
for (const d of RECIPES) {
  const all = d.steps.flatMap((s) => s.checks);
  const first = d.steps[0]!.checks[0]!;
  const tray = first.k === 'pick' ? first.need.length + first.decoys.length : 0;
  console.log(
    d.id.padEnd(20),
    'điểm',
    all.reduce((a, c) => a + c.pts, 0),
    '· cốt lõi',
    all.filter((c) => c.core).length,
    '· bước',
    d.steps.length,
    '· khay',
    tray,
  );
  for (const s of d.steps) {
    for (const p of [...(s.fx.has ?? []), ...(s.fx.add ?? [])]) props.add(p);
    for (const c of s.checks) if (c.k === 'pick') for (const p of [...c.need, ...c.decoys]) props.add(p);
  }
}
console.log(`\n${props.size} đạo cụ: ${[...props].sort((a, b) => a.localeCompare(b, 'vi')).join(', ')}`);
