// The JavaScript each kind of page downloads before it can start, from a production build in dist/:
// the page's entry script plus every chunk it preloads (<link rel="modulepreload">). Prints gzip and
// brotli sizes and fails when an algorithm page's first load is over budget (Phase 2 code splitting).
// Run by `make size`, which `make ci` runs. Chunks loaded later (race lanes, the tour, /learn modules,
// sheets, the shapes other than bars, guess mode) aren't counted: they load when used.
import { readFileSync } from "node:fs";
import path from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const DIST = path.resolve(import.meta.dirname, "..", "dist");

/**
 * Algorithm-page limit, in KB (1 KB = 1024 bytes), just above today's size so it can't grow back
 * unnoticed. The roadmap's targets stay the outer bound: brotli ≤ 150 (Phase 2), gzip ≤ 180 (Phase 1).
 * On 17 Nov 2026 the page was at 145.1 brotli and 170.2 gzip (Spanish: 145.4 and 171.1), from 188 and
 * 225 before splitting, once the shapes other than bars and guess mode loaded on demand.
 * With the other open Phase 2a PRs merged too (#28, #32, #33, #38) it was 146.7 brotli and 172.3 gzip
 * (Spanish: 147.3 and 173.2), so the limit leaves room for those, still inside the targets.
 * English and Spanish pages each load only their own language's bundle.
 */
const BUDGET = { brotli: 148, gzip: 174 };

const PAGES = [
  { name: "home", file: "index.html" },
  { name: "algorithm page", file: "quick-sort.html", budget: true },
  { name: "Spanish algorithm page", file: "es/quick-sort.html", budget: true },
  { name: "race", file: "race.html" },
  { name: "/learn page", file: "learn/binary-heap.html" },
];

const kb = (bytes) => bytes / 1024;

/** The scripts a page loads up front, in the order its HTML lists them. */
const initialScripts = (html) => {
  const found = new Set();
  for (const [, src] of html.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)) found.add(src);
  for (const [, href] of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)) found.add(href);
  return [...found];
};

const sizes = (file) => {
  const bytes = readFileSync(path.join(DIST, file.replace(/^\//, "")));
  return {
    raw: bytes.length,
    gzip: gzipSync(bytes, { level: 9 }).length,
    brotli: brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  };
};

let failed = false;
console.log("First-load JavaScript per page (KB):");
for (const page of PAGES) {
  const scripts = initialScripts(readFileSync(path.join(DIST, page.file), "utf8"));
  if (scripts.length === 0) throw new Error(`${page.file} loads no module script: has the build changed?`);
  const total = scripts.map(sizes).reduce((a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip, brotli: a.brotli + b.brotli }));
  const over = page.budget && (kb(total.brotli) > BUDGET.brotli || kb(total.gzip) > BUDGET.gzip);
  failed ||= Boolean(over);
  console.log(
    `  ${page.name.padEnd(23)} raw ${kb(total.raw).toFixed(1).padStart(6)}  gzip ${kb(total.gzip).toFixed(1).padStart(6)}  brotli ${kb(total.brotli).toFixed(1).padStart(6)}` +
      `  (${scripts.length} files)${page.budget ? `  limit: brotli ≤ ${BUDGET.brotli}, gzip ≤ ${BUDGET.gzip}${over ? "  OVER" : "  ok"}` : ""}`
  );
}
if (failed) {
  console.error(
    "\nAn algorithm page's first load is over budget. Load what it doesn't need right away with import() (see src/modules/index.ts and src/components/ui/drawer.tsx)."
  );
  process.exit(1);
}
