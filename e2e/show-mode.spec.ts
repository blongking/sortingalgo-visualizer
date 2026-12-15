import { test, expect } from '@playwright/test';
import { gotoApp } from './goto';
import { displayField, openSettings } from './settings';

// Show: the third view beside Visualize and Race. Runs on every device project.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
});

test('Show draws the run for the eye, without the caption, and back', async ({ page }, testInfo) => {
  await gotoApp(page, '/insertion-sort');
  const view = page.getByRole('radiogroup', { name: 'View' }).filter({ visible: true });
  await view.getByRole('radio', { name: 'Show' }).click();
  await expect(view.getByRole('radio', { name: 'Show' })).toBeChecked();
  await expect(page).toHaveURL(/view=show/);

  // No step caption or guess mode; the sound toggle takes guess mode's place, and starts off.
  await expect(page.locator('[data-tour="narration"]').filter({ visible: true })).toHaveCount(0);
  const sound = page.getByRole('button', { name: 'Turn sound on' }).filter({ visible: true });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');

  // Its shapes, and a link that keeps them.
  await openSettings(page, testInfo);
  await page.getByRole('radiogroup', { name: 'Shape' }).getByRole('radio', { name: 'Spiral' }).click();
  await expect(page).toHaveURL(/style=spiral/);
  await page.keyboard.press('Escape');

  await gotoApp(page, '/insertion-sort?view=show&style=wheel');
  await expect(page.getByRole('radiogroup', { name: 'View' }).filter({ visible: true }).getByRole('radio', { name: 'Show' })).toBeChecked();

  // Back to Visualize: the caption returns and the link drops Show.
  await page.getByRole('radiogroup', { name: 'View' }).filter({ visible: true }).getByRole('radio', { name: /^(Visualize|Steps)$/ }).click();
  await expect(page).not.toHaveURL(/view=show/);
  await expect(page.locator('[data-tour="narration"]').filter({ visible: true })).toHaveCount(1);
});

test('the sound toggle remembers the choice', async ({ page }) => {
  await gotoApp(page, '/insertion-sort?view=show');
  await page.getByRole('button', { name: 'Turn sound on' }).filter({ visible: true }).click();
  await expect(page.getByRole('button', { name: /^Sound on/ }).filter({ visible: true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html[data-ready]')).toBeAttached();
  await expect(page.getByRole('button', { name: /^Sound on/ }).filter({ visible: true })).toBeVisible();
});

// The first-view A/B test and autoplay. Automation gets no variant unless ?variant= names one, and the
// suite runs with reduced motion, which keeps the run still; this group turns motion back on.
test.describe('arrival', () => {
  test.use({ reducedMotion: 'no-preference' });

test('a test arrival shows its variant in rainbow colours and starts by itself', async ({ page }, testInfo) => {
  await gotoApp(page, '/insertion-sort?variant=wheel');
  await expect(page.locator('text=/step [1-9][0-9]* \\//').filter({ visible: true }).first()).toBeVisible({ timeout: 5000 });
  await openSettings(page, testInfo);
  await expect(displayField(page)).toHaveAccessibleName('Display: Wheel');
  await expect(page.getByRole('radiogroup', { name: 'Colours' }).getByRole('radio', { name: 'Rainbow' })).toBeChecked();
});

test('a plain arrival under automation gets bars, and still starts by itself', async ({ page }, testInfo) => {
  await gotoApp(page, '/insertion-sort');
  await expect(page.locator('text=/step [1-9][0-9]* \\//').filter({ visible: true }).first()).toBeVisible({ timeout: 5000 });
  await openSettings(page, testInfo);
  await expect(displayField(page)).toHaveAccessibleName('Display: Bars');
});
});

test('reduced motion keeps the run still on arrival', async ({ page }) => {
  await gotoApp(page, '/insertion-sort?variant=spiral');
  await page.waitForTimeout(1200);
  await expect(page.locator('text=/step 0 \\//').filter({ visible: true }).first()).toBeVisible();
});
