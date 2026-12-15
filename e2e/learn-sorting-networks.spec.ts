import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The hand-written sorting networks pages (public/learn/sorting-networks/ and public/es/..., issue #66).
const pages = [
  { path: '/learn/sorting-networks/', lang: 'en', other: '/es/learn/sorting-networks/', otherLang: 'es' },
  { path: '/es/learn/sorting-networks/', lang: 'es', other: '/learn/sorting-networks/', otherLang: 'en' },
];

for (const { path, lang, other, otherLang } of pages) {
  test(`sorting networks page ${path} loads, fits the screen and passes axe`, async ({ page }) => {
    // eslint-disable-next-line no-restricted-syntax -- static HTML, not the app: there is no data-ready to wait for
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.key-number')).toHaveText('19');

    // The two diagrams are images with a name, and the 8-input network's table lists 19 gates.
    await expect(page.locator('svg.net[role="img"]')).toHaveCount(2);
    expect(await page.locator('#layers-8 .gate').count()).toBe(19);
    expect(await page.locator('#layers-4 .gate').count()).toBe(5);

    // Each page names the other language and its own canonical.
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://sortingalgo.com${path}`);
    await expect(page.locator(`link[rel="alternate"][hreflang="${otherLang}"]`)).toHaveAttribute('href', `https://sortingalgo.com${other}`);
    const switcher = await page.locator('a[hreflang]').first().getAttribute('href');
    expect(switcher).toBe(other);

    // Nothing but the tables' own scroll boxes may be wider than the screen.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = a11y.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });
}

test('the sorting networks pages are in the sitemap', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://sortingalgo.com/learn/sorting-networks/</loc>');
  expect(sitemap).toContain('<loc>https://sortingalgo.com/es/learn/sorting-networks/</loc>');
});
