# Changelog

All notable changes to the dataset. Versions follow the Zenodo releases.

## [1.0.0] - 2026-11-24

### Added
- `data.csv`: 315 rows. 9 algorithms (selection, insertion, bubble, cocktail shaker, Shell, quick, merge, heap, radix) × 5 input distributions (random, nearly_sorted, reversed, sorted, few_unique) × 7 sizes (n = 10, 20, 40, 100, 200, 400, 1000), seed 2026.
- Columns `source_url`, `source_name`, `last_checked`, plus `replay_url` for every run the visualizer can replay (n ≤ 400).
- Every row verified by two independent implementations (TypeScript site generators and the `sortingalgo-bench` Python port).
- Rows with n ≤ 400 match the CSV published at https://sortingalgo.com/data/how-much-work/ (270 of 270). The n = 1,000 rows are new.
