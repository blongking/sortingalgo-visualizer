import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { gotoApp } from './goto';

// The static data pages (public/data/, built by scripts/data-pages/build.ts, issue #7).
const pages = ['/data/how-much-work/', '/data/santas-list/', '/data/gcse-sorting-algorithms/', '/data/sorting-field-guide/', '/data/ai-shuffle-test/', '/data/big-o-by-counting/', '/data/joke-sorts/', '/data/bubble-sort-by-hand/'];

for (const path of pages) {
  test(`data page ${path} loads, fits the screen and passes axe`, async ({ page, request }) => {
    // eslint-disable-next-line no-restricted-syntax -- static HTML, not the app: there is no data-ready to wait for
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.key-number')).toBeVisible();

    // Nothing but the tables' own scroll boxes may be wider than the screen.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // Every page offers its data as a CSV, and the file is there.
    const csv = page.locator('a[download][href$=".csv"]').first();
    const csvResponse = await request.get((await csv.getAttribute('href'))!);
    expect(csvResponse.status()).toBe(200);
    expect((await csvResponse.text()).split('\n').length).toBeGreaterThan(2);

    // The pages open in the site's dark theme unless the visitor saved the light one.
    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = a11y.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });
}

test('a replay link on the work page opens the visualizer on that exact run', async ({ page }) => {
  // eslint-disable-next-line no-restricted-syntax -- static HTML, not the app
  await page.goto('/data/how-much-work/');
  const link = page.locator('a.button', { hasText: 'Watch the race' });
  const href = await link.getAttribute('href');
  expect(href).toMatch(/^\/race\?size=200&input=sorted&seed=1ka&race=insertion,quick$/);
  await gotoApp(page, href!);
  // The app adds its own defaults to the query; the run is the same as long as these survive.
  const params = new URL(page.url()).searchParams;
  expect(new URL(page.url()).pathname).toBe('/race');
  expect([params.get('size'), params.get('input'), params.get('seed'), params.get('race')]).toEqual(['200', 'sorted', '1ka', 'insertion,quick']);
});

test('the field guide shows all nine cards and its poster PDF is there', async ({ page, request }) => {
  // eslint-disable-next-line no-restricted-syntax -- static HTML, not the app
  await page.goto('/data/sorting-field-guide/');
  await expect(page.locator('.fg-card')).toHaveCount(9);
  const pdf = await request.get('/data/sorting-field-guide/sorting-field-guide-poster.pdf');
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()['content-type']).toContain('pdf');
});

test('the AI shuffle test shows a heatmap per model plus the fair baseline', async ({ page }) => {
  // eslint-disable-next-line no-restricted-syntax -- static HTML, not the app
  await page.goto('/data/ai-shuffle-test/');
  await expect(page.locator('.hm-panel.fair')).toHaveCount(1);
  expect(await page.locator('.hm-panel').count()).toBeGreaterThan(2);
});

test('bubble sort by hand traces 5, 1, 4, 2 in 3 + 2 + 1 comparisons', async ({ page }) => {
  // eslint-disable-next-line no-restricted-syntax -- static HTML, not the app
  await page.goto('/data/bubble-sort-by-hand/');
  await expect(page.locator('table.trace tbody tr')).toHaveCount(6);
  await expect(page.locator('table.trace tbody tr.pass-start')).toHaveCount(3);
  await expect(page.locator('table.trace tbody tr').last().locator('.trace-list')).toHaveText('1 2 4 5');
});
