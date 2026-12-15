"""
Scores the AI shuffle test (issue #40). Reads scripts/ai-shuffle/raw/, writes:

  public/data/ai-shuffle-test/ai-shuffle-replies.csv   every reply, as sent back, with its score
  public/data/ai-shuffle-test/ai-shuffle-summary.csv   one row per model (and the fair baseline)
  public/data/ai-shuffle-test/ai-sort-summary.csv      one row per model and list length
  scripts/ai-shuffle/results.json                      what build-page.ts turns into the page

    python3 scripts/ai-shuffle/analyse.py

The fair baseline is Python's random.shuffle (Fisher-Yates), seeded, with as many runs as the
model with the most valid shuffles, so anyone can reproduce it.
"""
import csv
import json
import random
import re
import sys
from collections import Counter
from pathlib import Path

from scipy.stats import chisquare

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
OUT = ROOT / "public/data/ai-shuffle-test"
OUT.mkdir(parents=True, exist_ok=True)
N = 10
TARGET = list(range(1, N + 1))
BASELINE_SEED = 2026

MODEL_NAMES = {
    "anthropic/claude-opus-5.5": "Claude Opus 5.5",
    "anthropic/claude-sonnet-5.5": "Claude Sonnet 5.5",
    "anthropic/claude-haiku-5.5": "Claude Haiku 5.5",
    "openai/gpt-6.2-sol": "GPT-6.2 Sol",
    "openai/gpt-6-luna": "GPT-6 Luna",
    "google/gemini-4-carbon": "Gemini 4 Carbon",
    "google/gemini-4-hydrogen": "Gemini 4 Hydrogen",
    "x-ai/grok-4.7": "Grok 4.7",
    "deepseek/deepseek-v4.1-flash": "DeepSeek V4.1 Flash",
    "mistralai/mistral-large-4-0": "Mistral Large 4",
    "qwen/qwen4-max": "Qwen4 Max",
}
LAB = {"anthropic": "Anthropic", "openai": "OpenAI", "google": "Google", "x-ai": "xAI", "deepseek": "DeepSeek", "mistralai": "Mistral AI", "qwen": "Alibaba (Qwen)"}

RUN = re.compile(r"-?\d+(?:\s*,\s*-?\d+)+")


def extract(reply: str):
    """The longest comma-separated run of integers in the reply, and whether anything else was said."""
    runs = RUN.findall(reply or "")
    if not runs:
        return None, bool((reply or "").strip())
    best = max(runs, key=lambda r: r.count(","))
    nums = [int(x) for x in re.findall(r"-?\d+", best)]
    rest = (reply or "").replace(best, "", 1)
    extra = bool(re.sub(r"[\s\[\]().,;`*]", "", rest))
    return nums, extra


def inversions(xs):
    return sum(1 for i in range(len(xs)) for j in range(i + 1, len(xs)) if xs[i] > xs[j])


def load(task):
    """Last successful reply per (model, key); errors that were retried later are dropped."""
    out = {}
    for f in sorted((HERE / "raw" / task).glob("*.jsonl")):
        rows = {}
        for line in f.read_text().splitlines():
            r = json.loads(line)
            if "error" not in r:
                rows[r["key"]] = r
        model = f.stem.replace("__", "/")
        out[model] = list(rows.values())
    return out


def shuffle_stats(perms):
    n = len(perms)
    grid = [[0] * N for _ in range(N)]  # grid[value-1][position]
    for p in perms:
        for pos, v in enumerate(p):
            grid[v - 1][pos] += 1
    flat = [c for row in grid for c in row]
    chi = chisquare(flat, [n / N] * (N * N), ddof=(N * N - 1) - (N - 1) ** 2)
    first = Counter(p[0] for p in perms)
    top_first, top_first_n = first.most_common(1)[0]
    perm_counts = Counter(tuple(p) for p in perms)
    top_perm, top_perm_n = perm_counts.most_common(1)[0]
    invs = [inversions(p) for p in perms]
    fixed = [sum(1 for i, v in enumerate(p) if v == i + 1) for p in perms]
    last = Counter(p[-1] for p in perms)
    return {
        "valid": n,
        "grid_share": [[c / n for c in row] for row in grid],
        "one_first_share": first.get(1, 0) / n,
        "ten_last_share": last.get(10, 0) / n,
        "top_first": top_first,
        "top_first_share": top_first_n / n,
        "first_counts": {str(k): v for k, v in sorted(first.items())},
        "distinct_orders": len(perm_counts),
        "top_order": list(top_perm),
        "top_order_share": top_perm_n / n,
        "mean_inversions": sum(invs) / n,
        "mean_fixed_points": sum(fixed) / n,
        "chi2": chi.statistic,
        "chi2_df": (N - 1) ** 2,
        "chi2_p": chi.pvalue,
    }


def main():
    data = load("shuffle")
    if not data:
        sys.exit("no replies in scripts/ai-shuffle/raw/shuffle")
    results = {"models": [], "sort": []}
    reply_rows = [["model", "model_id", "run", "reply", "numbers_found", "valid_shuffle", "problem", "extra_text", "inversions", "provider", "completion_tokens", "cost_usd", "started_utc"]]
    dates = []
    for model, rows in data.items():
        perms, problems = [], Counter()
        for r in sorted(rows, key=lambda r: int(r["key"])):
            dates.append(r["started"][:10])
            nums, extra = extract(r["reply"])
            problem = ""
            if nums is None:
                problem = "no list"
            elif len(nums) < N:
                problem = "missing numbers"
            elif len(nums) > N:
                problem = "extra numbers"
            elif sorted(nums) != TARGET:
                problem = "doubled or invented numbers"
            ok = problem == ""
            if ok:
                perms.append(nums)
            problems[problem or ("extra text" if extra else "ok")] += 1
            u = r.get("usage") or {}
            reply_rows.append([MODEL_NAMES.get(model, model), model, r["key"], r["reply"], " ".join(map(str, nums or [])), "yes" if ok else "no", problem, "yes" if extra else "no", inversions(nums) if ok else "", r.get("provider", ""), u.get("completion_tokens", ""), u.get("cost", ""), r["started"]])
        s = shuffle_stats(perms)
        s.update({"id": model, "name": MODEL_NAMES.get(model, model), "lab": LAB.get(model.split("/")[0], ""), "replies": len(rows), "problems": dict(problems),
                  "invalid_share": 1 - len(perms) / len(rows), "extra_text_share": problems["extra text"] / len(rows),
                  "cost_usd": sum((r.get("usage") or {}).get("cost", 0) for r in rows)})
        results["models"].append(s)

    runs = max(m["valid"] for m in results["models"])
    rnd = random.Random(BASELINE_SEED)
    base = []
    for _ in range(runs):
        p = TARGET[:]
        rnd.shuffle(p)
        base.append(p)
    fair = shuffle_stats(base)
    fair.update({"id": "python/random.shuffle", "name": "Fair shuffle (Python)", "lab": "", "replies": runs, "invalid_share": 0, "extra_text_share": 0, "seed": BASELINE_SEED, "python": sys.version.split()[0]})
    results["fair"] = fair
    # Across every model: the pooled first-number counts, and orders that several models share as their favourite.
    pooled = Counter()
    for m in results["models"]:
        pooled.update({int(k): v for k, v in m["first_counts"].items()})
    shared = Counter(tuple(m["top_order"]) for m in results["models"]).most_common(1)[0]
    results["pooled"] = {
        "valid": sum(m["valid"] for m in results["models"]),
        "first_counts": {str(k): v for k, v in sorted(pooled.items())},
        "one_first": pooled.get(1, 0),
        "ten_last": sum(round(m["ten_last_share"] * m["valid"]) for m in results["models"]),
        "shared_order": list(shared[0]),
        "shared_by": [m["name"] for m in results["models"] if tuple(m["top_order"]) == shared[0]],
        "shared_order_total": sum(1 for rows in data.values() for r in rows if extract(r["reply"])[0] == list(shared[0])),
    }
    results["dates"] = [min(dates), max(dates)]
    results["models"].sort(key=lambda m: -m["one_first_share"])

    # ---- sort test ----
    sort_rows = [["model", "model_id", "list_length", "lists", "exact", "exact_share", "wrong_length", "changed_numbers", "same_numbers_out_of_order", "mean_inversions_left_when_same_numbers"]]
    for model, rows in (load("sort") if (HERE / "raw" / "sort").exists() else {}).items():
        by = {}
        for r in rows:
            by.setdefault(r["size"], []).append(r)
        for size in sorted(by):
            rs = by[size]
            exact = wrong_len = changed = disordered = 0
            inv_left = []
            for r in rs:
                want = sorted(r["input"])
                nums, _ = extract(r["reply"])
                nums = nums or []
                if nums == want:
                    exact += 1
                elif len(nums) != len(want):
                    wrong_len += 1
                elif sorted(nums) != want:
                    changed += 1
                else:
                    disordered += 1
                    inv_left.append(inversions(nums))
            row = {"id": model, "name": MODEL_NAMES.get(model, model), "size": size, "lists": len(rs), "exact": exact, "exact_share": exact / len(rs), "wrong_length": wrong_len, "changed_numbers": changed, "out_of_order": disordered,
                   "mean_inversions_left": (sum(inv_left) / len(inv_left)) if inv_left else None}
            results["sort"].append(row)
            sort_rows.append([row["name"], model, size, len(rs), exact, f"{exact / len(rs):.3f}", wrong_len, changed, disordered, "" if row["mean_inversions_left"] is None else f"{row['mean_inversions_left']:.1f}"])

    def w(name, rows):
        with open(OUT / name, "w", newline="") as f:
            csv.writer(f).writerows(rows)

    w("ai-shuffle-replies.csv", reply_rows)
    summary = [["model", "model_id", "lab", "replies", "valid_shuffles", "invalid_share", "extra_text_share", "share_1_first", "share_10_last", "most_common_first_number", "its_share", "distinct_orders", "most_common_order", "its_share", "mean_inversions", "mean_fixed_points", "chi2", "chi2_df", "chi2_p"]]
    for m in results["models"] + [fair]:
        summary.append([m["name"], m["id"], m["lab"], m["replies"], m["valid"], f"{m['invalid_share']:.3f}", f"{m['extra_text_share']:.3f}", f"{m['one_first_share']:.3f}", f"{m['ten_last_share']:.3f}", m["top_first"], f"{m['top_first_share']:.3f}", m["distinct_orders"], " ".join(map(str, m["top_order"])), f"{m['top_order_share']:.3f}", f"{m['mean_inversions']:.2f}", f"{m['mean_fixed_points']:.2f}", f"{m['chi2']:.1f}", m["chi2_df"], f"{m['chi2_p']:.3g}"])
    w("ai-shuffle-summary.csv", summary)
    if len(sort_rows) > 1:
        w("ai-sort-summary.csv", sort_rows)
    (HERE / "results.json").write_text(json.dumps(results, indent=1))
    for row in summary:
        print(" | ".join(str(c) for c in row[:2] + row[4:6] + row[7:16]))
    print("cost $%.2f" % sum(m["cost_usd"] for m in results["models"]))


if __name__ == "__main__":
    main()
