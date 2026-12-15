import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { gotoApp } from './goto';
import { hasSettingsPanel } from './settings';

// Runs on every device project. Shell sort's Gaps field (#77): it's there on Quick Sort and nowhere else,
// picking a rule puts it in the link and says so on the field, and a link with the rule opens with it picked.

/** Brings the settings on screen, in either language (settings.ts's openSettings knows English only). */
const openSettings = async (page: Page, testInfo: TestInfo) => {
  if (!hasSettingsPanel(testInfo)) await page.getByRole('button', { name: /^(Settings|Ajustes):/ }).click();
  await expect(page.locator('[data-settings]').filter({ visible: true })).toHaveCount(1);
};

const languages = [
  { prefix: '', field: /^Gaps:/, list: 'Gaps', pick: 'Ciura', label: 'Ciura', other: '/insertion-sort' },
  { prefix: '/es', field: /^Saltos:/, list: 'Saltos', pick: 'Ciura', label: 'Ciura', other: '/es/insertion-sort' },
] as const;

for (const l of languages) {
  test(`${l.prefix}/shell-sort picks the gap sequence and keeps it in the link`, async ({ page }, testInfo) => {
    await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
    await gotoApp(page, `${l.prefix}/shell-sort?size=200&seed=1`);
    await openSettings(page, testInfo);

    await page.getByRole('button', { name: l.field }).click();
    await page.getByRole('listbox', { name: l.list }).getByRole('option', { name: new RegExp(l.pick) }).click();
    await expect(page.getByRole('button', { name: l.field })).toHaveAccessibleName(new RegExp(l.label));
    await expect.poll(() => page.url()).toContain('gaps=ciura');

    // A link that carries the rule opens with it picked.
    await gotoApp(page, `${l.prefix}/shell-sort?size=200&seed=1&gaps=ciura`);
    await openSettings(page, testInfo);
    await expect(page.getByRole('button', { name: l.field })).toHaveAccessibleName(new RegExp(l.label));
  });

  test(`${l.other} has no gaps field`, async ({ page }, testInfo) => {
    await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
    await gotoApp(page, l.other);
    await openSettings(page, testInfo);
    await expect(page.getByRole('button', { name: l.field })).toHaveCount(0);
  });
}
