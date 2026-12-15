import { test, expect, type Locator, type Page } from '@playwright/test';
import { gotoApp, openTour } from './goto';

// Every dialog and sheet, from the keyboard (WAI-ARIA APG): a modal one keeps Tab and Shift+Tab
// inside, Escape closes it, and focus goes back to what opened it. The non-modal ones (the pseudocode
// sheet, the cookie banner) don't trap, and are checked for Escape and where focus goes.
// Keyboard focus order is the browser's job and the same on every layout, so this runs in Chromium
// (the desktop project), resizing to a phone where the layer only exists there.

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard focus order: Chromium only');
  await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
});

const PHONE = { width: 393, height: 852 };

/** Whether the focused element is inside `layer`. */
const focusInside = (layer: Locator) => layer.evaluate((el) => el.contains(document.activeElement));

/** Tabs forward and back more times than `layer` has stops, and focus never leaves it. */
const expectTrapped = async (page: Page, layer: Locator) => {
  await expect.poll(() => focusInside(layer), 'focus moved into the layer').toBe(true);
  const stops = await layer.evaluate(
    (el) => el.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])').length,
  );
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < stops + 2; i++) {
      await page.keyboard.press(key);
      expect(await focusInside(layer), `${key} #${i + 1} stays inside`).toBe(true);
    }
  }
};

/** The focused element is `opener`. */
const expectFocusOn = async (opener: Locator) => {
  await expect.poll(() => opener.evaluate((el) => el === document.activeElement), 'focus back on the opener').toBe(true);
};

test('shortcuts help: trapped, Escape closes, focus returns; the single-key shortcuts can be turned off', async ({ page }) => {
  await gotoApp(page, '/insertion-sort?size=10');
  const opener = page.getByRole('button', { name: 'Keyboard shortcuts' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog).toBeVisible();
  await expectTrapped(page, dialog);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expectFocusOn(opener);

  // On by default: "?" opens the help and Space plays.
  await page.locator('body').focus();
  await page.keyboard.press('?');
  await expect(dialog).toBeVisible();

  // Turn them off from the help, where a keyboard user finds them.
  const toggle = dialog.getByRole('radiogroup', { name: 'Single-key shortcuts' });
  await toggle.getByRole('radio', { name: 'Off' }).click();
  await expect(toggle.getByRole('radio', { name: 'Off' })).toBeChecked();
  await expect(dialog.getByText(/^Off: these keys do nothing/)).toBeVisible();
  await page.keyboard.press('Escape');

  // Remembered across visits, and the keys do nothing.
  await page.reload();
  await expect(page.locator('html[data-ready]')).toBeAttached();
  const steps = page.locator('text=/step \\d+ \\//').filter({ visible: true }).first();
  const before = await steps.textContent();
  await page.locator('body').focus();
  for (const key of ['?', 'ArrowRight', 'ArrowRight']) await page.keyboard.press(key);
  await expect(dialog).toBeHidden();
  expect(await steps.textContent()).toBe(before);

  // The button still opens the help, which shows them off; turning them back on works at once.
  await opener.click();
  await expect(toggle.getByRole('radio', { name: 'Off' })).toBeChecked();
  await toggle.getByRole('radio', { name: 'On' }).click();
  await page.keyboard.press('Escape');
  await page.locator('body').focus();
  await page.keyboard.press('ArrowRight');
  await expect(steps).not.toHaveText(before!);
});

test('algorithm picker, module menu and About popovers: trapped, Escape closes, focus returns', async ({ page }) => {
  await gotoApp(page, '/insertion-sort');
  const openers = [
    page.locator('[data-tour="picker"]').filter({ visible: true }),
    page.getByRole('button', { name: /^Module: / }),
    page.getByRole('button', { name: /^About / }).filter({ visible: true }),
  ];
  for (const opener of openers) {
    await opener.focus();
    await page.keyboard.press('Enter');
    const popover = page.getByRole('dialog').filter({ visible: true });
    await expect(popover).toBeVisible();
    await expectTrapped(page, popover);
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expectFocusOn(opener);
  }
});

test('the tour: trapped, Escape closes, focus returns to the About button it was opened from', async ({ page }) => {
  await gotoApp(page, '/insertion-sort');
  const about = page.getByRole('button', { name: /^About / }).filter({ visible: true }).first();
  await openTour(page);
  const tour = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Close tour' }) });
  await expect(tour).toBeVisible();
  await page.keyboard.press('ArrowRight'); // a step with Back as well as Next
  await expectTrapped(page, tour);
  await page.keyboard.press('Escape');
  await expect(tour).toBeHidden();
  await expectFocusOn(about);
});

test('race results: focus moves in, trapped, Escape folds it, focus returns to Play', async ({ page }) => {
  await gotoApp(page, '/race?size=10&speed=8x&race=insertion,quick');
  const play = page.getByRole('button', { name: 'Play', exact: true });
  await play.focus();
  await page.keyboard.press('Enter');
  const results = page.getByRole('dialog', { name: 'Race results' });
  await expect(results).toBeVisible({ timeout: 30_000 });
  await expectTrapped(page, results);
  await page.keyboard.press('Escape');
  await expect(results).toBeHidden();
  await expect(page.getByRole('button', { name: 'Show results' })).toBeVisible();
  await expectFocusOn(page.locator('[data-tour="play"]').filter({ visible: true }).first());
});

test('phone sheets (settings, About, algorithm list): trapped, Escape closes, focus returns', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await gotoApp(page, '/insertion-sort');
  const openers = [
    page.getByRole('button', { name: /^Settings:/ }),
    page.getByRole('button', { name: /^About / }).filter({ visible: true }),
    page.locator('[data-tour="picker"]').filter({ visible: true }).first(),
  ];
  for (const opener of openers) {
    await opener.focus();
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog').filter({ visible: true });
    await expect(sheet).toBeVisible();
    await expectTrapped(page, sheet);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expectFocusOn(opener);
  }
});

test('the pseudocode sheet is non-modal: no trap, Escape closes it, focus returns', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await gotoApp(page, '/insertion-sort');
  const opener = page.getByRole('button', { name: /Show pseudocode$/ });
  await opener.focus();
  await page.keyboard.press('Enter');
  const sheet = page.locator('#sheet-code');
  await expect(sheet).toBeVisible();
  // Non-modal (UX.md rule 8): the run stays playable while it's open, so Tab may leave it.
  await expect.poll(() => focusInside(sheet)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expectFocusOn(opener);
});

// The banner shows only in builds that send analytics: playwright.config.ts serves one on PORT + 100.
const CONSENT_URL = process.env.BASE_URL ?? `http://localhost:${Number(process.env.PORT ?? 4173) + 100}`;

test('cookie banner: first in the tab order, not a trap, Escape hides it, focus returns to Cookie settings', async ({ page }) => {
  await page.route(/googletagmanager\.com|google-analytics\.com|clarity\.ms/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );
  // eslint-disable-next-line no-restricted-syntax -- another server than baseURL; waits for data-ready itself
  await page.goto(`${CONSENT_URL}/insertion-sort`);
  await expect(page.locator('html[data-ready]')).toBeAttached();
  const banner = page.getByRole('region', { name: 'Cookies' });
  await expect(banner).toBeVisible();

  // The first Tab from the top of the page lands in it.
  await page.keyboard.press('Tab');
  expect(await focusInside(banner)).toBe(true);
  // Not a trap: Tab goes on to the page after its two buttons.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  expect(await focusInside(banner)).toBe(false);

  // Escape inside it hides it for this visit, without an answer.
  await banner.getByRole('button', { name: 'Reject' }).focus();
  await page.keyboard.press('Escape');
  await expect(banner).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('analytics-consent'))).toBeNull();

  // Cookie settings brings it back with focus in it; answering gives focus back to the link.
  const settings = page.getByRole('button', { name: 'Cookie settings' });
  await settings.focus();
  await page.keyboard.press('Enter');
  await expect(banner).toBeVisible();
  await expect.poll(() => focusInside(banner)).toBe(true);
  await page.keyboard.press('Enter'); // Reject, the first button
  await expect(banner).toBeHidden();
  await expectFocusOn(settings);
});
