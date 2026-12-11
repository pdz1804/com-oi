// An automatic player that presses only what a person can press on the screen.
import { expect, type Page, test as base } from '@playwright/test';
import type { Check, Dish, Mode } from '../../src/data/types.ts';
import { needsOf } from '../../src/engine/session.ts';

/** `page` opens the game, waits until it is ready, and fails the test if the page reports any error. */
export const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      // Without WebGL the browser itself logs that the context could not be created.
      if (m.type() === 'error' && !/WebGL/.test(m.text())) errors.push(m.text());
    });
    await page.goto('./');
    await ready(page);
    await use(page);
    expect(errors, 'the page must not report errors').toEqual([]);
  },
});

export const ready = (page: Page) => page.waitForFunction('window.ready', null, { timeout: 120_000 });

export async function start(page: Page, dish: string, mode: Mode) {
  await page.click(`.mon[data-id="${dish}"]`);
  await page.click('#vao-bep');
  await page.click(`[data-mode="${mode}"]`);
}

export const total = async (page: Page) => {
  await page.waitForSelector('.ket-qua');
  return expect(page.locator('.tong b'));
};

/** An answer for one check: names for `pick`, a number for the others, a method for `act`. */
type Answer = string[] | number | string;
interface Plan {
  mode: Mode;
  /** Return a wrong answer on purpose, or nothing to do the check right. */
  wrong?: (step: number, check: Check) => Answer | undefined;
  /** Leave before this step. */
  stopBefore?: number;
  /** Once, choose a job that is not open yet. */
  wrongOrder?: boolean;
  /** Steps finished before the page was loaded again. */
  done?: Set<number>;
  onCheck?: (check: Check) => Promise<void>;
}

const state = (page: Page) =>
  page.evaluate(() => {
    const panel = document.querySelector<HTMLElement>('.bang');
    return {
      over: !!document.querySelector('.ket-qua, dialog.nghi'),
      step: panel?.dataset.step ?? '',
      check: panel?.dataset.check ?? '',
    };
  });

/** Play until the score sheet, the end of a practice, or `stopBefore`. Returns the finished steps. */
export async function play(page: Page, dish: Dish, plan: Plan): Promise<Set<number>> {
  const { mode, wrong = () => undefined, stopBefore, onCheck, done = new Set<number>() } = plan;
  let choseWrong = !plan.wrongOrder;
  for (;;) {
    await page.waitForFunction(() => {
      const panel = document.querySelector<HTMLElement>('.bang');
      return document.querySelector('.ket-qua, dialog.nghi') || panel?.dataset.step === 'chon' || panel?.dataset.check;
    });
    const now = await state(page);
    if (now.over) return done;

    if (now.step === 'chon') {
      const jobs = await page.$$eval('.viec:not(:disabled)', (cards) =>
        cards.map((card) => Number((card as HTMLElement).dataset.step)),
      );
      const open = jobs.filter((i) => needsOf(dish, i).every((k) => done.has(k)));
      const closed = jobs.filter((i) => !open.includes(i));
      if (!choseWrong && closed.length) {
        choseWrong = true;
        await page.click(`.viec[data-step="${closed[0]}"]`);
        await page.waitForSelector('.viec.sai');
      }
      await page.click(`.viec[data-step="${open[0]}"]`);
      await page.waitForFunction(() => document.querySelector<HTMLElement>('.bang')?.dataset.step !== 'chon');
      continue;
    }

    const i = Number(now.step);
    const j = Number(now.check);
    if (i === stopBefore) return done;
    const step = dish.steps[i]!;
    const check = step.checks[j]!;
    const answer = wrong(i, check);
    await onCheck?.(check);
    await perform(page, check, answer, mode);
    await page.waitForFunction(
      ([s, c]) => {
        const panel = document.querySelector<HTMLElement>('.bang');
        return (
          document.querySelector('.ket-qua, dialog.nghi') || panel?.dataset.step !== s || panel?.dataset.check !== c
        );
      },
      [now.step, now.check],
    );
    if (answer !== undefined && mode !== 'thi') await page.click('#tiep');
    if (j === step.checks.length - 1) done.add(i);
  }
}

async function perform(page: Page, check: Check, answer: Answer | undefined, mode: Mode) {
  switch (check.k) {
    case 'pick':
      for (const name of (answer as string[] | undefined) ?? check.need) await page.click(`.nhan[data-ten="${name}"]`);
      await page.click('#xong');
      return;
    case 'num':
      await page.locator('.thuoc input').evaluate(
        (input: HTMLInputElement, value) => {
          input.value = value === 'least' ? input.step : String(value);
          input.dispatchEvent(new Event('input'));
        },
        (answer as number | string | undefined) ?? check.target,
      );
      await page.click('#xong');
      return;
    case 'heat':
      await page.click(`.lua[data-lua="${Number(answer ?? check.target)}"]`);
      await page.click('#xong');
      return;
    case 'cue': {
      await page.click('#bat-dau');
      // Watching and stopping happen inside the page, so a slow test machine cannot miss the moment.
      await page.evaluate(
        (moment) =>
          new Promise<void>((stopped) => {
            const look = () => {
              const seen = Number(document.querySelector<HTMLElement>('.canh')?.dataset.v ?? -1);
              if (seen < moment) return void requestAnimationFrame(look);
              document.querySelector<HTMLElement>('#xong')!.click();
              stopped();
            };
            look();
          }),
        Number(answer ?? 50),
      );
      return;
    }
    case 'act':
      if (mode !== 'hoc') await page.click(`.viec[data-cach="${(answer as string | undefined) ?? check.what}"]`);
      // Whoever chooses not to measure has no thermometer to insert.
      if (answer !== undefined && check.g === 'probe') return;
      await page.focus('#ban-tay');
      for (let k = 0; k < 14 && (await page.$('#ban-tay')) && (await state(page)).check; k++)
        await page.keyboard.press('Enter');
  }
}
