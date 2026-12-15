import { test, expect } from '@playwright/test';
import { gotoApp } from './goto';

// Wheel and spiral run the list clockwise from twelve o'clock (roundPainter.ts). Say so, because a first-time viewer
// can't tell from the picture. From tablet width up the legend says it; phones have
// no legend, so a line at the top of the stage does (RoundHint), until the finish summary takes that band.
const CLOCKWISE = 'Clockwise from the top: list order';
const isPhone = (name: string) => name === 'iphone';

for (const variant of ['wheel', 'spiral'] as const) {
  test(`the ${variant} first view says the list runs clockwise from the top`, async ({ page }, testInfo) => {
    await gotoApp(page, `/insertion-sort?variant=${variant}`);
    if (isPhone(testInfo.project.name)) {
      await expect(page.getByText(CLOCKWISE).filter({ visible: true })).toHaveCount(1);
    } else {
      const legend = page.getByRole('list', { name: /legend/i }).filter({ visible: true });
      await expect(legend).toContainText(CLOCKWISE);
    }
  });
}

test('bars say nothing about clockwise order', async ({ page }) => {
  await gotoApp(page, '/insertion-sort?variant=bars');
  await expect(page.locator('main')).toBeVisible();
  await expect(page.getByText('Clockwise', { exact: false }).filter({ visible: true })).toHaveCount(0);
});

test('Spanish: the wheel note in Spanish', async ({ page }) => {
  await gotoApp(page, '/es/insertion-sort?variant=wheel');
  await expect(
    page.getByText('En sentido horario desde arriba: orden de la lista').filter({ visible: true })
  ).toHaveCount(1);
});

test('phones: the note sits above the wheel, not on it', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo.project.name), 'phones only');
  await gotoApp(page, '/insertion-sort?variant=wheel');
  const hint = page.getByText(CLOCKWISE).filter({ visible: true });
  const box = await hint.boundingBox();
  const canvas = await page.locator('canvas').first().boundingBox();
  expect(box && canvas).toBeTruthy();
  // Round shapes keep 64px clear at the top of the stage (ROUND_TOP_CLEARANCE in roundPainter.ts).
  expect(box!.y + box!.height).toBeLessThanOrEqual(canvas!.y + 64);
});
