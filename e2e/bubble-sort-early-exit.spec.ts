import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { gotoApp } from './goto';
import { hasSettingsPanel } from './settings';

// Runs on every device project. Bubble sort's Passes field (#77): it's there on Bubble Sort and nowhere else,
// choosing "every pass" puts early=off in the link, and a link with it opens with that choice selected.

/** Brings the settings on screen, in either language (settings.ts's openSettings knows English only). */
const openSettings = async (page: Page, testInfo: TestInfo) => {
  if (!hasSettingsPanel(testInfo)) await page.getByRole('button', { name: /^(Settings|Ajustes):/ }).click();
  await expect(page.locator('[data-settings]').filter({ visible: true })).toHaveCount(1);
};

const languages = [
  { prefix: '/', group: /^Passes$/, all: 'Every pass', early: 'Stop early', other: '/insertion-sort' },
  { prefix: '/es/', group: /^Pasadas$/, all: 'Todas', early: 'Parar antes', other: '/es/insertion-sort' },
] as const;

for (const l of languages) {
  test(`${l.prefix}bubble-sort chooses every pass and keeps it in the link`, async ({ page }, testInfo) => {
    await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
    await gotoApp(page, `${l.prefix}bubble-sort?input=sorted&size=40&seed=1`);
    await openSettings(page, testInfo);

    await expect(page.getByRole('radio', { name: l.early })).toBeChecked();
    await page.getByRole('radio', { name: l.all }).click();
    await expect(page.getByRole('radio', { name: l.all })).toBeChecked();
    await expect.poll(() => page.url()).toContain('early=off');

    await gotoApp(page, `${l.prefix}bubble-sort?input=sorted&size=40&seed=1&early=off`);
    await openSettings(page, testInfo);
    await expect(page.getByRole('radio', { name: l.all })).toBeChecked();
  });

  test(`${l.other} has no passes field`, async ({ page }, testInfo) => {
    await page.addInitScript(() => localStorage.setItem('tour-done', 'true'));
    await gotoApp(page, l.other);
    await openSettings(page, testInfo);
    await expect(page.getByRole('radio', { name: l.all })).toHaveCount(0);
  });
}
