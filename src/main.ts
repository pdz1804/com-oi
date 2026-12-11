import '@fontsource/dela-gothic-one/vietnamese-400.css';
import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-400.css';
import '@fontsource/be-vietnam-pro/latin-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-800.css';
import '@fontsource/be-vietnam-pro/latin-800.css';
import './ui/style.css';
import { RECIPES } from './data/recipes.ts';
import { Store } from './engine/store.ts';
import { Stage } from './scene/stage.ts';
import type { App } from './ui/app.ts';
import { openMenu } from './ui/menu.ts';
import { Sound } from './ui/sound.ts';

const ids = RECIPES.map((d) => d.id),
  store = new Store(),
  sound = new Sound(),
  root = document.getElementById('ui')!;
sound.on = store.file.opts.sound;
// Bottle and can labels are painted with the web fonts, so the scene waits for them, but not for long.
await Promise.race([
  Promise.all([
    document.fonts.load('40px "Dela Gothic One"', 'Nước mắm ƯỚẮ'),
    document.fonts.load('16px "Be Vietnam Pro"', 'Cơm Ơi'),
  ]),
  new Promise((r) => setTimeout(r, 2500)),
]);
const stage = new Stage(document.getElementById('san-khau') as HTMLCanvasElement);
const still = matchMedia('(prefers-reduced-motion: reduce)');
stage.calm = still.matches || store.file.opts.calm;
still.addEventListener('change', () => {
  stage.calm = still.matches || store.file.opts.calm;
});
document.documentElement.classList.toggle('khong-3d', !stage.ok);
document.documentElement.classList.toggle('tinh', stage.calm);

let leave: (() => void) | undefined;
const app: App = {
  stage,
  store,
  sound,
  root,
  show(el, off) {
    leave?.();
    leave = off;
    document.querySelectorAll('dialog').forEach((d) => d.close());
    root.replaceChildren(el);
  },
  menu(id) {
    openMenu(app, id);
  },
};
for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, () => sound.unlock());
addEventListener('resize', () => stage.resize());
openMenu(app);
// Open the curtain only once the UI has reported its free area and the first 3D frame is drawn.
const frame = () => new Promise((r) => requestAnimationFrame(r));
await frame();
await frame();
await stage.ready();
stage.start();
await frame();
await frame();
await frame();
document.documentElement.classList.add('mo-man');
document.getElementById('cho')?.remove();
void store.connect(ids);
void stage.prepare(RECIPES);
Object.assign(window, { ready: true, comOi: app });
