import { pathIn, type ModuleId, type Route } from "@/routes";

/**
 * When each page's content last changed, for the sitemap's <lastmod> and the page's dateModified. Search
 * engines trust lastmod only while it moves when the page does, so it is not the build date: bump the
 * module's date, or add the page's English path below, in the same change that edits a page's text.
 */
const MODULE_UPDATED: Record<ModuleId, string> = {
  sorting: "2026-11-11",
  structures: "2026-11-11",
  graphs: "2026-11-11",
};

/** Pages that changed after the rest of their module, by English path ("/quick-sort"). */
// 2026-12-06: the home page's "Where the random arrays come from" section (#58), and every sorting algorithm page,
// which links to /data/big-o-by-counting/ under its complexity table.
// 2026-12-07: Bubble Sort links to the hand trace, and each data structure page has an exam-practice section (#72).
// 2026-12-07: the home page and every sorting algorithm page got new titles, the home page a "Go further" section, and
// Quick, Merge, Bubble, Shell and Radix a "time complexity in depth" explanation (#76).
// 2026-12-08: links to /learn/binary-search/ from the home page, Quick, Merge and Heap sort and the binary search tree page (#78).
const PAGE_UPDATED: Record<string, string> = {
  ...Object.fromEntries(
    ["/", "/selection-sort", "/insertion-sort", "/cocktail-shaker-sort", "/shell-sort", "/quick-sort", "/merge-sort", "/heap-sort", "/radix-sort"].map(
      (path) => [path, "2026-12-07"]
    )
  ),
  ...Object.fromEntries(["/bubble-sort", "/learn/avl-tree", "/learn/binary-heap"].map((path) => [path, "2026-12-07"])),
  ...Object.fromEntries(["/", "/quick-sort", "/merge-sort", "/heap-sort", "/learn/binary-search-tree"].map((path) => [path, "2026-12-08"])),
};

/** The date (YYYY-MM-DD) a page's content last changed; its Spanish version shares it. */
export const contentDate = (route: Route): string => PAGE_UPDATED[pathIn(route, "en")] ?? MODULE_UPDATED[route.module];

/** Every date above, so a test can check them. A function, so the client bundle doesn't evaluate it (#70). */
export const allContentDates = (): string[] => [...Object.values(MODULE_UPDATED), ...Object.values(PAGE_UPDATED)];
