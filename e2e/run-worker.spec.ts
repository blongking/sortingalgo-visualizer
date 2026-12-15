import { test, expect, type Page } from '@playwright/test';
import { gotoApp } from './goto';

// Runs of big arrays are recorded in a Web Worker (src/modules/sorting/runs.ts), so making one never
// freezes the page: no task on the main thread may take over 50 ms (Phase 2). Reversed quick sort at
// 400 items is the slowest run there is (it took 630 ms on the main thread in Node before the worker).

test.skip(({ browserName }) => browserName !== 'chromium', 'long tasks are only reported by Chromium');
// Phones offer at most 200 bars; 400 is a desktop size.
test.skip(({ isMobile }) => isMobile, 'a desktop size');

const LONG_TASK_MS = 50;

/** Starts collecting the main thread's long tasks; the returned function gives their durations so far. */
const watchLongTasks = async (page: Page) => {
  await page.evaluate(() => {
    const w = window as unknown as { longTasks: number[] };
    w.longTasks = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) w.longTasks.push(Math.round(entry.duration));
    }).observe({ type: 'longtask' });
  });
  return () => page.evaluate(() => (window as unknown as { longTasks: number[] }).longTasks);
};

/** The stage's label says where the run is: "Array of 400 items, step 0 of 120600." */
const stage = (page: Page, step: RegExp) => page.getByRole('img', { name: step });
/** Waits until the run on stage is the whole run, not the pending input alone (one frame). */
const runIsThere = (page: Page) => expect(stage(page, /step 0 of \d{4,}\./)).toBeVisible();

test('building a run of 400 items never blocks the main thread for more than 50 ms', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
  await gotoApp(page, '/quick-sort?size=400&input=reversed&mode=bars');
  await runIsThere(page);
  const longTasks = await watchLongTasks(page);

  // A new array three times: each one is a fresh run of reversed quick sort at 400.
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'New array', exact: true }).filter({ visible: true }).first().click();
    await runIsThere(page);
  }
  // Let the observer report anything still queued.
  await page.waitForTimeout(300);

  const tasks = await longTasks();
  expect(tasks.filter((ms) => ms > LONG_TASK_MS), `long tasks (ms): ${tasks.join(', ')}`).toEqual([]);
});

test('a run that is still being recorded plays as soon as it arrives', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
  await gotoApp(page, '/bubble-sort?size=400&input=reversed&mode=bars');
  await page.getByRole('button', { name: 'New array', exact: true }).filter({ visible: true }).first().click();
  // Play at once, before the worker has necessarily answered: playback starts once the run is there.
  await page.getByRole('button', { name: 'Play', exact: true }).filter({ visible: true }).first().click();
  await expect(stage(page, /step [1-9]\d* of \d{4,}\./)).toBeVisible();
});
