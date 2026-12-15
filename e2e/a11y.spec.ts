import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { allRoutes, pathIn } from '../src/routes';

// Axe on every prerendered page (both languages, the /data pages and the 404), in each view the page
// has (Visualize, Race, Show), in both themes, with the cookie banner showing and after it's answered.
// No serious or critical violations anywhere. Colour doesn't depend on the device, so this runs on the
// desktop project; the iPhone's layout (top bar, dock) is checked on one page of each kind.

// The banner only shows in builds that send analytics: playwright.config.ts serves one on PORT + 100.
const CONSENT_URL = process.env.BASE_URL ?? `http://localhost:${Number(process.env.PORT ?? 4173) + 100}`;

const themes = ['dark', 'light'] as const;
type Theme = (typeof themes)[number];

/** The serious and critical violations on the page as it is now, one line per rule. */
const serious = async (page: Page) => {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(' | ')}`);
};

const useTheme = async (page: Page, theme: Theme) => {
  await page.addInitScript((t) => {
    localStorage.setItem('tour-done', 'true');
    localStorage.setItem('theme', t);
  }, theme);
  // The placeholder GA ID would load Google's tag: answer with nothing.
  await page.route(/googletagmanager\.com|google-analytics\.com|clarity\.ms|\/_vercel\//, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );
};

/** The app's pages, each in both languages, plus Show where the page has it (sorting's start and algorithm pages). */
const appPages = allRoutes.flatMap((route) =>
  (['en', 'es'] as const).flatMap((lang) => {
    const path = pathIn(route, lang);
    const show = route.module === 'sorting' && route.page !== 'race';
    return [path, ...(show ? [`${path}?view=show`] : [])];
  }),
);

/** One page of each kind, for the phone layout. */
const phonePages = ['/', '/quick-sort?view=show', '/race', '/es/merge-sort', '/learn/avl-tree'];

for (const theme of themes) {
  for (const url of appPages) {
    test(`axe ${url} (${theme}), banner showing and answered`, async ({ page }, info) => {
      const phone = info.project.name === 'iphone';
      test.skip(!(info.project.name === 'desktop' || (phone && phonePages.includes(url))), 'desktop, and a few pages on iPhone');
      await useTheme(page, theme);
      // eslint-disable-next-line no-restricted-syntax -- another server than baseURL; waits for data-ready itself
      await page.goto(CONSENT_URL + url);
      await expect(page.locator('html[data-ready]')).toBeAttached();
      if (theme === 'light') await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      else await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'light');

      const banner = page.getByRole('region', { name: 'Cookies' });
      await expect(banner).toBeVisible();
      expect(await serious(page), 'banner showing').toEqual([]);

      await banner.getByRole('button', { name: /^(Reject|Rechazar)$/ }).click();
      await expect(banner).toHaveCount(0);
      expect(await serious(page), 'banner answered').toEqual([]);
    });
  }
}

// Static pages: no app, so no banner and no theme switch; they follow the system's colour scheme.
const staticPages = ['/404.html', '/data/how-much-work/', '/data/santas-list/', '/data/gcse-sorting-algorithms/', '/data/sorting-field-guide/', '/data/ai-shuffle-test/', '/data/big-o-by-counting/', '/data/joke-sorts/', '/data/bubble-sort-by-hand/'];

for (const theme of themes) {
  for (const url of staticPages) {
    test(`axe ${url} (${theme})`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'desktop only');
      await page.emulateMedia({ colorScheme: theme });
      await useTheme(page, theme);
      // eslint-disable-next-line no-restricted-syntax -- static HTML, not the app: there is no data-ready to wait for
      const response = await page.goto(url);
      expect(response?.status()).toBe(200);
      expect(await serious(page)).toEqual([]);
    });
  }
}
