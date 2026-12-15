import type { SortAlgorithm } from "./types";

export const cocktailPseudocode = [
  "lo, hi = 0, n-1",
  "while lo < hi:",
  "  swapped = false  # forward",
  "  for j from lo to hi-1:",
  "    if a[j] > a[j+1]:",
  "      swap them; swapped = true",
  "  if not swapped: stop",
  "  a[hi] is in place; hi = hi - 1",
  "  swapped = false  # backward",
  "  for j from hi down to lo+1:",
  "    if a[j-1] > a[j]:",
  "      swap them; swapped = true",
  "  if not swapped: stop",
  "  a[lo] is in place; lo = lo + 1",
];

// Bubble sort in both directions, so small values near the end don't crawl.
export const cocktailSort: SortAlgorithm = function* (arr) {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo < hi) {
    let swapped = false;
    for (let j = lo; j < hi; j++) {
      yield { type: "compare", i: j, j: j + 1, line: 4 };
      if (arr[j] > arr[j + 1]) {
        yield { type: "swap", i: j, j: j + 1, line: 5 };
        swapped = true;
      }
    }
    if (!swapped) {
      yield { type: "highlight", line: 6 };
      return;
    }
    yield { type: "done", indices: [hi], line: 7 };
    hi--;

    swapped = false;
    for (let j = hi; j > lo; j--) {
      yield { type: "compare", i: j - 1, j, line: 10 };
      if (arr[j - 1] > arr[j]) {
        yield { type: "swap", i: j - 1, j, line: 11 };
        swapped = true;
      }
    }
    if (!swapped) {
      yield { type: "highlight", line: 12 };
      return;
    }
    yield { type: "done", indices: [lo], line: 13 };
    lo++;
  }
};
