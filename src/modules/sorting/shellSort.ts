import { gapsFor } from "./shellGaps";
import type { GapRule, SortAlgorithm } from "./types";

export const shellPseudocode = [
  "gap = first gap of the sequence",
  "while gap > 0:",
  "  for i from gap to n-1:",
  "    j = i",
  "    while j >= gap and a[j-gap] > a[j]:",
  "      swap a[j-gap] and a[j]",
  "      j = j - gap",
  "  gap = next gap in the sequence",
];

// Positions in the same gap group as `i`, up to `i`: i, i-gap, i-2·gap, …
const gapGroup = (i: number, gap: number) => {
  const group: number[] = [];
  for (let k = i % gap; k <= i; k += gap) group.push(k);
  return group;
};

// Insertion sort on items `gap` apart, with the gaps shrinking down to 1 (halving by default).
export const shellSortWith =
  (rule: GapRule): SortAlgorithm =>
  function* (arr) {
    const n = arr.length;
    let firstGap = true;
    for (const gap of gapsFor(rule, n)) {
      yield { type: "highlight", temp: [], line: firstGap ? 0 : 7 };
      firstGap = false;
      for (let i = gap; i < n; i++) {
        for (let j = i; j >= gap; j -= gap) {
          // Show the gap group being insertion-sorted when we start on `i`.
          const temp = j === i ? gapGroup(i, gap) : undefined;
          yield { type: "compare", i: j - gap, j, temp, line: 4 };
          if (arr[j - gap] <= arr[j]) break;
          yield { type: "swap", i: j - gap, j, line: 5 };
        }
      }
    }
  };

export const shellSort: SortAlgorithm = shellSortWith("halving");
