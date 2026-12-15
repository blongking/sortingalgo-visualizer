/**
 * Static pages outside the app (plain HTML in public/), by path with the trailing slash their canonical uses,
 * and when their content last changed. The /data/ pages are built by scripts/data-pages/build.ts; the
 * /learn/sorting-networks/ (#66) and /learn/binary-search/ (#78) pages are written by hand. The sitemap lists them all.
 */
export const STATIC_PAGES: Record<string, string> = {
  "/data/how-much-work/": "2026-11-12",
  "/data/santas-list/": "2026-11-12",
  "/data/gcse-sorting-algorithms/": "2026-11-12",
  "/data/sorting-field-guide/": "2026-11-24",
  "/data/ai-shuffle-test/": "2026-12-06",
  "/data/big-o-by-counting/": "2026-12-07",
  "/data/joke-sorts/": "2026-12-06",
  "/data/bubble-sort-by-hand/": "2026-12-07",
  "/data/extra-memory/": "2026-12-14",
  "/data/n-log-n-floor/": "2026-12-14",
  "/data/sort-by-two-columns/": "2026-12-14",
  "/learn/sorting-networks/": "2026-12-08",
  "/es/learn/sorting-networks/": "2026-12-08",
  "/learn/binary-search/": "2026-12-07",
  "/es/learn/binary-search/": "2026-12-07",
};
