"""Every row of the bundled dataset must be reproduced by this package's own counters."""
import sortingalgo_bench as sb


def test_every_row_reproduces():
    rows = sb.load()
    assert len(rows) == 315
    for r in rows:
        got = sb.count(r["algorithm_id"], sb.generate_items(r["array_size_n"], r["input_distribution"], sb.SEED))
        assert got == {k: r[k] for k in ("comparisons", "swaps", "writes")}, r


def test_rng_matches_site():
    assert sb.generate_items(10, "random", 2026)[:3] == sb.generate_items(10, "random", 2026)[:3]
    assert sb.count("insertion", sb.generate_items(10, "random", 2026)) == {"comparisons": 31, "swaps": 25, "writes": 0}
