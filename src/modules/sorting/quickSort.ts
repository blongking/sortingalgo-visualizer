import { seededRandom } from "@/utils/random";
import { range } from "./timeline";
import type { PivotRule, SortAlgorithm, Step } from "./types";

export const quickPseudocode = [
  "quicksort(lo, hi):",
  "  if lo >= hi: done, return",
  "  pivot = a[hi]  (chosen one goes here)",
  "  store = lo",
  "  for i from lo to hi-1:",
  "    if a[i] < pivot:",
  "      swap a[i] and a[store]",
  "      store = store + 1",
  "  swap a[store] and a[hi]",
  "  pivot is in its final place",
  "  quicksort(lo, store-1)",
  "  quicksort(store+1, hi)",
];

/** The position in lo..hi the rule takes its pivot from. Ties in the median go to the earlier position. */
const pivotPosition = (arr: readonly number[], lo: number, hi: number, rule: PivotRule, random: () => number): number => {
  const mid = lo + Math.floor((hi - lo) / 2);
  switch (rule) {
    case "last":
      return hi;
    case "first":
      return lo;
    case "middle":
      return mid;
    case "random":
      return lo + Math.floor(random() * (hi - lo + 1));
    case "median": {
      const three = [lo, mid, hi].sort((a, b) => arr[a] - arr[b] || a - b);
      return three[1];
    }
  }
};

// Lomuto partition: the chosen pivot is swapped to the end of its range, then partitioned against.
function* sortRange(
  arr: readonly number[],
  lo: number,
  hi: number,
  rule: PivotRule,
  random: () => number
): Generator<Step, void> {
  if (lo > hi) return;
  if (lo === hi) {
    yield { type: "done", indices: [lo], line: 1 };
    return;
  }

  // Dim everything outside this partition and mark the pivot; one that isn't last is swapped there first.
  const at = pivotPosition(arr, lo, hi, rule, random);
  yield { type: "highlight", focus: range(lo, hi + 1), pivot: at, temp: [], line: 2 };
  if (at !== hi) yield { type: "swap", i: at, j: hi, line: 2 };

  // Everything left of `store` is smaller than the pivot.
  let store = lo;
  for (let i = lo; i < hi; i++) {
    yield { type: "compare", i, j: hi, line: 5 };
    if (arr[i] < arr[hi]) {
      if (i !== store) {
        yield { type: "swap", i, j: store, temp: range(lo, store + 1), line: 6 };
      } else {
        yield { type: "highlight", temp: range(lo, store + 1), line: 7 };
      }
      store++;
    }
  }

  if (store !== hi) yield { type: "swap", i: store, j: hi, line: 8 };
  // The pivot is now in its final place.
  yield { type: "done", indices: [store], temp: [], pivot: null, line: 9 };

  yield* sortRange(arr, lo, store - 1, rule, random);
  yield* sortRange(arr, store + 1, hi, rule, random);
}

/** Quick sort taking its pivots by `rule`. The random rule is seeded from the array, so one array always replays the same run. */
export const quickSortWith =
  (rule: PivotRule): SortAlgorithm =>
  (arr) =>
    sortRange(arr, 0, arr.length - 1, rule, seededRandom(arr.reduce((hash, value, i) => (hash * 31 + value + i) >>> 0, 17)));

export const quickSort: SortAlgorithm = quickSortWith("last");
