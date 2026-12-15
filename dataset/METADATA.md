# Canonical metadata

Copy these fields verbatim onto every platform. Concept DOI (always resolves to the latest version): https://doi.org/10.5281/zenodo.24510183. Version 1.0.0 DOI: 10.5281/zenodo.24510184.

| Field | Value |
|---|---|
| **Canonical title** | Deterministic Operation Counts (Comparisons, Swaps, and Array Writes) Across Sorting Algorithms and Input Distributions Dataset (2026) |
| **Short title** (Wikidata label, ≤ 80-char fields) | Deterministic Operation Counts Across Sorting Algorithms and Input Distributions Dataset |
| **Author / publisher** | SortingAlgo (https://sortingalgo.com) |
| **Licence** | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) |
| **Version** | 1.0.0 |
| **Publication date** | set to the Zenodo publication date |
| **DOI** | 10.5281/zenodo.24510183 |
| **Homepage** | https://sortingalgo.com |
| **Methodology page** | https://sortingalgo.com/data/how-much-work/ |
| **Subject** | Computer and Information Science; algorithms and data structures; computer science education |
| **Keywords** | sorting algorithms; computer science; algorithm complexity; benchmarks; data structures; CS education |
| **Rows / columns** | 315 rows, 13 columns |
| **Primary key** | algorithm_name, array_size_n, input_distribution |
| **Files** | data.csv (CSV, UTF-8, comma-separated), README.md |

## Tone rule

Describe it strictly as a computer science education and empirical algorithm complexity benchmark dataset. Use neutral academic wording. No marketing adjectives, no "best/fastest" claims, no calls to action beyond the citation.

## Canonical description (plain text, ~150 words)

> This dataset records exact, deterministic operation counts (comparisons, swaps and array writes) for nine sorting algorithms: selection, insertion, bubble, cocktail shaker, Shell, quick (Lomuto, last-element pivot), merge, heap and LSD radix sort. Each algorithm is run on five input distributions (random, nearly sorted, reversed, already sorted, few unique values) at array sizes n = 10, 20, 40, 100, 200, 400 and 1,000, giving 315 rows. Inputs come from a fixed-seed PRNG (mulberry32, seed 2026), so every count is reproducible. Counts were produced by the step generators of the SortingAlgo visualizer (https://sortingalgo.com) and independently recomputed by a separate Python implementation. Runs up to n = 400 include a replay URL that animates the exact run. The data is intended for computer science teaching and for empirical comparison with asymptotic complexity bounds. It measures operation counts, not execution time. Licensed CC BY 4.0. DOI: 10.5281/zenodo.24510183.

## Canonical description (HTML, for Zenodo / Dataverse / B2SHARE rich-text fields)

```html
<p>This dataset records exact, deterministic operation counts (comparisons, swaps and array writes) for nine sorting algorithms: selection, insertion, bubble, cocktail shaker, Shell, quick (Lomuto, last-element pivot), merge, heap and LSD radix sort. Each is run on five input distributions (random, nearly sorted, reversed, already sorted, few unique values) at array sizes n = 10, 20, 40, 100, 200, 400 and 1,000, giving 315 rows.</p>
<p>Inputs come from a fixed-seed PRNG (mulberry32, seed 2026), so every count is reproducible. Counts were produced by the step generators of the <a href="https://sortingalgo.com">SortingAlgo</a> visualizer and independently recomputed by a separate Python implementation. Runs up to n = 400 include a replay URL that animates the exact run. Full methodology: <a href="https://sortingalgo.com/data/how-much-work/">sortingalgo.com/data/how-much-work</a>.</p>
<p>The data is intended for computer science teaching and for empirical comparison with asymptotic complexity bounds. It measures operation counts, not execution time. Licensed CC BY 4.0. DOI: 10.5281/zenodo.24510183.</p>
```

## Variable codebook (ICPSR / Dataverse)

See the Columns table in `README.md`. Each row is one sorting run. Unit of analysis: (algorithm, input distribution, array size). No human subjects, no personal data, no sampling weights.

## Platform-specific fields

| Platform | Field | Value |
|---|---|---|
| Kaggle | Subtitle (≤ 80 chars) | Exact comparisons, swaps & writes for 9 sorts × 5 inputs × 7 sizes |
| Kaggle / HF | Tags | sorting-algorithms, computer-science, algorithm-complexity, benchmarks, data-structures, education |
| Tableau Public | Viz title | Exact Comparisons & Array Writes Across Sorting Algorithms by Input Distribution |
| Tableau Public | External link | https://sortingalgo.com |
| Datawrapper | Source name / URL | SortingAlgo / https://sortingalgo.com |
| HF Space | Slug | sorting-algorithm-benchmarks |
| PyPI | Package | sortingalgo-bench |
| Wikidata | P31 / P123 / P275 / P577 / P856 / P356 | dataset (Q1172284) / SortingAlgo / CC BY 4.0 (Q20007257) / publication date / https://sortingalgo.com / DOI |

## Datawrapper embed

_To be filled after publishing (Phase 2, step 10):_

```html
<!-- Datawrapper embed code here -->
<p>Source: <a href="https://sortingalgo.com">SortingAlgo</a></p>
```
