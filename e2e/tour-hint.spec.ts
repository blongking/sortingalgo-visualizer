import { test, expect, type Page } from '@playwright/test';
import { gotoApp } from './goto';

// Runs on every device project. The tour never opens by itself; a first-time visitor finds a one-line tip
// offering it behind "?" (the shortcuts help) on wide layouts, and in the About sheet on phones and
// upright tablets, which have no shortcuts help.

const PAGE = '/insertion-sort';

/** Opens the layer where the tip lives on this layout: the shortcuts help if it's there, otherwise About. */
const openTipLayer = async (page: Page) => {
  const help = page.getByRole('button', { name: 'Keyboard shortcuts' });
  if (await help.isVisible()) {
    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(dialog).toBeVisible();
    return dialog;
  }
  await page.getByRole('button', { name: /^About / }).filter({ visible: true }).first().click();
  const sheet = page.getByRole('dialog').filter({ visible: true }).last();
  await expect(sheet).toBeVisible();
  return sheet;
};

const tip = (page: Page) => page.locator('[data-tour-hint]').filter({ visible: true });

test('a first-time visitor gets the tip, and its button starts the tour', async ({ page }) => {
  await gotoApp(page, PAGE);
  // Nothing on the page itself: the tip waits behind "?" (or About).
  await expect(tip(page)).toHaveCount(0);
  const layer = await openTipLayer(page);
  await expect(layer.locator('[data-tour-hint]')).toContainText('New here?');
  // One way to start the tour in the layer, not two.
  await expect(layer.getByRole('button', { name: 'Take the tour' })).toHaveCount(1);
  await layer.locator('[data-tour-hint]').getByRole('button', { name: 'Take the tour' }).click();
  await expect(page.getByRole('dialog', { name: 'Pick an algorithm' })).toBeVisible();
  // Once the tour has been taken, the tip doesn't come back.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Pick an algorithm' })).toBeHidden();
  await page.reload();
  await expect(page.locator('html[data-ready]')).toBeAttached();
  const again = await openTipLayer(page);
  await expect(again.getByRole('button', { name: 'Take the tour' })).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
});

test('the ✕ hides the tip, focus stays in the layer, and it stays hidden after a reload', async ({ page }) => {
  await gotoApp(page, PAGE);
  const layer = await openTipLayer(page);
  await layer.getByRole('button', { name: 'Hide this tip' }).click();
  await expect(tip(page)).toHaveCount(0);
  // The plain tour button takes the tip's place, with the focus.
  const tour = layer.getByRole('button', { name: 'Take the tour' });
  await expect(tour).toBeVisible();
  await expect(tour).toBeFocused();
  await page.reload();
  await expect(page.locator('html[data-ready]')).toBeAttached();
  const again = await openTipLayer(page);
  await expect(again.getByRole('button', { name: 'Take the tour' })).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
});

test('no tip once the tour has been taken', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
  await gotoApp(page, PAGE);
  const layer = await openTipLayer(page);
  await expect(layer.getByRole('button', { name: 'Take the tour' })).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
});

test('Spanish: the tip in Spanish', async ({ page }) => {
  await gotoApp(page, '/es/insertion-sort');
  const help = page.getByRole('button', { name: 'Atajos de teclado' });
  if (await help.isVisible()) await help.click();
  else await page.getByRole('button', { name: /^Acerca de / }).filter({ visible: true }).first().click();
  await expect(tip(page)).toContainText('¿Primera vez?');
  await expect(tip(page).getByRole('button', { name: 'Hacer el recorrido' })).toBeVisible();
  await expect(tip(page).getByRole('button', { name: 'Ocultar este aviso' })).toBeVisible();
});
