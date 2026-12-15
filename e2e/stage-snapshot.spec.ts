import { test, expect, type Page } from '@playwright/test';

// Runs on every device project. A sorting page arrives with its starting array drawn in HTML
// (src/modules/sorting/stageSnapshot.tsx), so the bars show before and without JavaScript; the
// canvas takes its place once it has drawn, in the same box.

/** The app starts with 20 items on phones (max-width 768px) and 40 wider. */
const itemsAt = (width: number) => (width <= 768 ? 20 : 40);

/** The snapshot's bars on screen (the other size's list is display: none). */
const snapshotBars = (page: Page) => page.locator('[data-stage-snapshot] [role="img"]').filter({ visible: true });

const box = async (page: Page, selector: string) =>
  page.locator(selector).filter({ visible: true }).first().evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height };
  });

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  for (const path of ['/', '/quick-sort', '/es/quick-sort']) {
    test(`${path} shows the starting array`, async ({ page, viewport }) => {
      // eslint-disable-next-line no-restricted-syntax -- without JavaScript the app never marks itself ready
      await page.goto(path);
      const n = itemsAt(viewport!.width);
      const bars = snapshotBars(page);
      await expect(bars).toHaveCount(1);
      await expect(bars).toHaveAttribute('aria-label', path.startsWith('/es') ? `Arreglo de ${n} elementos, aún sin ordenar.` : `Array of ${n} items, not sorted yet.`);

      const items = await bars.locator('span').evaluateAll((spans) =>
        spans.map((span) => {
          const { left, right, top, bottom, width, height } = span.getBoundingClientRect();
          return { left, right, top, bottom, width, height, color: getComputedStyle(span).backgroundColor };
        })
      );
      expect(items).toHaveLength(n);
      for (const item of items) {
        expect(item.width).toBeGreaterThan(4);
        expect(item.height).toBeGreaterThan(4);
        expect(item.left).toBeGreaterThanOrEqual(0);
        expect(item.right).toBeLessThanOrEqual(viewport!.width);
        expect(item.top).toBeGreaterThanOrEqual(0);
        expect(item.bottom).toBeLessThanOrEqual(viewport!.height);
        // Coloured from the theme's rainbow tokens: never transparent.
        expect(item.color).not.toMatch(/^(transparent|rgba\(0, 0, 0, 0\))$/);
      }
      // The bars stand on one line, left to right.
      expect(new Set(items.map((item) => Math.round(item.bottom))).size).toBe(1);
      for (let i = 1; i < items.length; i++) expect(items[i].left).toBeGreaterThan(items[i - 1].right);
    });
  }
});

for (const path of ['/', '/quick-sort']) {
  test(`${path}: the canvas takes the snapshot's place without moving anything`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('tour-done', 'true');
      // Chromium reports layout shifts (CLS); the other engines don't have the entry type.
      const w = window as unknown as { shifts: number | null };
      w.shifts = null;
      if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return;
      w.shifts = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[])
          if (!entry.hadRecentInput) w.shifts! += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') errors.push(`${message.type()}: ${message.text()}`);
    });
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

    // Hold the app's JavaScript back, to see the page as it arrives.
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/assets\/.*\.js$/, async (route) => {
      await released;
      await route.continue();
    });
    // eslint-disable-next-line no-restricted-syntax -- the point is to look before the app is live
    await page.goto(path, { waitUntil: 'commit' });
    await expect(snapshotBars(page)).toBeVisible();
    const before = await box(page, '[data-stage-snapshot] [role="img"]');
    const article = await box(page, '#about');

    release();
    await expect(page.locator('html[data-ready]')).toBeAttached();
    const canvas = page.locator('#stage [data-tour="bars"] canvas');
    await expect(canvas).toBeVisible();
    await expect(page.locator('[data-stage-snapshot]'), 'the snapshot hides once the canvas has drawn').toBeHidden();
    expect(await canvas.evaluate((el: HTMLCanvasElement) => el.width)).toBeGreaterThan(0);

    // The bars sit where the canvas draws them: the canvas's box, narrowed to at most 1200px like its bars.
    const after = await box(page, '#stage [data-tour="bars"] canvas');
    const area = Math.min(after.width, 1200);
    expect(before.x).toBeCloseTo(after.x + (after.width - area) / 2, 0);
    expect(before.width).toBeCloseTo(area, 0);
    expect(before.y).toBeCloseTo(after.y, 0);
    expect(before.height).toBeCloseTo(after.height, 0);
    // The article below doesn't move. Only its place is compared: its height changes once the web font
    // arrives, on main too, whenever the font lands after the first paint (#36).
    const { x, y } = await box(page, '#about');
    expect({ x, y }).toEqual({ x: article.x, y: article.y });

    const shifts = await page.evaluate(() => (window as unknown as { shifts: number | null }).shifts);
    if (shifts !== null) expect(shifts).toBe(0);
    expect(errors).toEqual([]);
  });
}
