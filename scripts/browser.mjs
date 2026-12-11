// Opens the running game (`pnpm dev`) in Chrome with the graphics card on, for the scripts in this folder.
import { chromium } from '@playwright/test';

export const DEV_URL = process.env.COM_OI_DEV_URL ?? 'http://localhost:5188/';

export async function openBrowser() {
  const args = ['--enable-gpu', '--ignore-gpu-blocklist'];
  if (process.platform === 'win32') args.push('--use-angle=d3d11');
  return chromium.launch({ channel: 'chrome', args });
}

export async function openPage(browser, { path = '', url = DEV_URL, width = 1280, height = 800, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, ...options });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text().slice(0, 600)));
  await page.goto(new URL(path, url).href);
  await page.waitForFunction('window.ready', null, { timeout: 90_000 });
  return page;
}

/** Jump straight to one step of a dish. Needs the dev server, because it imports the source files. */
export const openStep = (page, dish, step) =>
  page.evaluate(
    async ([id, i]) => {
      const { openCook } = await import('/src/ui/cook.ts');
      const { Session } = await import('/src/engine/session.ts');
      const { dishById } = await import('/src/data/recipes.ts');
      openCook(comOi, new Session(dishById(id), 'hoc', i === undefined ? null : [i]));
    },
    [dish, step],
  );

export const recipes = (page) =>
  page.evaluate(async () =>
    (await import('/src/data/recipes.ts')).RECIPES.map((d) => ({
      id: d.id,
      steps: d.steps.map((s) => ({ label: s.label, checks: s.checks.map((c) => c.k) })),
    })),
  );
