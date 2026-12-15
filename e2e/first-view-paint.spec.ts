import { test, expect } from '@playwright/test';
import { gotoApp } from './goto';
import { openSettings, pickDisplay } from './settings';

// Runs on every device project. Only bars ship with the page; every other shape's drawing code loads
// on demand (src/modules/sorting/shapes.ts). A page that opens on another shape loads it before React
// starts, so its very first frame is already in that shape, and nothing on the page moves meanwhile.
// The renderer names the shape it drew on the canvas (data-shape); an init script records every name
// from the first frame on, and the layout shifts (Chromium only: WebKit doesn't report them).
const ARRIVALS = [
  { url: '/insertion-sort?variant=bars', shape: 'bars' },
  { url: '/insertion-sort?variant=wheel', shape: 'wheel' },
  { url: '/insertion-sort?variant=spiral', shape: 'spiral' },
  { url: '/insertion-sort?mode=numbers', shape: 'numbers' },
  { url: '/insertion-sort?view=show&style=spiral', shape: 'spiral' },
];

test.describe('first frame', () => {
  // The suite's reduced motion keeps the run still (no autoplay): once playing, the stats line under
  // the stage changes width with its counts, which is a shift of its own (#25), not the page loading.
  for (const { url, shape } of ARRIVALS) {
    test(`${url} draws its first frame as ${shape}, with no layout shift`, async ({ page, browserName }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { __shapes: string[]; __shift: number };
        w.__shapes = [];
        w.__shift = 0;
        new MutationObserver((records) => {
          for (const r of records) w.__shapes.push((r.target as Element).getAttribute('data-shape') ?? '');
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-shape'] });
        if (PerformanceObserver.supportedEntryTypes?.includes('layout-shift'))
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[])
              if (!entry.hadRecentInput) w.__shift += entry.value;
          }).observe({ type: 'layout-shift', buffered: true });
      });
      await gotoApp(page, url);
      await expect.poll(() => page.evaluate(() => (window as unknown as { __shapes: string[] }).__shapes.length)).toBeGreaterThan(0);
      // Long enough for a late shape to have replaced the first one, had it come late.
      await page.waitForTimeout(1000);
      const { shapes, shift } = await page.evaluate(() => {
        const w = window as unknown as { __shapes: string[]; __shift: number };
        return { shapes: w.__shapes, shift: w.__shift };
      });
      expect(shapes[0]).toBe(shape);
      expect(new Set(shapes)).toEqual(new Set([shape]));
      if (browserName === 'chromium') expect(shift).toBe(0);
    });
  }
});

test('switching to a shape that loads on demand draws it', async ({ page }, testInfo) => {
  await gotoApp(page, '/insertion-sort');
  const canvas = page.locator('[data-tour="bars"] canvas').filter({ visible: true }).first();
  await expect(canvas).toHaveAttribute('data-shape', 'bars');
  await openSettings(page, testInfo);
  await pickDisplay(page, 'Numbers');
  await expect(canvas).toHaveAttribute('data-shape', 'numbers');
  await pickDisplay(page, 'Wheel');
  await expect(canvas).toHaveAttribute('data-shape', 'wheel');
});
