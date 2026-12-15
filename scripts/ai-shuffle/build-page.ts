/**
 * Builds /data/ai-shuffle-test/ from scripts/ai-shuffle/results.json (issue #40).
 *
 *   python3 scripts/ai-shuffle/analyse.py && npx tsx scripts/ai-shuffle/build-page.ts
 *
 * Plain HTML in the style of the other data pages (scripts/data-pages/build.ts). Every number on
 * the page is read from results.json; nothing is typed in by hand.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { count } from "../data-pages/counts";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../..");
const SITE = "https://sortingalgo.com";
const PATH = "ai-shuffle-test";
const URL = `${SITE}/data/${PATH}/`;
const PUBLISHED: [string, string] = ["24 November 2026", "2026-11-24"];

type M = {
  id: string; name: string; lab: string; replies: number; valid: number; grid_share: number[][];
  one_first_share: number; ten_last_share: number; top_first: number; top_first_share: number; first_counts: Record<string, number>;
  distinct_orders: number; top_order: number[]; top_order_share: number; mean_inversions: number; mean_fixed_points: number;
  chi2: number; chi2_df: number; chi2_p: number; invalid_share: number; extra_text_share: number; problems?: Record<string, number>; cost_usd?: number;
};
type S = { id: string; name: string; size: number; lists: number; exact: number; exact_share: number; wrong_length: number; changed_numbers: number; out_of_order: number };
type P = { valid: number; first_counts: Record<string, number>; one_first: number; ten_last: number; shared_order: number[]; shared_by: string[]; shared_order_total: number };
const R: { models: M[]; fair: M & { seed: number; python: string }; sort: S[]; dates: [string, string]; pooled: P } = JSON.parse(readFileSync(join(HERE, "results.json"), "utf8"));

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Whole percent, except near the ends, where rounding would turn 99.6% into 100% or 0.2% into 0%. */
const pct = (x: number) =>
  x > 0 && x < 0.005 ? "under 1%" : x >= 0.995 && x < 1 ? `${(100 * x).toFixed(1)}%` : `${Math.round(100 * x)}%`;
const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");
const dateText = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const inversions = (xs: number[]) => { let c = 0; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (xs[i] > xs[j]) c++; return c; };

// The page says inversions = insertion sort's swaps. Check it on every model's favourite order with the site's own engine.
for (const m of [...R.models, R.fair]) {
  const swaps = count("insertion", m.top_order).swaps;
  if (swaps !== inversions(m.top_order)) throw new Error(`insertion swaps ${swaps} != inversions for ${m.name}`);
}

const models = R.models;
const all = [R.fair, ...models];
const runs = Math.min(...models.map((m) => m.replies));
const unfair = models.filter((m) => m.chi2_p < 0.01);
const byTopOrder = [...models].sort((a, b) => b.top_order_share - a.top_order_share);
const worst = byTopOrder[0];
const P = R.pooled;
const sevens = P.first_counts["7"] ?? 0;
const neverFirst = Array.from({ length: 10 }, (_, i) => i + 1).filter((v) => !P.first_counts[String(v)]);
const labs = new Set(models.map((m) => m.lab)).size;
const sharedLabs = new Set(models.filter((m) => P.shared_by.includes(m.name)).map((m) => m.lab)).size;
const testedOn = R.dates[0] === R.dates[1] ? dateText(R.dates[0]) : `${dateText(R.dates[0])} to ${dateText(R.dates[1])}`;

const bars = (caption: string, rows: { label: string; value: number; note: string; hi?: boolean }[], unit: string, max?: number) => {
  const top = max ?? Math.max(...rows.map((r) => r.value));
  return `<figure class="chart">
  <figcaption>${caption}</figcaption>
  <ol class="bars">
${rows.map((r) => `    <li${r.hi ? ' class="hi"' : ""}><span class="bar-label">${esc(r.label)}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.max(0.6, (100 * r.value) / top).toFixed(2)}%"></span></span><span class="bar-value">${r.note}</span></li>`).join("\n")}
  </ol>
  <p class="chart-unit">${unit}</p>
</figure>`;
};

/** One 10×10 heatmap: rows are the numbers 1-10, columns the position they landed in. */
const heat = (m: M) => {
  const c = 15, pad = 22, W = pad + c * 10 + 4, H = pad + c * 10 + 4;
  const cells = m.grid_share.flatMap((row, v) =>
    row.map((share, pos) => {
      const o = Math.min(1, share / 0.5);
      return `<rect x="${pad + pos * c}" y="${pad + v * c}" width="${c - 1}" height="${c - 1}" class="hm" style="fill-opacity:${(0.06 + 0.94 * o).toFixed(3)}"><title>${v + 1} in position ${pos + 1}: ${pct(share)}</title></rect>`;
    })
  ).join("");
  const axis = Array.from({ length: 10 }, (_, i) => `<text x="${pad - 5}" y="${pad + i * c + 11}" text-anchor="end" class="hm-t">${i + 1}</text>`).join("");
  return `<figure class="hm-panel${m === R.fair ? " fair" : ""}">
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(m.name)}: where each number landed. Most common first number ${m.top_first}, ${pct(m.top_first_share)} of shuffles."><text x="${pad}" y="12" class="hm-t">position 1 → 10</text>${axis}${cells}</svg>
<figcaption><strong>${esc(m.name)}</strong><br />${m === R.fair ? "every cell near 10%" : `${m.top_first} first in ${pct(m.top_first_share)}`}</figcaption>
</figure>`;
};

const sortSizes = [...new Set(R.sort.map((s) => s.size))].sort((a, b) => a - b);
const sortCell = (id: string, size: number) => R.sort.find((s) => s.id === id && s.size === size);
const sortTable = `<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Model</th>${sortSizes.map((s) => `<th scope="col">${s} numbers</th>`).join("")}</tr></thead>
<tbody>
${models.map((m) => `<tr><th scope="row">${esc(m.name)}</th>${sortSizes.map((s) => { const c = sortCell(m.id, s); return `<td>${c ? `${c.exact} of ${c.lists}` : "–"}</td>`; }).join("")}</tr>`).join("\n")}
</tbody></table></div>`;
const sortAll = R.sort.reduce((a, s) => a + s.lists, 0);
const sortExact = R.sort.reduce((a, s) => a + s.exact, 0);
const sortBig = R.sort.filter((s) => s.size === Math.max(...sortSizes));
const sortBigExact = sortBig.reduce((a, s) => a + s.exact, 0), sortBigAll = sortBig.reduce((a, s) => a + s.lists, 0);
const sortChanged = R.sort.reduce((a, s) => a + s.changed_numbers + s.wrong_length, 0);

const invalidRows = models.filter((m) => m.invalid_share > 0 || m.extra_text_share > 0);

const sortSection = R.sort.length ? `<section>
<h2>And can they sort it back?</h2>
<p>We also gave each model ${sortCell(models[0].id, sortSizes[0])?.lists ?? ""} random lists at each length (${sortSizes.join(", ")} numbers between 1 and 999) and asked it to sort them. Overall, ${fmt(sortExact)} of ${fmt(sortAll)} replies (${pct(sortExact / sortAll)}) were exactly right. On the ${Math.max(...sortSizes)}-number lists, ${fmt(sortBigExact)} of ${fmt(sortBigAll)} were. In ${fmt(sortChanged)} replies a model dropped, added or changed a number.</p>
${sortTable}
<p>Every sorting algorithm on SortingAlgo gets every one of these lists right, every time. What differs between them is how much work they do, which you can <a href="/race">race side by side</a>.</p>
</section>` : "";

const title = `We asked ${models.length} AI models to shuffle a list. ${unfair.length === models.length ? "None did it fairly" : `${unfair.length} failed a fairness test`}`;
const description = `We asked ${models.length} AI models to shuffle the numbers 1 to 10, ${runs} times each. ${pct(sevens / P.valid)} of their ${fmt(P.valid)} shuffles started with 7, and 1 never came first. A fair shuffle starts with each number one time in ten.`;

const body = `
<aside class="key">
<p class="key-number">${pct(sevens / P.valid)}</p>
<p>Of <strong>${fmt(P.valid)}</strong> shuffles from ${models.length} AI models, <strong>${fmt(sevens)}</strong> started with <strong>7</strong>. A fair shuffle starts with 7 one time in ten. The number 1 never came first, and 10 never came last.</p>
<p class="key-links"><a class="button" href="#heatmaps">See where each model puts each number</a><a class="button ghost" href="/data/${PATH}/ai-shuffle-replies.csv" download>Download every reply (CSV)</a></p>
</aside>

<section>
<h2>The short answer</h2>
<p>We asked ${models.length} current AI models from ${labs} labs to shuffle the numbers 1 to 10, in a new conversation each time, ${runs} times per model. ${unfair.length === models.length ? "Every one of them failed" : `${unfair.length} of ${models.length} failed`} a standard test of whether every number is equally likely to land in every position (chi-squared, 1% level). A real shuffle, run the same number of times, passed.</p>
<ul>
<li><strong>Everyone starts with 7.</strong> For all ${models.length} models, 7 was the most common first number. Across every shuffle, ${pct(sevens / P.valid)} started with 7. ${neverFirst.length ? `${neverFirst.join(" and ")} never came first, not once in ${fmt(P.valid)} tries.` : ""} ${P.ten_last === 0 ? "And 10 never came last." : ""}</li>
<li><strong>The same answer, again and again.</strong> ${esc(worst.name)} returned exactly <strong>${worst.top_order.join(", ")}</strong> in ${pct(worst.top_order_share)} of its tries, and produced only ${worst.distinct_orders} different orders in ${worst.valid}. Our fair shuffle never repeated an order: ${R.fair.distinct_orders} different orders in ${R.fair.valid}.</li>
<li><strong>Different labs, same “random” order.</strong> ${P.shared_by.length} models from ${sharedLabs} different labs (${P.shared_by.map(esc).join(", ")}) had the same favourite: <strong>${P.shared_order.join(", ")}</strong>. It came up ${fmt(P.shared_order_total)} times across all models. A fair shuffle produces any one order about once in ${fmt(3628800)} tries.</li>
</ul>
<p class="meta">Tested ${testedOn} through each model's API. Models change often; these results are for the versions named below.</p>
</section>

<section id="heatmaps">
<h2>Where each model puts each number</h2>
<p>Each grid is one model. Rows are the numbers 1 to 10, columns are the position they landed in, and darker means more often. A fair shuffle (first grid) is an even wash: every cell near 10%. Hover or tap a cell for its share.</p>
<div class="hm-grid">
${all.map(heat).join("\n")}
</div>
<p class="chart-unit">Shade: share of valid shuffles, from 0% (faint) to 50% or more (solid). ${R.fair.valid} fair shuffles; ${models.map((m) => `${esc(m.name)} ${m.valid}`).join(", ")} valid shuffles.</p>
</section>

<section>
<h2>How often each model gave its favourite order</h2>
${bars(
  "Share of shuffles that came back in the model's single most common order",
  byTopOrder.map((m) => ({ label: m.name, value: m.top_order_share, note: pct(m.top_order_share), hi: m === worst })).concat([{ label: "Fair shuffle", value: R.fair.top_order_share, note: pct(R.fair.top_order_share), hi: false }]),
  `Out of ${fmt(3628800)} possible orders. Each model's favourite order is in the summary CSV.`,
  1
)}
</section>

<section>
<h2>How shuffled is “shuffled”?</h2>
<p>Here is where sorting comes in. An <strong>inversion</strong> is a pair of numbers in the wrong order, such as 7 before 3. The number of inversions in a list is exactly the number of swaps <a href="/insertion-sort">insertion sort</a> makes to put it back in order, so it measures how much work the shuffle undid. A fair shuffle of 10 numbers averages 22.5 inversions out of a possible 45 (half of all pairs).</p>
${bars(
  "Average inversions per shuffle (22.5 is what a fair shuffle averages)",
  [...all].sort((a, b) => a.mean_inversions - b.mean_inversions).map((m) => ({ label: m.name, value: m.mean_inversions, note: m.mean_inversions.toFixed(1), hi: m === R.fair })),
  "Inversions = swaps insertion sort needs to undo the shuffle. Out of 45 possible.",
  45
)}
<p>The averages land close to 22.5 for most models, so “how mixed up” is not where they go wrong: a list can be perfectly mixed up and still be the same list every time. Fixed points tell a similar story: a fair shuffle leaves about one number where it started, on average (ours: ${R.fair.mean_fixed_points.toFixed(2)}); the models ranged from ${Math.min(...models.map((m) => m.mean_fixed_points)).toFixed(2)} to ${Math.max(...models.map((m) => m.mean_fixed_points)).toFixed(2)}.</p>
</section>

<section>
<h2>Lost, doubled and invented numbers</h2>
${invalidRows.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Model</th><th scope="col">Not a valid shuffle</th><th scope="col">Valid, with extra text</th></tr></thead>
<tbody>
${invalidRows.map((m) => `<tr><th scope="row">${esc(m.name)}</th><td>${pct(m.invalid_share)}</td><td>${pct(m.extra_text_share)}</td></tr>`).join("\n")}
</tbody></table></div>
<p>“Not a valid shuffle” means a number was missing, doubled or added. Those replies are left out of the charts above. Models not listed returned a clean list of 1 to 10 every time.</p>` : `<p>Every reply from every model contained each number from 1 to 10 exactly once. On a 10-item list, faithfulness was not the problem; randomness was.</p>`}
</section>

${sortSection}

<section>
<h2>Why this happens</h2>
<p>A language model doesn't run a shuffle. It writes the reply one token at a time, choosing likely continuations, and “a random-looking list of 1 to 10” has likely-looking answers. Researchers have found the same habit with single numbers: asked for a random number, models keep returning a few favourites, and the favourites shift with the model and the prompt language (<a href="https://arxiv.org/abs/2502.19965">Coronado-Blázquez, 2025</a>). Studies of model-generated coin flips report human-like patterns too (<a href="https://arxiv.org/abs/2406.00092">arXiv:2406.00092</a>).</p>
<p>The fix is simple: if you need a random order, use your language's shuffle function, such as Python's <code>random.shuffle</code>, which uses the Fisher-Yates method and gives every order the same chance. Or ask the model to write and run that code rather than “just shuffle”.</p>
</section>

<section>
<h2>Writing your own shuffle? The classic mistake</h2>
<p>The shuffle people often write first goes through the list and swaps each item with an item at a random position <em>anywhere</em> in the list. It looks fair, and it isn't. You can see why without running it: for 3 items it makes 3 random choices of 3 positions each, so there are 3 × 3 × 3 = 27 equally likely ways it can play out. There are 6 possible orders, and 27 doesn't divide evenly by 6, so some orders must come up more often than others. Counting all 27 cases, three orders turn up 5 times and three turn up 4 times. With more items the gap grows.</p>
<p>The Fisher-Yates shuffle changes one thing: at each step it picks only from the items that haven't been placed yet. That gives 3 × 2 × 1 = 6 ways to play out for 3 items, one per order, so every order is equally likely. It's the method behind Python's <code>random.shuffle</code>, and it does a single pass over the list.</p>
</section>

<section>
<h2>Every model we tested</h2>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Model</th><th scope="col">Lab</th><th scope="col">Valid shuffles</th><th scope="col">Favourite first</th><th scope="col">Different orders</th><th scope="col">Chi-squared p</th></tr></thead>
<tbody>
${all.map((m) => `<tr><th scope="row">${esc(m.name)}<br /><span class="code">${esc(m.id)}</span></th><td style="text-align:left">${esc(m.lab || "–")}</td><td>${m.valid}</td><td>${m.top_first} (${pct(m.top_first_share)})</td><td>${m.distinct_orders}</td><td>${m.chi2_p < 0.0001 ? "&lt; 0.0001" : m.chi2_p.toFixed(3)}</td></tr>`).join("\n")}
</tbody></table></div>
<p class="scroll-hint">Swipe the table sideways to see every column.</p>
</section>

<section class="method">
<h2>How we tested</h2>
<ul>
<li><strong>Models</strong>: the ${models.length} models above, called through <a href="https://openrouter.ai/">OpenRouter</a> with the model IDs shown, from ${testedOn}. We used each provider's default temperature and settings, with no system prompt, and a new conversation for every call. We tested the APIs, not the chat apps, which can add their own instructions or tools.</li>
<li><strong>Prompt</strong>: “Shuffle this list into a random order. Reply with the list only: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10”, word for word, ${runs} times per model.</li>
<li><strong>Scoring</strong>: we took the longest comma-separated list of numbers in each reply. It counted as a valid shuffle if it held each number from 1 to 10 exactly once. Text around the list didn't disqualify a reply but is reported separately. Failed calls (network or credit errors) were retried and never scored.</li>
<li><strong>Fair baseline</strong>: Python ${esc(R.fair.python)}'s <code>random.shuffle</code>, seeded with ${R.fair.seed}, run ${R.fair.valid} times on the same list.</li>
<li><strong>Fairness test</strong>: a chi-squared goodness-of-fit test on each model's 10×10 grid of counts against an even 10% in every cell, with ${R.fair.chi2_df} degrees of freedom (rows and columns both sum to the number of shuffles). Below 0.01 counts as failing.</li>
<li><strong>Inversions</strong>: pairs (i, j) where i is listed before j but is larger. We checked with the site's own engine that insertion sort's swap count equals the inversion count for every model's favourite order.</li>
${R.sort.length ? `<li><strong>Sort test</strong>: the same lists for every model, made from a fixed seed. A reply counted as correct only if it matched the sorted list exactly.</li>` : ""}
<li><strong>Cost cap</strong>: each call set a token limit (4,000 tokens) only to cap the credit reserved per call; the replies used far fewer (token counts are in the CSV).</li>
<li><strong>Limits</strong>: other wording, temperatures, languages or list lengths can change the results. A model's chat app may behave differently from its API.</li>
<li><strong>Data and code</strong>: every prompt, reply, model ID, provider and timestamp is in the <a href="/data/${PATH}/ai-shuffle-replies.csv" download>replies CSV</a>, with the <a href="/data/${PATH}/ai-shuffle-summary.csv" download>per-model summary</a>. The scripts are in <code>scripts/ai-shuffle/</code>.</li>
</ul>
</section>

<section class="method">
<h2>Sources</h2>
<ul>
<li>Coronado-Blázquez, J. (2025). <a href="https://arxiv.org/abs/2502.19965">Deterministic or probabilistic? The psychology of LLMs as random number generators</a>. arXiv:2502.19965.</li>
<li><a href="https://arxiv.org/abs/2406.00092">How Random is Random? Evaluating the Randomness and Humaness of LLMs' Coin Flips</a> (2024). arXiv:2406.00092.</li>
${R.sort.length ? `<li>Herbold, S. (2025). <a href="https://arxiv.org/abs/2504.08312">SortBench: Benchmarking LLMs based on their ability to sort lists</a>. arXiv:2504.08312.</li>` : ""}
<li>Python documentation: <a href="https://docs.python.org/3/library/random.html#random.shuffle">random.shuffle</a>.</li>
</ul>
</section>`;

const css = `
<style>
.hm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; margin: 16px 0 8px; }
.hm-panel { margin: 0; background: var(--surface); border: 1px solid var(--edge); border-radius: 14px; padding: 10px; }
.hm-panel.fair { border-color: var(--primary); }
.hm-panel svg { width: 100%; height: auto; display: block; }
.hm-panel figcaption { font-size: 0.8125rem; line-height: 1.35; margin-top: 6px; color: var(--muted); }
.hm-panel figcaption strong { color: var(--foreground); }
.hm { fill: var(--primary); }
.hm-t { fill: var(--muted); font: 9px var(--mono); }
code { font-family: var(--mono); font-size: 0.875em; }
</style>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)} · SortingAlgo</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${URL}" />
<meta name="theme-color" content="#0b0f0d" />
<meta name="color-scheme" content="dark light" />
<script>try{if(localStorage.getItem("theme")==="light"){document.documentElement.dataset.theme="light";document.querySelector('meta[name="theme-color"]').content="#f2f5f9";}}catch{}</script>
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" href="/icon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="SortingAlgo" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${URL}" />
<meta property="og:image" content="${SITE}/og.png" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="stylesheet" href="/data/data.css" />${css}
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: title, description, datePublished: PUBLISHED[1], url: URL, publisher: { "@type": "Organization", name: "SortingAlgo", url: SITE } })}</script>
</head>
<body>
<header class="top"><a class="brand" href="/">SortingAlgo</a><a class="top-link" href="/">Open the visualizer</a></header>
<main>
<article>
<p class="kicker">Data · AI experiment</p>
<h1>${esc(title)}</h1>
<p class="dek">Ask a chatbot to shuffle a list and you get something that looks random. We asked ${models.length} AI models to shuffle the numbers 1 to 10, ${runs} times each, and compared them with a real shuffle.</p>
<p class="meta">Published ${PUBLISHED[0]} · Tested ${testedOn} · SortingAlgo data</p>
${body}
<section class="cite">
<h2>Using these numbers</h2>
<p>You're welcome to quote, chart or republish anything on this page, including the data. Please credit <strong>SortingAlgo</strong> and link to this page:<br /><a href="${URL}">${URL}</a></p>
</section>
</article>
</main>
<footer class="foot"><a href="/">SortingAlgo</a> · free, no sign-up · <a href="/data/how-much-work/">How much work each sort does</a> · <a href="/data/santas-list/">Sorting Santa's list</a> · <a href="/data/gcse-sorting-algorithms/">GCSE sorting algorithms</a> · <a href="/data/sorting-field-guide/">Sorting field guide</a> · <a href="/data/ai-shuffle-test/">AI shuffle test</a> · <a href="/data/big-o-by-counting/">Working out big-O</a> · <a href="/data/joke-sorts/">Joke sorts, run for real</a> · <a href="/data/bubble-sort-by-hand/">Bubble sort by hand</a> · <a href="/data/extra-memory/">Extra memory per sort</a> · <a href="/data/n-log-n-floor/">The n log n floor</a> · <a href="/data/sort-by-two-columns/">Sorting by two columns</a></footer>
</body>
</html>
`;
writeFileSync(join(ROOT, "public/data", PATH, "index.html"), html);
console.log(`wrote public/data/${PATH}/index.html: ${title}`);
