/**
 * Builds dataset/data.csv: the open benchmark dataset published to Zenodo, Kaggle, Hugging Face etc.
 * Same counting rules and seed as the "How much work does each sort do?" data page
 * (scripts/data-pages), extended to n = 1,000.
 *
 *   npx tsx scripts/dataset/build.ts
 *
 * Commit what it writes, and add a CHANGELOG.md entry when the numbers change.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { count, itemsFor } from "../data-pages/counts";
import type { Algorithm, InputOrder } from "../../src/modules/sorting/types";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SITE = "https://sortingalgo.com";
const SEED = 2026;
const SEED36 = SEED.toString(36);
/** Sizes the site can replay (it offers up to 400); 1,000 is computed only. */
const REPLAYABLE = [10, 20, 40, 100, 200, 400];
const SIZES = [...REPLAYABLE, 1000];
const LAST_CHECKED = process.env.LAST_CHECKED ?? new Date().toISOString().slice(0, 10);

const ALGORITHMS: { id: Algorithm; name: string; slug: string }[] = [
  { id: "selection", name: "Selection sort", slug: "selection-sort" },
  { id: "insertion", name: "Insertion sort", slug: "insertion-sort" },
  { id: "bubble", name: "Bubble sort", slug: "bubble-sort" },
  { id: "cocktail", name: "Cocktail shaker sort", slug: "cocktail-shaker-sort" },
  { id: "shell", name: "Shell sort", slug: "shell-sort" },
  { id: "quick", name: "Quick sort", slug: "quick-sort" },
  { id: "merge", name: "Merge sort", slug: "merge-sort" },
  { id: "heap", name: "Heap sort", slug: "heap-sort" },
  { id: "radix", name: "Radix sort", slug: "radix-sort" },
];
const ORDERS: { id: InputOrder; name: string }[] = [
  { id: "random", name: "random" },
  { id: "nearlySorted", name: "nearly_sorted" },
  { id: "reversed", name: "reversed" },
  { id: "sorted", name: "sorted" },
  { id: "fewUnique", name: "few_unique" },
];

const header = [
  "algorithm_name", "algorithm_id", "input_distribution", "array_size_n", "seed",
  "comparisons", "swaps", "writes", "total_operations",
  "replay_url", "source_name", "source_url", "last_checked",
];
const rows: (string | number)[][] = [header];
for (const size of SIZES)
  for (const o of ORDERS) {
    const items = itemsFor(size, o.id, SEED);
    for (const a of ALGORITHMS) {
      const s = count(a.id, items);
      const replay = REPLAYABLE.includes(size) ? `${SITE}/${a.slug}?size=${size}&input=${o.id}&seed=${SEED36}` : "";
      rows.push([
        a.name, a.id, o.name, size, SEED36,
        s.comparisons, s.swaps, s.writes, s.comparisons + s.swaps + s.writes,
        replay, "SortingAlgo", replay || `${SITE}/data/how-much-work/`, LAST_CHECKED,
      ]);
    }
  }

const cell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const out = rows.map((r) => r.map(cell).join(",")).join("\n") + "\n";
// The HF Space and the Python package each ship their own copy.
for (const path of ["dataset/data.csv", "dataset/tools/hf_space/data.csv", "dataset/tools/pypi_package/sortingalgo_bench/data.csv"])
  writeFileSync(join(ROOT, path), out);
console.log(`dataset/data.csv: ${rows.length - 1} rows (+ copies in tools/)`);
