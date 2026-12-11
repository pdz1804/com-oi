// Ghi hồ sơ CPU khi đổi món: in các hàm tốn thời gian nhất
import { chromium } from 'playwright';
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto('http://localhost:5188/');
await p.waitForFunction('window.ready', null, { timeout: 60000 });
console.log(
  'song song:',
  await p.evaluate(() => !!comOi.stage.r.getContext().getExtension('KHR_parallel_shader_compile')),
);
const wait = +(process.argv[2] ?? 0);
await p.waitForTimeout(wait);
console.log('programs', await p.evaluate(() => comOi.stage.r.info.programs.length));
const c = await p.context().newCDPSession(p);
await c.send('Profiler.enable');
await c.send('Profiler.setSamplingInterval', { interval: 500 });
const run = async (name, f) => {
  await c.send('Profiler.start');
  await f();
  await p.waitForTimeout(2500);
  const { profile } = await c.send('Profiler.stop');
  const self = new Map(),
    by = new Map(profile.nodes.map((n) => [n.id, n]));
  profile.samples.forEach((s, i) => {
    const n = by.get(s);
    const k = `${n.callFrame.functionName}|${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber}`;
    self.set(k, (self.get(k) ?? 0) + profile.timeDeltas[i] / 1000);
  });
  console.log('==', name);
  [...self]
    .sort((a, b) => b[1] - a[1])
    .filter(([k]) => !k.startsWith('(idle'))
    .slice(0, 9)
    .forEach(([k, v]) => console.log(v.toFixed(0).padStart(6), k));
};
await run('đổi món', () => p.keyboard.press('ArrowRight'));
await p.click('#vao-bep');
await run('vào bếp', () => p.click('[data-mode=hoc]'));
console.log('programs', await p.evaluate(() => comOi.stage.r.info.programs.length));
await b.close();
