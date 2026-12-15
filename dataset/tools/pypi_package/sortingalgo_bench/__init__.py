"""sortingalgo-bench: deterministic operation counts for nine sorting algorithms.

A Python port of the step generators behind https://sortingalgo.com, with the same counting
rules, the same seeded input arrays and the bundled benchmark dataset.

    >>> import sortingalgo_bench as sb
    >>> sb.count("insertion", sb.generate_items(10, "random", seed=2026))
    {'comparisons': 31, 'swaps': 25, 'writes': 0}
    >>> sb.lookup("merge", "reversed", 1000)["comparisons"]
    5044

Counting rules (identical to the site's race clock):
  * comparisons: each time two values are compared;
  * swaps: each exchange of two positions;
  * writes: each "move" (merge sort and radix sort shift one value to a new position;
    a move counts once however far the value travels).

Dataset: CC BY 4.0, SortingAlgo (https://sortingalgo.com). Code: MIT.
"""
from __future__ import annotations

import csv
import math
from functools import lru_cache
from importlib import resources
from typing import Dict, Iterator, List, Optional, Tuple

__version__ = "0.1.0"
__all__ = [
    "ALGORITHMS", "DISTRIBUTIONS", "SIZES", "SEED", "SOURCE_URL", "DOI",
    "seeded_random", "generate_items", "steps", "count", "load", "lookup", "compare",
]

SOURCE_URL = "https://sortingalgo.com"
DOI = "10.5281/zenodo.24510183"
SEED = 2026
SIZES = (10, 20, 40, 100, 200, 400, 1000)

ALGORITHMS = ("selection", "insertion", "bubble", "cocktail", "shell", "quick", "merge", "heap", "radix")
# Dataset spelling -> site spelling.
DISTRIBUTIONS = {
    "random": "random",
    "nearly_sorted": "nearlySorted",
    "reversed": "reversed",
    "sorted": "sorted",
    "few_unique": "fewUnique",
}

Step = Tuple  # ("compare", i, j) | ("swap", i, j) | ("move", from, to)

_M32 = 0xFFFFFFFF


# ---------------------------------------------------------------- inputs

def seeded_random(seed: int):
    """mulberry32, bit-for-bit the same sequence as the site's seededRandom()."""
    state = seed & _M32

    def imul(a: int, b: int) -> int:
        return (a * b) & _M32

    def rnd() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _M32
        t = state
        t = imul(t ^ (t >> 15), t | 1)
        t = (t ^ ((t + imul(t ^ (t >> 7), t | 61)) & _M32)) & _M32
        return ((t ^ (t >> 14)) & _M32) / 4294967296

    return rnd


def _js_round(x: float) -> int:
    return math.floor(x + 0.5)


def generate_items(n: int, distribution: str = "random", seed: int = SEED) -> List[int]:
    """The input array the site builds for size n, distribution and seed."""
    order = DISTRIBUTIONS.get(distribution, distribution)
    rnd = seeded_random(seed)
    if order == "fewUnique":
        step = 50 / 5
        return [int(step * (1 + math.floor(rnd() * 5))) for _ in range(n)]
    if n <= 40:
        seen: Dict[int, None] = {}
        while len(seen) < n:
            seen[_js_round(rnd() * (50 - 5) + 5)] = None
        items = list(seen)
    else:
        items = list(range(1, n + 1))
        for i in range(n - 1, 0, -1):
            j = math.floor(rnd() * (i + 1))
            items[i], items[j] = items[j], items[i]
    if order == "random":
        return items
    items.sort()
    if order == "sorted":
        return items
    if order == "reversed":
        return items[::-1]
    if order == "nearlySorted":
        for _ in range(max(1, _js_round(n / 10)) if n > 1 else 0):
            i = math.floor(rnd() * (n - 1))
            items[i], items[i + 1] = items[i + 1], items[i]
        return items
    raise ValueError(f"unknown distribution {distribution!r}")


# ---------------------------------------------------------------- generators
# Each reads the live array, which the caller mutates after every swap/move (as on the site).

def _selection(a):
    n = len(a)
    for i in range(n - 1):
        m = i
        for j in range(i + 1, n):
            yield ("compare", j, m)
            if a[j] < a[m]:
                m = j
        if m != i:
            yield ("swap", i, m)


def _insertion(a):
    for i in range(1, len(a)):
        for j in range(i, 0, -1):
            yield ("compare", j - 1, j)
            if a[j - 1] <= a[j]:
                break
            yield ("swap", j - 1, j)


def _bubble(a):
    n = len(a)
    for i in range(n - 1):
        swapped = False
        for j in range(n - 1 - i):
            yield ("compare", j, j + 1)
            if a[j] > a[j + 1]:
                yield ("swap", j, j + 1)
                swapped = True
        if not swapped:
            return


def _cocktail(a):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        swapped = False
        for j in range(lo, hi):
            yield ("compare", j, j + 1)
            if a[j] > a[j + 1]:
                yield ("swap", j, j + 1)
                swapped = True
        if not swapped:
            return
        hi -= 1
        swapped = False
        for j in range(hi, lo, -1):
            yield ("compare", j - 1, j)
            if a[j - 1] > a[j]:
                yield ("swap", j - 1, j)
                swapped = True
        if not swapped:
            return
        lo += 1


def _shell(a):
    n = len(a)
    gap = n // 2
    while gap > 0:
        for i in range(gap, n):
            j = i
            while j >= gap:
                yield ("compare", j - gap, j)
                if a[j - gap] <= a[j]:
                    break
                yield ("swap", j - gap, j)
                j -= gap
        gap //= 2


def _quick(a):
    # Lomuto partition, last element as pivot. Explicit stack keeps n = 1,000 sorted input
    # inside Python's recursion limit; the order of work matches the recursive original.
    stack = [(0, len(a) - 1)]
    while stack:
        lo, hi = stack.pop()
        if lo >= hi:
            continue
        store = lo
        for i in range(lo, hi):
            yield ("compare", i, hi)
            if a[i] < a[hi]:
                if i != store:
                    yield ("swap", i, store)
                store += 1
        if store != hi:
            yield ("swap", store, hi)
        stack.append((store + 1, hi))
        stack.append((lo, store - 1))


def _merge(a):
    def sort_range(lo, hi):
        if hi - lo <= 1:
            return
        mid = (lo + hi) // 2
        yield from sort_range(lo, mid)
        yield from sort_range(mid, hi)
        left, right, merged = a[lo:mid], a[mid:hi], 0
        while left or right:
            target = lo + merged
            right_index = target + len(left)
            if left and right:
                yield ("compare", target, right_index)
                take_left = left[0] <= right[0]
            else:
                take_left = bool(left)
            (left if take_left else right).pop(0)
            merged += 1
            yield ("move", target if take_left else right_index, target)

    yield from sort_range(0, len(a))


def _heap(a):
    n = len(a)
    if n < 2:
        return

    def sift_down(i, size):
        while True:
            left = 2 * i + 1
            if left >= size:
                return
            child, right = left, left + 1
            if right < size:
                yield ("compare", left, right)
                if a[right] > a[left]:
                    child = right
            yield ("compare", child, i)
            if a[child] <= a[i]:
                return
            yield ("swap", i, child)
            i = child

    for i in range(n // 2 - 1, -1, -1):
        yield from sift_down(i, n)
    for end in range(n - 1, 0, -1):
        yield ("swap", 0, end)
        yield from sift_down(0, end)


def _radix(a):
    n = len(a)
    if n < 2:
        return
    mx, exp = max(a), 1
    while mx // exp > 0:
        placed = 0
        for d in range(10):
            for k in range(placed, n):
                if (a[k] // exp) % 10 != d:
                    continue
                yield ("move", k, placed)
                placed += 1
        exp *= 10


_GENERATORS = {
    "selection": _selection, "insertion": _insertion, "bubble": _bubble, "cocktail": _cocktail,
    "shell": _shell, "quick": _quick, "merge": _merge, "heap": _heap, "radix": _radix,
}


def steps(algorithm: str, items: List[int]) -> Iterator[Step]:
    """Yield every compare/swap/move step while sorting a copy of items."""
    if algorithm not in _GENERATORS:
        raise ValueError(f"unknown algorithm {algorithm!r}; choose from {ALGORITHMS}")
    a = list(items)
    for step in _GENERATORS[algorithm](a):
        kind, x, y = step
        if kind == "swap":
            a[x], a[y] = a[y], a[x]
        elif kind == "move":
            a.insert(y, a.pop(x))
        yield step
    if any(a[k - 1] > a[k] for k in range(1, len(a))):
        raise AssertionError(f"{algorithm} left the array unsorted")


def count(algorithm: str, items: List[int]) -> Dict[str, int]:
    """Comparisons, swaps and writes for one run, by the site's rules."""
    c = {"comparisons": 0, "swaps": 0, "writes": 0}
    key = {"compare": "comparisons", "swap": "swaps", "move": "writes"}
    for kind, _, _ in steps(algorithm, items):
        c[key[kind]] += 1
    return c


# ---------------------------------------------------------------- bundled dataset

_INT_COLS = ("array_size_n", "comparisons", "swaps", "writes", "total_operations")


@lru_cache(maxsize=1)
def _rows() -> Tuple[dict, ...]:
    with resources.files(__package__).joinpath("data.csv").open(encoding="utf-8", newline="") as f:
        out = []
        for r in csv.DictReader(f):
            for c in _INT_COLS:
                r[c] = int(r[c])
            out.append(r)
    return tuple(out)


def load(algorithm: Optional[str] = None, distribution: Optional[str] = None, n: Optional[int] = None) -> List[dict]:
    """Rows of the bundled dataset, optionally filtered."""
    return [
        dict(r) for r in _rows()
        if (algorithm is None or r["algorithm_id"] == algorithm)
        and (distribution is None or r["input_distribution"] == distribution)
        and (n is None or r["array_size_n"] == n)
    ]


def lookup(algorithm: str, distribution: str, n: int) -> dict:
    """The single dataset row for (algorithm, distribution, n)."""
    rows = load(algorithm, distribution, n)
    if not rows:
        raise KeyError((algorithm, distribution, n))
    return rows[0]


def compare(distribution: str, n: int, metric: str = "total_operations") -> List[Tuple[str, int]]:
    """All algorithms for one distribution and size, fewest operations first."""
    return sorted(((r["algorithm_id"], r[metric]) for r in load(distribution=distribution, n=n)), key=lambda x: x[1])
