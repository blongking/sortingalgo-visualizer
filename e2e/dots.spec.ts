import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { gotoApp } from './goto';
import { openSettings, pickDisplay } from './settings';

// Dots: a display in Visualize and a shape in Show, whose drawing code loads on demand
// (src/modules/sorting/dotsPainter.ts). Runs on every device project. The renderer names the shape it
// drew on the canvas (data-shape): pixels can't tell a test which shape is drawn.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
});

const stage = (page: Page) => page.locator('[data-tour="bars"] canvas').filter({ visible: true }).first();

test('Dots in Visualize draws dots, and the link keeps them', async ({ page }, testInfo) => {
  await gotoApp(page, '/insertion-sort');
  await expect(stage(page)).toHaveAttribute('data-shape', 'bars');
  await openSettings(page, testInfo);
  await pickDisplay(page, 'Dots');
  // The field's help says how the display picked shows a value.
  await expect(page.getByText("Value is a dot's height.").filter({ visible: true })).toBeVisible();
  await expect(stage(page)).toHaveAttribute('data-shape', 'dots');
  await expect(page).toHaveURL(/mode=dots/);
});

test('Dots in Show draws dots, and the link keeps them', async ({ page }, testInfo) => {
  await gotoApp(page, '/insertion-sort?view=show');
  await expect(stage(page)).toHaveAttribute('data-shape', 'wheel');
  await openSettings(page, testInfo);
  const shape = page.getByRole('radiogroup', { name: 'Shape' });
  await shape.getByRole('radio', { name: 'Dots' }).click();
  await expect(shape.getByRole('radio', { name: 'Dots' })).toBeChecked();
  await expect(stage(page)).toHaveAttribute('data-shape', 'dots');
  await expect(page).toHaveURL(/style=dots/);
});

for (const url of ['/quick-sort?mode=dots', '/quick-sort?view=show&style=dots']) {
  test(`${url} opens on dots, cleanly`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoApp(page, url);
    await expect(stage(page)).toHaveAttribute('data-shape', 'dots');
    await page.waitForLoadState('networkidle');
    expect(errors, 'console / page errors').toEqual([]);
    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = a11y.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });
}
