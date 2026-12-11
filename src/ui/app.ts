import type { Stage } from '../scene/stage.ts';
import type { Store } from '../engine/store.ts';
import type { Sound } from './sound.ts';

export interface App {
  stage: Stage;
  store: Store;
  sound: Sound;
  root: HTMLElement;
  /** Replace the screen. `cleanup` runs when this screen is left. */
  show(el: HTMLElement, leave?: () => void): void;
  menu(id?: string): void;
}
/** Free area for the 3D subject: follow the position of an element and report it to the stage. */
export function followFrame(app: App, el: HTMLElement, pad = 0): () => void {
  const f = () => {
    const r = el.getBoundingClientRect();
    if (r.width && r.height)
      app.stage.setFrame({ x: r.x + pad, y: r.y + pad, w: r.width - pad * 2, h: r.height - pad * 2 });
  };
  const ro = new ResizeObserver(f);
  ro.observe(el);
  ro.observe(document.documentElement);
  addEventListener('resize', f);
  requestAnimationFrame(f);
  return () => {
    ro.disconnect();
    removeEventListener('resize', f);
  };
}
