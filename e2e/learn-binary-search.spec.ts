import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The hand-written binary search pages (public/learn/binary-search/ and public/es/..., issue #78).
const pages = [
  { path: '/learn/binary-search/', lang: 'en', other: '/es/learn/binary-search/', otherLang: 'es', step: 'Step', run: 'Run to the end' },
  { path: '/es/learn/binary-search/', lang: 'es', other: '/learn/binary-search/', otherLang: 'en', step: 'Paso', run: 'Hasta el final' },
];

for (const { path, lang, other, otherLang, step, run } of pages) {
  test(`binary search page ${path} steps through a search, fits the screen and passes axe`, async ({ page }) => {
    // eslint-disable-next-line no-restricted-syntax -- static HTML, not the app: there is no data-ready to wait for
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.key-number')).toHaveText('30');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://sortingalgo.com${path}`);
    await expect(page.locator(`link[rel="alternate"][hreflang="${otherLang}"]`)).toHaveAttribute('href', `https://sortingalgo.com${other}`);

    // The stepper draws 15 values; target 3 takes four probes, and linear search would take one.
    await expect(page.locator('#cells .cell')).toHaveCount(15);
    await page.getByRole('button', { name: step, exact: true }).click();
    await expect(page.locator('#bin-count')).toHaveText('1');
    await expect(page.locator('#cells .cell-mid')).toHaveCount(1);
    await page.getByRole('button', { name: run, exact: true }).click();
    await expect(page.locator('#bin-count')).toHaveText('4');
    await expect(page.locator('#lin-count')).toHaveText('1');
    await expect(page.locator('#cells .cell-found')).toHaveCount(1);

    // A value that isn't there ends with an empty range and no found cell.
    await page.locator('.chip[data-target="50"]').click();
    await page.getByRole('button', { name: run, exact: true }).click();
    await expect(page.locator('#status')).toHaveAttribute('data-outcome', 'absent');
    await expect(page.locator('#cells .cell-found')).toHaveCount(0);

    // Taps are big enough on a phone.
    for (const button of await page.locator('.chip, .controls button').all()) {
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(43.5);
      expect(box!.width).toBeGreaterThanOrEqual(43.5);
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = a11y.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });
}

test('the binary search pages are in the sitemap', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://sortingalgo.com/learn/binary-search/</loc>');
  expect(sitemap).toContain('<loc>https://sortingalgo.com/es/learn/binary-search/</loc>');
});
