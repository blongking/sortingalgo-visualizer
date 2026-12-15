import { test, expect } from '@playwright/test';
import { gotoApp } from './goto';

// Runs on every device project. Arriving on a page for the first time (Phase 1, approved 11 Nov 2026):
// the stage is in view with nothing over it, and a clean URL stays clean until something changes.
test('a first visit shows the stage with no tour over it', async ({ page }) => {
  await gotoApp(page, '/insertion-sort');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('[data-tour="bars"]').filter({ visible: true }).first()).toBeVisible();
});

test('a clean URL stays clean on load, and gets its settings once one changes', async ({ page }) => {
  await gotoApp(page, '/insertion-sort');
  await expect(page).toHaveURL(/\/insertion-sort$/);
  // Any setting change writes the full link, seed included, so the address is shareable from then on.
  await page.keyboard.press('r');
  await expect(page).toHaveURL(/\/insertion-sort\?.*seed=/);
});
