---
license: cc-by-4.0
pretty_name: Deterministic Operation Counts Across Sorting Algorithms and Input Distributions (2026)
language:
- en
tags:
- sorting-algorithms
- algorithm-complexity
- benchmarks
- computer-science-education
- data-structures
size_categories:
- n<1K
task_categories:
- tabular-regression
configs:
- config_name: default
  data_files: data.csv
---

# Deterministic Operation Counts (Comparisons, Swaps, and Array Writes) Across Sorting Algorithms and Input Distributions Dataset (2026)

Published by **[SortingAlgo](https://sortingalgo.com)** · Licence **CC BY 4.0** · DOI [10.5281/zenodo.24510183](https://doi.org/10.5281/zenodo.24510183)

## What it is

Exact counts of the basic operations nine textbook sorting algorithms perform on the same input arrays: selection, insertion, bubble, cocktail shaker, Shell, quick, merge, heap and radix sort. Each algorithm is run on five input distributions (random, nearly sorted, reversed, already sorted, few unique values) at seven array sizes n = 10, 20, 40, 100, 200, 400 and 1,000. That gives 9 × 5 × 7 = **315 rows**.

Every count is deterministic. The inputs come from a fixed-seed generator, so re-running the code gives identical numbers, and every run with n ≤ 400 can be replayed step by step in the browser from its `replay_url`.

## Why

Textbooks give asymptotic bounds (O(n²), O(n log n)), but students and teachers often want to see the actual numbers: how many comparisons insertion sort saves on nearly sorted data, how badly a last-element-pivot quick sort does on sorted input, or why radix sort makes no comparisons at all. This dataset gives exact counts that can be checked, graphed and reproduced in class. Each count also links to an animation of the same run.

## Columns

| Column | Type | Description |
|---|---|---|
| `algorithm_name` | string | Display name, e.g. `Merge sort` |
| `algorithm_id` | string | Short id: `selection`, `insertion`, `bubble`, `cocktail`, `shell`, `quick`, `merge`, `heap`, `radix` |
| `input_distribution` | string | `random`, `nearly_sorted`, `reversed`, `sorted`, `few_unique` |
| `array_size_n` | integer | Number of items: 10, 20, 40, 100, 200, 400, 1000 |
| `seed` | string | PRNG seed in base 36 (`1ka` = 2026); the same seed is used for every row |
| `comparisons` | integer | Times two values were compared |
| `swaps` | integer | Times two positions were exchanged |
| `writes` | integer | Times one value was moved to a new position (merge and radix sort only; see Methodology) |
| `total_operations` | integer | `comparisons + swaps + writes` |
| `replay_url` | URL | Opens this exact run in the SortingAlgo visualizer (empty for n = 1,000, which the visualizer does not offer) |
| `source_name` | string | `SortingAlgo` |
| `source_url` | URL | The replay URL, or the methodology page for n = 1,000 |
| `last_checked` | date (YYYY-MM-DD) | Date the row was last regenerated and verified |

Primary key: (`algorithm_name`, `array_size_n`, `input_distribution`).

## Methodology

- **Implementations.** The counts come from the same step generators that drive the animations on [sortingalgo.com](https://sortingalgo.com). Each generator yields `compare`, `swap` and `move` steps, and the counter applies each one to the array before asking for the next. Choices that affect the counts:
  - Quick sort: Lomuto partition, last element as pivot, no randomisation (so sorted and reversed input are its worst cases).
  - Shell sort: Shell's original gaps n/2, n/4, …, 1.
  - Merge sort: top-down, stable (ties take from the left half).
  - Heap sort: max-heap, bottom-up heapify, sift-down with two comparisons per level.
  - Radix sort: LSD, base 10, stable distribution by digit. It makes no comparisons.
  - Bubble and cocktail shaker sort stop early after a pass with no swaps.
- **Inputs.** A mulberry32 PRNG with seed 2026. For n ≤ 40 the values are distinct integers from 5 to 50. For n > 40 they are a permutation of 1…n. *Nearly sorted* means sorted, then round(n/10) random adjacent swaps. *Few unique* means each value is drawn from five levels (10, 20, 30, 40, 50). All nine algorithms in a row group sort the identical array.
- **Counting rules.** One comparison per `compare` step, one swap per `swap` step and one write per `move` step. A move counts once however far the value travels.
- **Verification.** Every row was computed twice by independent implementations: the site's TypeScript generators (`scripts/dataset/build.ts`) and a separate Python port (`sortingalgo-bench`, whose test suite recomputes all 315 rows). The rows with n ≤ 400 also match the CSV already published at <https://sortingalgo.com/data/how-much-work/>.

## Snapshot: total operations at n = 1,000

| Algorithm | random | nearly_sorted | reversed | sorted | few_unique |
|---|---|---|---|---|---|
| Selection sort | 500,494 | 499,588 | 500,000 | 499,500 | 500,289 |
| Insertion sort | 504,614 | 1,183 | 999,000 | 999 | 391,651 |
| Bubble sort | 751,120 | 3,086 | 999,000 | 999 | 676,299 |
| Cocktail shaker sort | 639,209 | 3,086 | 999,000 | 999 | 554,642 |
| Shell sort | 22,356 | 8,190 | 16,416 | 8,006 | 11,317 |
| Quick sort | 15,081 | 459,669 | 500,000 | 499,500 | 104,500 |
| Merge sort | 18,694 | 14,961 | 15,020 | 14,908 | 18,113 |
| Heap sort | 25,845 | 27,245 | 24,281 | 27,291 | 21,595 |
| Radix sort | 4,000 | 4,000 | 4,000 | 4,000 | 2,000 |

## Limitations

- **One seed per cell.** The random, nearly sorted and few-unique rows are a single sample each, not an average. Other seeds give different counts for those distributions. Sorted and reversed inputs do not depend on the seed.
- **Operation counts, not time.** No wall-clock timing, cache, memory or language effects are measured. Counts are not comparable to hardware benchmarks.
- **`writes` is a step count.** One `move` shifts a value to a new index, which on a real array is many element writes. Swaps are also not converted into writes. Compare `writes` across merge and radix sort only, and read it alongside `swaps` elsewhere.
- **Radix sort's counts depend on the value range** (number of decimal digits), not just n. Values here are at most 1,000.
- **Specific variants.** Other pivot rules, gap sequences or optimisations (e.g. insertion sort with binary search, randomised quick sort) give different numbers.

## Licence and citation

Data: [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). You may share and adapt it for any purpose with attribution.

> SortingAlgo (2026). *Deterministic Operation Counts (Comparisons, Swaps, and Array Writes) Across Sorting Algorithms and Input Distributions Dataset (2026)*. https://sortingalgo.com. DOI: https://doi.org/10.5281/zenodo.24510183

## Update schedule

The dataset is regenerated whenever an algorithm, the input generator or the counting rules change on sortingalgo.com, and otherwise reviewed quarterly. Each release gets a new Zenodo version (the concept DOI always resolves to the latest one), and the changes are listed in `CHANGELOG.md`.

## Related

- Interactive visualizer: https://sortingalgo.com
- Methodology page and charts: https://sortingalgo.com/data/how-much-work/
- Python package: `pip install sortingalgo-bench`
