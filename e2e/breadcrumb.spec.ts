import { test, expect } from '@playwright/test';
import { gotoApp } from './goto';

// Runs on every device project. The trail above each article matches the page's BreadcrumbList
// (src/seo/breadcrumb.test.ts) and takes you home without a reload.
test('the breadcrumb above the article leads home', async ({ page }) => {
  await gotoApp(page, '/learn/avl-tree');
  const trail = page.getByRole('navigation', { name: 'Breadcrumb' });
  await expect(trail.getByRole('listitem')).toHaveText(['SortingAlgo', '›AVL Tree']);
  await expect(trail.locator('[aria-current="page"]')).toHaveText('AVL Tree');
  await trail.getByRole('link', { name: 'SortingAlgo' }).click();
  // In-app navigation carries the run's settings along, as every page switch does.
  await expect(page).toHaveURL(/:\d+\/(\?|$)/);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(0);
});
