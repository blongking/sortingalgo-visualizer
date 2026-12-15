import { bubbleSortWith } from "./bubbleSort";
import { sortAlgorithms } from "./generators";
import { shellSortWith } from "./shellSort";
import { quickSortWith } from "./quickSort";
import type { Algorithm, SortAlgorithm, SortOptions } from "./types";

/** The generator that records `algorithm`; only quick and bubble sort take options. Shared by the page and its worker. */
export const generatorFor = (algorithm: Algorithm, { pivot, earlyExit, gaps }: SortOptions): SortAlgorithm => {
  if (algorithm === "quick") return quickSortWith(pivot);
  if (algorithm === "bubble") return bubbleSortWith(earlyExit);
  if (algorithm === "shell") return shellSortWith(gaps);
  return sortAlgorithms[algorithm];
};
