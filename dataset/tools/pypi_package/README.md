# sortingalgo-bench

Exact, reproducible operation counts (comparisons, swaps and writes) for nine textbook sorting algorithms, by the same rules as the step-by-step visualizer at [SortingAlgo](https://sortingalgo.com). It ships with the 315-row benchmark dataset (CC BY 4.0, DOI: 10.5281/zenodo.24510183).

```bash
pip install sortingalgo-bench
```

```python
import sortingalgo_bench as sb

# Look up the published dataset
sb.lookup("quick", "sorted", 1000)          # one row as a dict
sb.compare("nearly_sorted", 400)            # [(algorithm, total_operations), ...] fewest first

# Count your own run with the same rules
items = sb.generate_items(100, "reversed", seed=2026)   # the site's exact input array
sb.count("heap", items)                     # {'comparisons': ..., 'swaps': ..., 'writes': ...}

# Or step through it
for kind, i, j in sb.steps("bubble", [3, 1, 2]):
    print(kind, i, j)
```

Algorithms: `selection`, `insertion`, `bubble`, `cocktail`, `shell`, `quick`, `merge`, `heap`, `radix`.
Distributions: `random`, `nearly_sorted`, `reversed`, `sorted`, `few_unique`.

## Counting rules

- **comparison**: two values compared once.
- **swap**: two positions exchanged.
- **write**: one value moved to a new position (merge sort and radix sort). A move counts once however far the value travels, so `writes` is a step count, not a count of individual memory writes.

Quick sort is Lomuto with the last element as pivot; Shell sort uses gaps n/2, n/4, …, 1; radix sort is LSD base 10 and makes no comparisons. Every row of the bundled dataset is recomputed by this package's own code in its test suite.

## Licence and citation

Code: MIT. Dataset (`data.csv`): CC BY 4.0. Please credit **SortingAlgo (https://sortingalgo.com)** and cite DOI 10.5281/zenodo.24510183.
