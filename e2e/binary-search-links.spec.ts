import { test, expect } from '@playwright/test';
import { gotoApp } from './goto';

// Pages that send readers to the binary search page (#78), in each language.
const pages = [
  { path: '/', href: '/learn/binary-search/' },
  { path: '/quick-sort', href: '/learn/binary-search/' },
  { path: '/merge-sort', href: '/learn/binary-search/' },
  { path: '/heap-sort', href: '/learn/binary-search/' },
  { path: '/learn/binary-search-tree', href: '/learn/binary-search/' },
  { path: '/es', href: '/es/learn/binary-search/' },
  { path: '/es/merge-sort', href: '/es/learn/binary-search/' },
  { path: '/es/learn/binary-search-tree', href: '/es/learn/binary-search/' },
];

for (const { path, href } of pages) {
  test(`${path} links to ${href}`, async ({ page }) => {
    await page.addInitScript(() => {
      for (const key of ['tour-done', 'tour-done-structures']) localStorage.setItem(key, 'true');
    });
    await gotoApp(page, path);
    await expect(page.locator(`a[href="${href}"]`).first()).toBeAttached();
  });
}
