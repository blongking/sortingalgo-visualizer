/**
 * Operation counts for the data pages, from the same sort generators the site animates.
 * A step is counted the way the site's race clock counts it (src/modules/sorting/timeline.ts):
 * a compare is one comparison, a swap one swap, a move one write.
 */
import { generateItems } from "../../src/modules/sorting/generateItems";
import { seededRandom } from "../../src/utils/random";
import { sortAlgorithms as SORT_GENERATORS } from "../../src/modules/sorting/generators";
import type { InputOrder, Stats } from "../../src/modules/sorting/types";

export const count = (algorithm: keyof typeof SORT_GENERATORS, items: number[]): Stats => {
  const arr = [...items];
  const stats: Stats = { comparisons: 0, swaps: 0, writes: 0 };
  for (const step of SORT_GENERATORS[algorithm](arr)) {
    if (step.type === "compare") stats.comparisons++;
    else if (step.type === "swap") {
      stats.swaps++;
      [arr[step.i], arr[step.j]] = [arr[step.j], arr[step.i]];
    } else if (step.type === "move") {
      stats.writes++;
      const [v] = arr.splice(step.from, 1);
      arr.splice(step.to, 0, v);
    }
  }
  for (let k = 1; k < arr.length; k++) if (arr[k - 1] > arr[k]) throw new Error(`${algorithm} left the array unsorted`);
  return stats;
};

export const itemsFor = (size: number, order: InputOrder, seed: number) => generateItems(size, order, seededRandom(seed));
