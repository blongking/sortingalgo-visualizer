<div align="center">

<img src="public/icon.svg" width="72" alt="" />

# SortingAlgo

**Sorting algorithms, one move at a time.**

Watch sorting algorithms run step by step, race them on the same array, and test what you've understood. Free, with nothing locked.

[sortingalgo.com](https://sortingalgo.com) · [Leer en español](README.es.md)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.txt)

</div>

<a href="https://sortingalgo.com/race?size=40&input=random&mode=bars&seed=1t56tk2&race=insertion,bubble,quick,merge&speed=4x"><img src="docs/readme/sorting.gif" alt="Insertion, Bubble, Quick and Merge Sort racing on the same array" /></a>

## What's here

- **Nine sorts:** Selection, Insertion, Bubble, Cocktail Shaker, Shell, Quick, Merge, Heap and Radix, from 10 to 400 items, at the root of the site (`/quick-sort`).
- **One step at a time:** play, pause, step back and forth, or drag to any point of the run.
- **The code, lit up:** pseudocode with the running line highlighted, and each step in plain words.
- **Races:** two to four sorts on the same array and the same operation clock, to see which one really does less work (`/race`).
- **Guess mode:** playback stops before a key moment and asks what happens next, keeping score and streak.
- **Share any run:** the link carries the exact array and settings, so others see what you see.
- **Concept pages** under `/learn`: binary heap, binary search tree (with AVL balancing), topological sort and Kruskal.
- **English and Spanish**, on phones, tablets and desktop, with keyboard shortcuts, screen reader text for every step, and support for reduced motion.

## Run locally

```bash
git clone https://github.com/blongking/sortingalgo-visualizer.git && cd sortingalgo-visualizer
pnpm install
pnpm dev   # http://localhost:5173
```

Needs Node 24+ and pnpm. Commands, tests and rules for changes: [CONTRIBUTING.md](CONTRIBUTING.md).

## How it's built

- **[`GLOSSARY.md`](GLOSSARY.md)** and **[`docs/adr/`](docs/adr):** one shared language (a *run*, a *racer*, a *key moment*) and the decisions behind the design.
- **[`UX.md`](UX.md):** the interface rules the screens are checked against.
- **Tests on four screens:** Playwright and axe on iPhone, iPad (portrait and landscape) and desktop, plus a check that every step sentence fits its caption.

## License

[MIT](LICENSE.txt)
