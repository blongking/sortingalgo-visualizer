/**
 * Builds the data pages under public/data/ (issue #7): plain HTML, no app bundle, so they load fast,
 * read well on phones and can be quoted and linked. Every count comes from the site's own sort
 * generators (./counts.ts), so a replay link on the page reproduces the exact run.
 *
 *   npx tsx scripts/data-pages/build.ts
 *
 * Commit what it writes. Re-run it after changing a sort, the item generator, or the copy below.
 */
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { count, itemsFor } from "./counts";
import { sortAlgorithms } from "../../src/modules/sorting/generators";
import { seededRandom } from "../../src/utils/random";
import { sortingAlgorithms } from "../../src/modules/sorting/algorithms";
import type { Algorithm, InputOrder, Stats } from "../../src/modules/sorting/types";
import { graphSearches } from "../../src/modules/graphs/searches";
import type { Graph } from "../../src/modules/graphs/types";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(ROOT, "public/data");
const SITE = "https://sortingalgo.com";
const PUBLISHED = "12 November 2026";
const SEED = 2026;
const SEED36 = SEED.toString(36);
const SIZES = [10, 20, 40, 100, 200, 400] as const;
/** The list size the pages quote and link: the largest a phone shows as bars (MAX_MOBILE_SIZE), so every replay link opens the same run on any device. */
const N = 200;

const ALGORITHMS: { id: Algorithm; name: string; slug: string }[] = [
  { id: "selection", name: "Selection sort", slug: "selection-sort" },
  { id: "insertion", name: "Insertion sort", slug: "insertion-sort" },
  { id: "bubble", name: "Bubble sort", slug: "bubble-sort" },
  { id: "cocktail", name: "Cocktail shaker sort", slug: "cocktail-shaker-sort" },
  { id: "shell", name: "Shell sort", slug: "shell-sort" },
  { id: "quick", name: "Quick sort", slug: "quick-sort" },
  { id: "merge", name: "Merge sort", slug: "merge-sort" },
  { id: "heap", name: "Heap sort", slug: "heap-sort" },
  { id: "radix", name: "Radix sort", slug: "radix-sort" },
];
const ORDERS: { id: InputOrder; name: string }[] = [
  { id: "random", name: "Random" },
  { id: "nearlySorted", name: "Nearly sorted" },
  { id: "reversed", name: "Reversed" },
  { id: "sorted", name: "Already sorted" },
  { id: "fewUnique", name: "Few unique values" },
];
const algo = (id: Algorithm) => ALGORITHMS.find((a) => a.id === id)!;

// ---------- helpers ----------
const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const total = (s: Stats) => s.comparisons + s.swaps + s.writes;
const runUrl = (a: Algorithm, order: InputOrder, size: number) => `/${algo(a).slug}?size=${size}&input=${order}&seed=${SEED36}`;
const raceUrl = (racers: Algorithm[], order: InputOrder, size: number) =>
  `/race?size=${size}&input=${order}&seed=${SEED36}&race=${racers.join(",")}`;
const write = (path: string, text: string) => {
  mkdirSync(dirname(join(OUT, path)), { recursive: true });
  writeFileSync(join(OUT, path), text);
};
const csv = (rows: (string | number)[][]) =>
  rows.map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c)).join(",")).join("\n") + "\n";

/** A bar chart in plain HTML: readable at any width, no script. */
const bars = (caption: string, rows: { label: string; value: number; note?: string; hi?: boolean }[], unit: string) => {
  const max = Math.max(...rows.map((r) => r.value));
  return `<figure class="chart">
  <figcaption>${caption}</figcaption>
  <ol class="bars">
${rows
  .map(
    (r) => `    <li${r.hi ? ' class="hi"' : ""}><span class="bar-label">${esc(r.label)}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.max(0.6, (100 * r.value) / max).toFixed(2)}%"></span></span><span class="bar-value">${r.note ?? fmt(r.value)}</span></li>`
  )
  .join("\n")}
  </ol>
  <p class="chart-unit">${unit}</p>
</figure>`;
};

const page = (o: {
  path: string;
  title: string;
  description: string;
  kicker: string;
  h1: string;
  dek: string;
  body: string;
  /** Publication date as shown ("24 November 2026") and as ISO (2026-11-24); defaults to the first batch of pages. */
  published?: [string, string];
  head?: string;
}) => {
  const [publishedText, publishedIso] = o.published ?? [PUBLISHED, "2026-11-12"];
  const url = `${SITE}/data/${o.path}/`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(o.title)} · SortingAlgo</title>
<meta name="description" content="${esc(o.description)}" />
<link rel="canonical" href="${url}" />
<meta name="theme-color" content="#0b0f0d" />
<meta name="color-scheme" content="dark light" />
<script>try{if(localStorage.getItem("theme")==="light"){document.documentElement.dataset.theme="light";document.querySelector('meta[name="theme-color"]').content="#f2f5f9";}}catch{}</script>
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" href="/icon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="SortingAlgo" />
<meta property="og:title" content="${esc(o.title)}" />
<meta property="og:description" content="${esc(o.description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${SITE}/og.png" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="stylesheet" href="/data/data.css" />${o.head ?? ""}
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: o.h1,
    description: o.description,
    datePublished: publishedIso,
    url,
    publisher: { "@type": "Organization", name: "SortingAlgo", url: SITE },
  })}</script>
</head>
<body>
<header class="top"><a class="brand" href="/">SortingAlgo</a><a class="top-link" href="/">Open the visualizer</a></header>
<main>
<article>
<p class="kicker">${o.kicker}</p>
<h1>${o.h1}</h1>
<p class="dek">${o.dek}</p>
<p class="meta">Published ${publishedText} · SortingAlgo data</p>
${o.body}
<section class="cite">
<h2>Using these numbers</h2>
<p>You're welcome to quote, chart or republish anything on this page. Please credit <strong>SortingAlgo</strong> and link to this page:<br /><a href="${url}">${url}</a></p>
</section>
</article>
</main>
<footer class="foot"><a href="/">SortingAlgo</a> · free, no sign-up · <a href="/data/how-much-work/">How much work each sort does</a> · <a href="/data/santas-list/">Sorting Santa's list</a> · <a href="/data/gcse-sorting-algorithms/">GCSE sorting algorithms</a> · <a href="/data/sorting-field-guide/">Sorting field guide</a> · <a href="/data/ai-shuffle-test/">AI shuffle test</a> · <a href="/data/big-o-by-counting/">Working out big-O</a> · <a href="/data/joke-sorts/">Joke sorts, run for real</a> · <a href="/data/bubble-sort-by-hand/">Bubble sort by hand</a> · <a href="/data/extra-memory/">Extra memory per sort</a> · <a href="/data/n-log-n-floor/">The n log n floor</a> · <a href="/data/sort-by-two-columns/">Sorting by two columns</a></footer>
</body>
</html>
`;
};

// ---------- shared assets ----------
mkdirSync(join(OUT, "fonts"), { recursive: true });
for (const [pkg, file] of [
  ["instrument-sans", "instrument-sans-latin-wght-normal.woff2"],
  ["jetbrains-mono", "jetbrains-mono-latin-wght-normal.woff2"],
])
  copyFileSync(join(ROOT, `node_modules/@fontsource-variable/${pkg}/files/${file}`), join(OUT, "fonts", file));

// ---------- 1. How much work does each sort do? ----------
const grid: Record<string, Stats> = {};
const csvRows: (string | number)[][] = [["algorithm", "input_order", "size", "seed", "comparisons", "swaps", "writes", "total_operations", "replay_url"]];
for (const size of SIZES)
  for (const o of ORDERS) {
    const items = itemsFor(size, o.id, SEED);
    for (const a of ALGORITHMS) {
      const s = count(a.id, items);
      grid[`${a.id}|${o.id}|${size}`] = s;
      csvRows.push([a.id, o.id, size, SEED36, s.comparisons, s.swaps, s.writes, total(s), SITE + runUrl(a.id, o.id, size)]);
    }
  }
const g = (a: Algorithm, o: InputOrder, size = N) => grid[`${a}|${o}|${size}`];
write("how-much-work/sorting-work-counts.csv", csv(csvRows));

const ordersRow = (o: InputOrder, hi: Algorithm[]) =>
  ALGORITHMS.map((a) => ({ label: a.name, value: total(g(a.id, o)), hi: hi.includes(a.id) })).sort((x, y) => x.value - y.value);

const sortedIns = total(g("insertion", "sorted"));
const sortedQuick = total(g("quick", "sorted"));
const nearIns = total(g("insertion", "nearlySorted"));
const nearQuick = total(g("quick", "nearlySorted"));
const rndBubble = total(g("bubble", "random"));
const rndQuick = total(g("quick", "random"));
const rndMerge = total(g("merge", "random"));
const revBubble = total(g("bubble", "reversed"));
const revMerge = total(g("merge", "reversed"));
const growth = (a: Algorithm) => total(g(a, "random", 400)) / total(g(a, "random", 200));
const ratio = (x: number, y: number) => Math.round(x / y);

const tableHead = `<tr><th scope="col">Algorithm</th>${ORDERS.map((o) => `<th scope="col">${o.name}</th>`).join("")}</tr>`;
const tableBody = ALGORITHMS.map(
  (a) =>
    `<tr><th scope="row"><a href="/${a.slug}">${a.name}</a></th>${ORDERS.map(
      (o) => `<td><a href="${runUrl(a.id, o.id, N)}">${fmt(total(g(a.id, o.id)))}</a></td>`
    ).join("")}</tr>`
).join("\n");

write(
  "how-much-work/index.html",
  page({
    path: "how-much-work",
    title: "How much work does each sorting algorithm do? We counted every step",
    description: `Nine sorting algorithms, five kinds of input, every comparison, swap and write counted. On ${N} numbers already in order, insertion sort needs ${fmt(sortedIns)} steps; quick sort needs ${fmt(sortedQuick)}.`,
    kicker: "Data · Computer Science Education Week",
    h1: "How much work does each sorting algorithm do? We counted every step",
    dek: `We ran nine sorting algorithms on the same ${N} numbers, in five different starting orders, and counted every comparison, swap and write. The algorithm that wins depends far more on the input than most students expect.`,
    body: `
<aside class="key">
<p class="key-number">${ratio(sortedQuick, sortedIns)}×</p>
<p>On a list of ${N} numbers that is <strong>already in order</strong>, insertion sort is finished after <strong>${fmt(sortedIns)}</strong> comparisons. Quick sort, the version that picks the last item as its pivot, makes <strong>${fmt(sortedQuick)}</strong>: ${ratio(sortedQuick, sortedIns)} times as many.</p>
<p class="key-links"><a class="button" href="${raceUrl(["insertion", "quick"], "sorted", N)}">Watch the race</a><a class="button ghost" href="/data/how-much-work/sorting-work-counts.csv" download>Download the data (CSV)</a></p>
</aside>

<section>
<h2>1. A “fast” sort can be the slowest on an easy list</h2>
<p>Quick sort is usually taught as the fast one, and on shuffled numbers it is: ${fmt(rndQuick)} operations for ${N} random values, the fewest of any algorithm here that compares items. But this version always picks the last item as its pivot. When the list is already in order, every split is lopsided and it compares almost every pair: ${fmt(sortedQuick)} comparisons, exactly the same as selection sort.</p>
<p>Insertion sort is the opposite. It looks slow on random input, but on a sorted list it checks each neighbour once and stops: ${fmt(sortedIns)} comparisons.</p>
${bars(`Total operations to sort ${N} numbers that are already in order`, ordersRow("sorted", ["insertion", "quick"]), "Operations = comparisons + swaps + writes. Shorter is less work.")}
</section>

<section>
<h2>2. “Nearly sorted” is where insertion sort shines</h2>
<p>Real lists are often almost in order: a leaderboard after one more game, a register with a few late additions. We took the sorted list and made ${N / 10} random swaps of neighbouring numbers (one for every ten items). Insertion sort needed <strong>${fmt(nearIns)}</strong> operations. Quick sort needed <strong>${fmt(nearQuick)}</strong>, about ${ratio(nearQuick, nearIns)} times as many.</p>
${bars(`Total operations to sort ${N} nearly sorted numbers`, ordersRow("nearlySorted", ["insertion", "quick"]), "Operations = comparisons + swaps + writes.")}
</section>

<section>
<h2>3. On shuffled numbers, bubble sort does ${ratio(rndBubble, rndQuick)} times the work of quick sort</h2>
<p>On ${N} random values, bubble sort needed ${fmt(rndBubble)} operations; merge sort needed ${fmt(rndMerge)} and quick sort ${fmt(rndQuick)}. Reverse the list and the gap widens: bubble sort makes ${fmt(revBubble)} operations against merge sort's ${fmt(revMerge)}.</p>
${bars(`Total operations to sort ${N} random numbers`, ordersRow("random", ["bubble", "quick", "merge"]), "Operations = comparisons + swaps + writes.")}
</section>

<section>
<h2>4. Double the list, and bubble sort's work goes up four times</h2>
<p>Going from 200 to 400 random numbers multiplied bubble sort's work by ${growth("bubble").toFixed(1)} and insertion sort's by ${growth("insertion").toFixed(1)}, while merge sort's grew by ${growth("merge").toFixed(1)} and quick sort's by ${growth("quick").toFixed(1)}. That is the difference between n² and n log n that GCSE and A-level students are asked to explain, measured instead of memorised.</p>
${bars(
  "Bubble sort vs merge sort: total operations on random lists of growing size",
  SIZES.flatMap((s) => [
    { label: `${s} · bubble`, value: total(g("bubble", "random", s)), hi: true },
    { label: `${s} · merge`, value: total(g("merge", "random", s)) },
  ]),
  "Same random list for both algorithms at each size."
)}
</section>

<section>
<h2>5. Radix sort never compares two items</h2>
<p>Radix sort sorts by digits instead: ones, then tens, then hundreds. On ${N} numbers up to ${N} that is three passes of ${N} placements: ${fmt(total(g("radix", "random")))} writes whether the list starts random, sorted, reversed or nearly sorted, and no comparisons at all. (It still reads each digit, which our count doesn't include; see the method below.)</p>
</section>

<section>
<h2>All the numbers</h2>
<p>Total operations (comparisons + swaps + writes) for ${N} numbers. Tap any number to replay that exact run in the visualizer.</p>
<div class="table-wrap"><table>
<thead>${tableHead}</thead>
<tbody>
${tableBody}
</tbody>
</table></div>
<p class="scroll-hint">Swipe the table sideways to see all five starting orders.</p>
<p>The <a href="/data/how-much-work/sorting-work-counts.csv" download>CSV</a> has comparisons, swaps and writes separately, for every algorithm, input order and size from 10 to 400 (${csvRows.length - 1} runs), each with its replay link.</p>
</section>

<section class="method">
<h2>How we counted</h2>
<ul>
<li>Every count comes from the same code that animates the sorts on SortingAlgo. We ran each algorithm and counted the steps it takes: a <strong>comparison</strong> is one check of two items, a <strong>swap</strong> exchanges two items, and a <strong>write</strong> places one item (merge sort and radix sort move items rather than swap them).</li>
<li>These are counts of operations, not timings. They don't depend on the computer, the browser or the programming language.</li>
<li>Lists: ${N} numbers, made with a fixed seed (${SEED36}) so anyone can reproduce them. <em>Random</em> is the numbers 1–${N} shuffled. <em>Nearly sorted</em> is 1–${N} in order after ${N / 10} random swaps of neighbours. <em>Reversed</em> is ${N} down to 1. <em>Few unique values</em> uses five values, repeated.</li>
<li>Quick sort uses the last item of each section as its pivot (Lomuto partition). Versions that pick a random or middle pivot behave much better on sorted input; the visualizer shows the last-item version because it is the easiest to follow step by step.</li>
<li>Bubble sort stops early after a pass with no swaps. Radix sort's digit checks are not counted as comparisons, because it never compares two items with each other.</li>
<li>One seed is one list. Another shuffle gives slightly different numbers, but the same pattern.</li>
</ul>
</section>`,
  })
);

// ---------- 2. Santa's list ----------
const CHILDREN = 2_409_000_000; // under-18s worldwide, 2025: UN World Population Prospects 2024
const YEAR_S = 365.25 * 24 * 3600;
const bubbleCmp = (CHILDREN * (CHILDREN - 1)) / 2;
const mergeCmp = CHILDREN * Math.log2(CHILDREN);
const FAST = 1e9; // comparisons per second: a round number for one modern processor core
const bubbleYearsFast = bubbleCmp / FAST / YEAR_S;
const mergeSecsFast = mergeCmp / FAST;
const bubbleYearsHand = bubbleCmp / YEAR_S;
const mergeYearsHand = mergeCmp / YEAR_S;
const DEC_SECS = 24 * 24 * 3600; // 1 to 24 December
const neededRate = bubbleCmp / DEC_SECS;
const santaDemo = SIZES.map((s) => {
  const items = itemsFor(s, "random", SEED);
  return { size: s, bubble: count("bubble", items).comparisons, merge: count("merge", items).comparisons };
});
write(
  "santas-list/santas-list.csv",
  csv([
    ["quantity", "value", "unit", "how"],
    ["children_under_18_worldwide_2025", CHILDREN, "people", "UN World Population Prospects 2024, medium variant, 2025"],
    ["bubble_sort_comparisons", bubbleCmp.toExponential(4), "comparisons", "n(n-1)/2"],
    ["merge_sort_comparisons", mergeCmp.toExponential(4), "comparisons", "n log2 n (upper bound)"],
    ["bubble_sort_time_at_1bn_per_second", bubbleYearsFast.toFixed(1), "years", "comparisons / 1e9 / seconds per year"],
    ["merge_sort_time_at_1bn_per_second", mergeSecsFast.toFixed(0), "seconds", "comparisons / 1e9"],
    ["bubble_sort_time_by_hand_1_per_second", (bubbleYearsHand / 1e9).toFixed(1), "billion years", "comparisons / seconds per year"],
    ["merge_sort_time_by_hand_1_per_second", mergeYearsHand.toFixed(0), "years", "comparisons / seconds per year"],
    ["bubble_rate_needed_1_to_24_december", neededRate.toExponential(3), "comparisons per second", "comparisons / (24 days in seconds)"],
    ...santaDemo.flatMap((d) => [
      [`measured_bubble_comparisons_n${d.size}`, d.bubble, "comparisons", `SortingAlgo engine, random list, seed ${SEED36}`],
      [`measured_merge_comparisons_n${d.size}`, d.merge, "comparisons", `SortingAlgo engine, random list, seed ${SEED36}`],
    ]),
  ])
);
write(
  "santas-list/index.html",
  page({
    path: "santas-list",
    title: "How long would it take to sort Santa's list? Bubble sort: 92 years. Merge sort: 75 seconds",
    description: `There are about 2.4 billion children in the world. Putting their names in order with bubble sort would take a fast computer about ${Math.round(bubbleYearsFast)} years. Merge sort does it in about ${Math.round(mergeSecsFast)} seconds.`,
    kicker: "Data · Christmas",
    h1: "How long would it take to sort Santa's list?",
    dek: `There are about 2.4 billion children in the world. Before Santa can check his list twice, he has to put it in order. Which sorting algorithm he picks decides whether that takes a minute or a lifetime.`,
    body: `
<aside class="key">
<p class="key-number">${Math.round(bubbleYearsFast)} years</p>
<p>A computer doing a billion comparisons a second would need about <strong>${Math.round(bubbleYearsFast)} years</strong> to sort 2.4 billion names with <strong>bubble sort</strong>. With <strong>merge sort</strong>, the same computer is done in about <strong>${Math.round(mergeSecsFast)} seconds</strong>.</p>
<p class="key-links"><a class="button" href="${raceUrl(["bubble", "merge"], "random", N)}">Race bubble sort against merge sort</a><a class="button ghost" href="/data/santas-list/santas-list.csv" download>Download the numbers (CSV)</a></p>
</aside>

<section>
<h2>The list</h2>
<p>The United Nations estimates there were <strong>${(CHILDREN / 1e9).toFixed(2)} billion</strong> children under 18 in the world in 2025. That's the length of the list: one name per child.</p>
</section>

<section>
<h2>The two ways to sort it</h2>
<p><strong>Bubble sort</strong> walks down the list comparing neighbours and swapping any that are the wrong way round, over and over, until a whole pass makes no swaps. On a jumbled list it ends up comparing almost every pair of names: about n × (n − 1) ÷ 2 comparisons for a list of n names. For Santa's list that is <strong>${(bubbleCmp / 1e18).toFixed(1)} quintillion</strong> comparisons (a 29 followed by 17 zeros).</p>
<p><strong>Merge sort</strong> splits the list in half, sorts each half, then merges the two sorted halves, which only takes one pass. Repeat the halving and it needs at most about n × log₂ n comparisons. For Santa's list that is about <strong>${(mergeCmp / 1e9).toFixed(0)} billion</strong>: some 39 million times fewer.</p>
${bars(
  "Time to sort 2.4 billion names",
  [
    { label: "Bubble sort, computer", value: bubbleYearsFast * YEAR_S, note: `${Math.round(bubbleYearsFast)} years`, hi: true },
    { label: "Merge sort, computer", value: mergeSecsFast, note: `${Math.round(mergeSecsFast)} seconds` },
  ],
  "Computer: one billion comparisons per second. The merge sort bar is there; it is just 39 million times shorter."
)}
</section>

<section>
<h2>What if the elves sort it by hand?</h2>
<p>At one comparison per second, without a break, merge sort would take the elves about <strong>${fmt(mergeYearsHand)} years</strong>. Bubble sort would take about <strong>${Math.round(bubbleYearsHand / 1e9)} billion years</strong>.</p>
<p>And to finish a bubble sort between 1 and 24 December, Santa would need to make <strong>${(neededRate / 1e12).toFixed(1)} trillion comparisons every second</strong>.</p>
</section>

<section>
<h2>We checked the maths on real runs</h2>
<p>The formulas above are the textbook counts. We ran both algorithms on the same random lists in the SortingAlgo engine to check the gap really grows the way they say:</p>
<div class="table-wrap"><table>
<thead><tr><th scope="col">Names</th><th scope="col">Bubble sort comparisons</th><th scope="col">Merge sort comparisons</th><th scope="col">Bubble ÷ merge</th></tr></thead>
<tbody>
${santaDemo.map((d) => `<tr><th scope="row">${d.size <= N ? `<a href="${raceUrl(["bubble", "merge"], "random", d.size)}">${d.size}</a>` : d.size}</th><td>${fmt(d.bubble)}</td><td>${fmt(d.merge)}</td><td>${(d.bubble / d.merge).toFixed(1)}×</td></tr>`).join("\n")}
</tbody>
</table></div>
<p>At 10 names bubble sort makes about ${(santaDemo[0].bubble / santaDemo[0].merge).toFixed(0)} times as many comparisons as merge sort. At 400 it makes ${(santaDemo.at(-1)!.bubble / santaDemo.at(-1)!.merge).toFixed(0)} times as many, and the gap keeps widening as the list grows. Tap a size to watch that race (up to 200, the most a phone shows).</p>
</section>

<section class="method">
<h2>How we worked it out</h2>
<ul>
<li>List length: ${fmt(CHILDREN)} children under 18 in 2025, from the <a href="https://population.un.org/wpp/">UN World Population Prospects 2024</a> (medium variant).</li>
<li>Bubble sort: n(n − 1)/2 comparisons, which is what it makes on a reversed list and very nearly what it makes on a shuffled one (our ${N}-name run: ${fmt(g("bubble", "random").comparisons)} of a possible ${fmt((N * (N - 1)) / 2)}).</li>
<li>Merge sort: n × log₂ n, an upper bound. Real runs use a little less (our ${N}-name run: ${fmt(g("merge", "random").comparisons)}, against ${fmt(N * Math.log2(N))} from the formula), so 75 seconds is generous.</li>
<li>Speed: one billion comparisons per second is a round figure for one modern processor core, chosen to keep the arithmetic easy. A faster machine shortens both times by the same factor; the 39-million-fold gap stays.</li>
<li>A year is 365.25 days. Comparisons only: we ignore the time to move names, which would add to both.</li>
</ul>
</section>`,
  })
);

// ---------- 3. GCSE and A-level sorting algorithms ----------
type Spec = { level: string; name: string; code: string; algos: Algorithm[]; source: string; sourceLabel: string; quote: string };
const SPECS: Spec[] = [
  { level: "GCSE", name: "AQA", code: "8525", algos: ["bubble", "merge"], source: "https://www.aqa.org.uk/subjects/computer-science/gcse/computer-science-8525/specification/subject-content/fundamentals-of-algorithms", sourceLabel: "AQA 8525, 3.1.4", quote: "Understand and explain how the merge sort algorithm works … how the bubble sort algorithm works" },
  { level: "GCSE", name: "OCR", code: "J277", algos: ["bubble", "merge", "insertion"], source: "https://www.ocr.org.uk/Images/558027-specification-gcse-computer-science-j277.pdf", sourceLabel: "OCR J277, 2.1.3 (v3.1)", quote: "Standard sorting algorithms: Bubble sort, Merge sort, Insertion sort" },
  { level: "GCSE", name: "Pearson Edexcel", code: "1CP2", algos: ["bubble", "merge"], source: "https://qualifications.pearson.com/content/dam/pdf/GCSE/Computer%20Science/2020/specification-and-sample-assessments/GCSE_L1_L2_Computer_Science_2020_Specification.pdf", sourceLabel: "Pearson Edexcel 1CP2, 1.2.6", quote: "understand how standard algorithms (bubble sort, merge sort, linear search, binary search) work" },
  { level: "GCSE", name: "WJEC Eduqas", code: "C500", algos: ["bubble", "merge"], source: "https://www.eduqas.co.uk/media/j4gl0u3j/eduqas-gcse-computer-science-spec-from-2016-e-04-05-2020.pdf", sourceLabel: "Eduqas GCSE, Component 2", quote: "Describe the characteristics of merge sort and bubble sort algorithms" },
  { level: "A level", name: "AQA", code: "7517", algos: ["bubble", "merge"], source: "https://www.aqa.org.uk/subjects/computer-science/a-level/computer-science-7517/specification/subject-content/fundamentals-of-algorithms", sourceLabel: "AQA 7517, 4.3.5", quote: "trace and analyse the time complexity of the bubble sort … merge sort algorithm" },
  { level: "A level", name: "OCR", code: "H446", algos: ["bubble", "insertion", "merge", "quick"], source: "https://www.ocr.org.uk/Images/170844-specification-accredited-a-level-gce-computer-science-h446.pdf", sourceLabel: "OCR H446, 2.3.1", quote: "Standard algorithms (bubble sort, insertion sort, merge sort, quick sort …)" },
  { level: "A level", name: "WJEC Eduqas", code: "A500", algos: ["bubble", "insertion", "quick"], source: "https://www.eduqas.co.uk/media/zhpapwjj/eduqas-a-level-computer-science-spec-from-2015-e-24-01-2020.pdf", sourceLabel: "Eduqas A level, Component 1", quote: "Describe the characteristics of sorting algorithms: bubble sort, insertion sort, quicksort" },
];
const COLS: Algorithm[] = ["bubble", "merge", "insertion", "quick"];
const gcse = SPECS.filter((s) => s.level === "GCSE");
const gcseCount = (a: Algorithm) => gcse.filter((s) => s.algos.includes(a)).length;
const allLevelsCount = (a: Algorithm) => SPECS.filter((s) => s.algos.includes(a)).length;
write(
  "gcse-sorting-algorithms/gcse-sorting-algorithms.csv",
  csv([
    ["level", "exam_board", "specification", ...COLS.map((a) => `${a}_sort`), "source_section", "source_url", "wording"],
    ...SPECS.map((s) => [s.level, s.name, s.code, ...COLS.map((a) => (s.algos.includes(a) ? "yes" : "no")), s.sourceLabel, s.source, s.quote]),
  ])
);
const tick = (on: boolean) => (on ? `<span class="tick" aria-label="named">✓</span>` : `<span class="dash" aria-label="not named">–</span>`);
write(
  "gcse-sorting-algorithms/index.html",
  page({
    path: "gcse-sorting-algorithms",
    title: "Which sorting algorithms do GCSE and A-level students have to learn?",
    description: `All ${gcse.length} GCSE Computer Science specifications in England name bubble sort and merge sort. Only OCR adds insertion sort. Quick sort first appears at A level. A board-by-board guide, with sources.`,
    kicker: "Data · Curriculum",
    h1: "Which sorting algorithms do GCSE and A-level students have to learn?",
    dek: `England's computing curriculum is being rewritten, and GCSE Computer Science is due to be replaced by a broader Computing GCSE. Before the draft is published, here is exactly which sorting algorithms today's specifications require, board by board.`,
    body: `
<aside class="key">
<p class="key-number">${gcseCount("bubble")} of ${gcse.length}</p>
<p><strong>All ${gcse.length} GCSE Computer Science specifications</strong> taught in England name <strong>bubble sort</strong> and <strong>merge sort</strong>. Only <strong>OCR</strong> adds insertion sort. Quick sort doesn't appear until A level.</p>
<p class="key-links"><a class="button" href="${raceUrl(["bubble", "merge", "insertion"], "random", 20)}">See the three GCSE sorts race</a><a class="button ghost" href="/data/gcse-sorting-algorithms/gcse-sorting-algorithms.csv" download>Download the table (CSV)</a></p>
</aside>

<section>
<h2>Board by board</h2>
<div class="table-wrap"><table class="grid">
<thead><tr><th scope="col">Specification</th>${COLS.map((a) => `<th scope="col"><a href="/${algo(a).slug}">${algo(a).name.replace(" sort", "")}</a></th>`).join("")}</tr></thead>
<tbody>
${SPECS.map((s) => `<tr><th scope="row"><span class="level">${s.level}</span> ${s.name} <span class="code">${s.code}</span></th>${COLS.map((a) => `<td>${tick(s.algos.includes(a))}</td>`).join("")}</tr>`).join("\n")}
</tbody>
</table></div>
<p>Across all ${SPECS.length} specifications, bubble sort is named in ${allLevelsCount("bubble")}, merge sort in ${allLevelsCount("merge")}, insertion sort in ${allLevelsCount("insertion")} and quick sort in ${allLevelsCount("quick")}. Each name in the header opens that algorithm in the visualizer.</p>
</section>

<section>
<h2>What the rules say</h2>
<p>The Department for Education's subject content, which every GCSE Computer Science specification must follow, names only two algorithms: it requires “standard algorithms, including binary search and merge sort” (<a href="https://www.gov.uk/government/publications/gcse-computer-science/gcse-subject-content-for-computer-science">GCSE subject content for computer science</a>, updated 31 March 2025). Bubble sort is in every GCSE specification even though the national rules don't require it.</p>
<p>What students are asked to do is narrow and practical: show the list after each pass of a bubble sort, draw how merge sort splits a list and merges it back, and compare the two. AQA's specification, for example, asks students to know “the mechanics of the algorithm” and “the advantages and disadvantages of both”.</p>
</section>

<section>
<h2>What could change</h2>
<p>The government has said it will replace GCSE Computer Science with a broader GCSE in Computing, following the independent Curriculum and Assessment Review (<a href="https://www.bcs.org/about-us/press-office/press-releases/new-computing-curriculum-will-teach-ai-awareness-and-digital-literacy/">BCS</a>). BCS, The Chartered Institute for IT, is drafting the new content. The government's response says programming and algorithms will still be part of the new GCSE (<a href="https://www.bcs.org/media/doffpesu/car-response-bcs-schools-and-colleges-committee.pdf">BCS Schools and Colleges Committee</a>).</p>
<p>The draft programmes of study and GCSE subject content were due for public consultation in September 2026 and have been delayed until later this year (<a href="https://www.tes.com/magazine/news/general/national-curriculum-consultation-delayed-until-later-year">Tes</a>). We'll update this page with what the draft keeps, adds and drops when it is published.</p>
</section>

<section>
<h2>Sources</h2>
<ul class="sources">
${SPECS.map((s) => `<li><strong>${s.level} ${s.name} ${s.code}</strong>: “${esc(s.quote)}” (<a href="${s.source}">${s.sourceLabel}</a>)</li>`).join("\n")}
</ul>
</section>

<section class="method">
<h2>How we built this</h2>
<ul>
<li>We read the current subject content of every GCSE Computer Science specification offered in England (AQA, OCR, Pearson Edexcel, WJEC Eduqas) and three A-level specifications, and recorded each sorting algorithm the specification names. The wording we relied on is quoted above with a link to the source.</li>
<li>“Named” means the specification lists the algorithm by name. Teachers often cover more; this is what students can be examined on.</li>
<li>Checked on ${PUBLISHED}. Specifications change: AQA, for example, removed some content for exams from 2027.</li>
</ul>
</section>`,
  })
);

// ---------- 4. The sorting field guide ----------
const FG_PUBLISHED: [string, string] = ["24 November 2026", "2026-11-24"];
/** Which sort to reach for, in one line each. Every claim here restates the algorithm's own description in src/modules/sorting/algorithms.ts. */
const USE_WHEN: Record<Algorithm, string> = {
  selection: "Moving a value costs far more than looking at it: never more than n − 1 swaps.",
  insertion: "The list is small or already nearly in order.",
  bubble: "Teaching what “one pass” means. Rarely the right choice in real code.",
  cocktail: "Showing how a two-way pass fixes bubble sort's slow small values.",
  shell: "You want something faster than insertion sort with no extra memory and short code.",
  quick: "Shuffled data and speed on average. Real libraries pick a random or median pivot.",
  merge: "You need the same O(n log n) on every input, and a stable result. Costs n extra slots.",
  heap: "You need O(n log n) on every input and no extra memory, and stability doesn't matter.",
  radix: "The keys are integers or fixed-length strings that split into digits.",
};
/** A caveat a card's figures need, from the textbooks (Sedgewick & Wayne's algs4 summary). */
const CARD_NOTE: Partial<Record<Algorithm, string>> = {
  shell: "No one has proved an average-case formula for any practical gap sequence.",
  heap: "The best case assumes the values are all different; with many equal values it can finish in about n steps.",
};
const fgOrders: InputOrder[] = ["random", "sorted", "reversed"];
const swing = (a: Algorithm) => {
  const t = ORDERS.map((o) => total(g(a, o.id)));
  return Math.max(...t) / Math.min(...t);
};
const namedIn = (a: Algorithm) => {
  const levels = ["GCSE", "A level"].map((lv) => {
    const boards = SPECS.filter((s) => s.level === lv && s.algos.includes(a)).map((s) => s.name);
    return boards.length ? `${lv}: ${boards.join(", ")}` : "";
  });
  const parts = levels.filter(Boolean);
  return parts.length ? parts.join(" · ") : "Not named in the GCSE or A-level specifications we checked";
};
const yesNo = (b: boolean) => (b ? "Yes" : "No");
const fgCsv = csv([
  ["algorithm", "best", "average", "worst", "extra_memory", "stable", ...ORDERS.map((o) => `ops_${N}_${o.id}`), "work_swing_max_over_min", "named_in_specs", "page_url"],
  ...ALGORITHMS.map((a) => {
    const d = sortingAlgorithms[a.id];
    return [
      a.name, d.timeComplexity.best, d.timeComplexity.average, d.timeComplexity.worst, d.space, d.stable ? "yes" : "no",
      ...ORDERS.map((o) => total(g(a.id, o.id))), swing(a.id).toFixed(2), namedIn(a.id), `${SITE}/${a.slug}`,
    ];
  }),
]);
write("sorting-field-guide/sorting-field-guide.csv", fgCsv);

const card = (a: (typeof ALGORITHMS)[number]) => {
  const d = sortingAlgorithms[a.id];
  return `<article class="fg-card" id="${a.slug}">
<h3><a href="/${a.slug}">${a.name}</a></h3>
<p class="fg-what">${esc(d.shortDescription)}</p>
<dl class="fg-facts">
<div><dt>Best</dt><dd>${d.timeComplexity.best}</dd></div>
<div><dt>Average</dt><dd>${d.timeComplexity.average}</dd></div>
<div><dt>Worst</dt><dd>${d.timeComplexity.worst}</dd></div>
<div><dt>Extra memory</dt><dd>${d.space}</dd></div>
<div><dt>Stable</dt><dd>${yesNo(d.stable)}</dd></div>
</dl>${CARD_NOTE[a.id] ? `\n<p class="fg-note">${esc(CARD_NOTE[a.id]!)}</p>` : ""}
<p class="fg-ops-title">Operations on ${N} numbers</p>
<dl class="fg-ops">
${fgOrders.map((o) => `<div><dt>${ORDERS.find((x) => x.id === o)!.name}</dt><dd><a href="${runUrl(a.id, o, N)}">${fmt(total(g(a.id, o)))}</a></dd></div>`).join("\n")}
</dl>
<p class="fg-use"><strong>Use it when:</strong> ${esc(USE_WHEN[a.id])}</p>
<p class="fg-exam">${esc(namedIn(a.id))}</p>
</article>`;
};

/** Dot plot: one row per sort, total operations per input order on a log scale. Static SVG, no script. */
const dotPlot = () => {
  const W = 720, rowH = 34, top = 44, left = 168, right = 24;
  const H = top + rowH * ALGORITHMS.length + 36;
  const all = ALGORITHMS.flatMap((a) => ORDERS.map((o) => total(g(a.id, o.id))));
  const lo = 100, hi = 10 ** Math.ceil(Math.log10(Math.max(...all)));
  const x = (v: number) => left + ((Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (W - left - right);
  const shapes: Record<InputOrder, (cx: number, cy: number) => string> = {
    random: (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="6" class="d-random"/>`,
    nearlySorted: (cx, cy) => `<rect x="${cx - 5}" y="${cy - 5}" width="10" height="10" class="d-near"/>`,
    reversed: (cx, cy) => `<path d="M${cx} ${cy + 7} L${cx - 7} ${cy - 5} L${cx + 7} ${cy - 5} Z" class="d-rev"/>`,
    sorted: (cx, cy) => `<path d="M${cx} ${cy - 7} L${cx - 7} ${cy + 5} L${cx + 7} ${cy + 5} Z" class="d-sorted"/>`,
    fewUnique: (cx, cy) => `<path d="M${cx} ${cy - 7} L${cx + 7} ${cy} L${cx} ${cy + 7} L${cx - 7} ${cy} Z" class="d-few"/>`,
  };
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v *= 10) ticks.push(v);
  const rows = ALGORITHMS.map((a, i) => {
    const cy = top + rowH * i + rowH / 2;
    const vals = ORDERS.map((o) => total(g(a.id, o.id)));
    return `<g><text x="${left - 12}" y="${cy + 5}" text-anchor="end" class="d-label">${a.name}</text>
<line x1="${x(Math.min(...vals)).toFixed(1)}" x2="${x(Math.max(...vals)).toFixed(1)}" y1="${cy}" y2="${cy}" class="d-range"/>
${ORDERS.map((o) => `${shapes[o.id](+x(total(g(a.id, o.id))).toFixed(1), cy)}`).join("")}</g>`;
  }).join("\n");
  const legend = ORDERS.map((o, i) => `<g transform="translate(${8 + i * 142},14)">${shapes[o.id](6, 6)}<text x="18" y="11" class="d-tick">${o.name}</text></g>`).join("");
  return `<figure class="chart fg-dots">
  <figcaption>Total operations to sort ${N} numbers, by starting order (log scale)</figcaption>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dot plot of total operations per sorting algorithm for five starting orders. The full numbers are in the table on the How much work page and in the CSV.">
${legend}
${ticks.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="${top - 6}" y2="${H - 30}" class="d-grid"/><text x="${x(t)}" y="${H - 12}" text-anchor="middle" class="d-tick">${fmt(t)}</text>`).join("\n")}
${rows}
  </svg>
  <p class="chart-unit">Operations = comparisons + swaps + writes. The grey line spans each sort's best and worst starting order: a long line means the input matters a lot.</p>
</figure>`;
};

const fgHead = `
<style>
.fg-poster-wrap .fg-poster { width: min(1120px, calc(100vw - 48px)); position: relative; left: 50%; transform: translateX(-50%); }
.fg-poster { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; margin: 20px 0; }
.fg-card { background: var(--surface); border: 1px solid var(--edge); border-radius: 16px; padding: 14px 16px; font-size: 0.8125rem; line-height: 1.45; }
.fg-card h3 { font-size: 1rem; margin: 0 0 6px; }
.fg-card h3 a { color: var(--foreground); }
.fg-card p { margin: 0 0 8px; }
.fg-what { color: var(--muted); }
.fg-note { font-size: 0.75rem; color: var(--muted); font-style: italic; }
.fg-facts, .fg-ops { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px 8px; margin: 0 0 8px; }
.fg-facts div, .fg-ops div { min-width: 0; }
.fg-facts dt, .fg-ops dt { font-size: 0.6875rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
.fg-facts dd, .fg-ops dd { margin: 0; font-family: var(--mono); font-size: 0.75rem; overflow-wrap: anywhere; }
.fg-ops dd a { color: var(--foreground); }
.fg-ops-title { font-weight: 600; margin-bottom: 2px !important; }
.fg-exam { font-size: 0.75rem; color: var(--muted); border-top: 1px solid var(--edge); padding-top: 6px; }
.fg-dots svg { width: 100%; height: auto; }
.d-label { fill: var(--foreground); font: 600 13px var(--sans); }
.d-tick { fill: var(--muted); font: 12px var(--mono); }
.d-grid { stroke: var(--edge); }
.d-range { stroke: var(--line); stroke-width: 3; stroke-linecap: round; }
.d-random { fill: var(--primary); }
.d-near { fill: var(--secondary); }
.d-rev { fill: var(--foreground); }
.d-sorted { fill: none; stroke: var(--primary); stroke-width: 2; }
.d-few { fill: none; stroke: var(--secondary); stroke-width: 2; }
.fg-print-foot { display: none; }
.fg-print { display: inline-flex; cursor: pointer; font: inherit; font-weight: 600; font-size: 0.9375rem; border: 0; }
@media (max-width: 480px) { .fg-poster-wrap .fg-poster { width: calc(100vw - 32px); } }
@media print {
  @page { size: A3 landscape; margin: 10mm; }
  :root, :root[data-theme="light"] { --background: #fff; --foreground: #0a1830; --surface: #fff; --edge: #b9c4d4; --accent: #e4eaf3; --primary: #0f7a6a; --secondary: #c2410c; --line: #8494ad; --dim: #b9c4d4; --muted: #3e5272; }
  :root { color-scheme: light !important; }
  html, body { background: #fff !important; width: auto !important; }
  .fg-poster-wrap { overflow: visible; }
  .fg-card { padding: 2.5mm 4mm; font-size: 8pt; line-height: 1.3; }
  .fg-card h3 { margin-bottom: 1mm; }
  .fg-card p { margin-bottom: 1.5mm; }
  .fg-print-foot { display: block !important; margin-top: 4mm; font-size: 9pt; color: #3e5272; }
  .top, .foot, .key, .cite, article > section:not(.fg-poster-wrap), .dek, .kicker { display: none !important; }
  main { max-width: none; padding: 0; }
  h1 { font-size: 17pt; margin: 0 0 2mm; }
  .meta { margin: 0 0 4mm; }
  .fg-poster-wrap .fg-poster { width: auto; left: 0; transform: none; }
  .fg-poster { grid-template-columns: repeat(3, 1fr); gap: 3mm; margin: 2mm 0; }
  .fg-card { break-inside: avoid; }
  .fg-poster-wrap h2, .fg-poster-wrap > p { display: none; }
}
</style>`;

const insSwing = swing("insertion"), mergeSwing = swing("merge");
const bySwing = [...ALGORITHMS].sort((p, q) => swing(p.id) - swing(q.id));
write(
  "sorting-field-guide/index.html",
  page({
    path: "sorting-field-guide",
    title: "The sorting algorithm field guide: nine sorts on one page",
    description: `Every sorting algorithm on SortingAlgo on one printable page: best, average and worst case, memory, stability, measured operation counts and which exam boards name it. Insertion sort's work swings ${fmt(insSwing)}× with the starting order; merge sort's only ${mergeSwing.toFixed(1)}×.`,
    kicker: "Data · Field guide",
    h1: "The sorting algorithm field guide: nine sorts on one page",
    dek: "One card per algorithm: how it works in a sentence, its complexity, its memory, whether it is stable, how much work it actually did on the same 200 numbers, and which GCSE and A-level specifications name it.",
    published: FG_PUBLISHED,
    head: fgHead,
    body: `
<aside class="key">
<p class="key-number">${fmt(insSwing)}×</p>
<p>On the same ${N} numbers, <strong>insertion sort</strong> did ${fmt(Math.max(...ORDERS.map((o) => total(g("insertion", o.id)))))} operations when they started reversed and ${fmt(Math.min(...ORDERS.map((o) => total(g("insertion", o.id)))))} when they were already in order: a ${fmt(insSwing)}-fold swing. <strong>Merge sort</strong>'s work moved by only ${mergeSwing.toFixed(1)}× across the same five starting orders.</p>
<p class="key-links"><button class="button fg-print" type="button" onclick="print()">Print the poster (A3)</button><a class="button ghost" href="/data/sorting-field-guide/sorting-field-guide.csv" download>Download the data (CSV)</a></p>
</aside>

<section class="fg-poster-wrap">
<h2>The guide</h2>
<p>Tap a name to watch it run, or a number to replay that exact run in the visualizer.</p>
<div class="fg-poster">
${ALGORITHMS.map(card).join("\n")}
</div>
<p class="fg-print-foot">Free and interactive at sortingalgo.com/data/sorting-field-guide · Operations counted on ${N} numbers, seed ${SEED36} · Published ${FG_PUBLISHED[0]}</p>
</section>

<section>
<h2>How to read a card</h2>
<ul>
<li><strong>Best, average, worst</strong>: how the work grows with the number of items, n, in Big-O notation. O(n²) means doubling the list roughly quadruples the work; O(n log n) means doubling it slightly more than doubles the work.</li>
<li><strong>Extra memory</strong>: space the sort needs beyond the list itself. O(1) means a fixed handful of variables, however long the list.</li>
<li><strong>Stable</strong>: equal values stay in the order they started in. It matters when you sort by one thing after another, such as by surname and then by class.</li>
<li><strong>Operations</strong>: comparisons + swaps + writes, counted by the same code that animates the sort, on ${N} numbers made from one fixed seed. Not timings.</li>
</ul>
</section>

<section>
<h2>Same numbers, very different work</h2>
<p>The starting order changes some sorts enormously and others hardly at all. From steadiest to most sensitive: ${bySwing.map((a) => `${a.name.toLowerCase()} (${swing(a.id) < 10 ? swing(a.id).toFixed(1) : fmt(swing(a.id))}×)`).join(", ")}.</p>
${dotPlot()}
</section>

<section>
<h2>Which sort for which job</h2>
<div class="table-wrap"><table class="fg-jobs">
<thead><tr><th scope="col">If…</th><th scope="col">Reach for</th></tr></thead>
<tbody>
${ALGORITHMS.map((a) => `<tr><td style="text-align:left;white-space:normal;font-family:var(--sans)">${esc(USE_WHEN[a.id])}</td><th scope="row" style="text-align:left"><a href="/${a.slug}">${a.name}</a></th></tr>`).join("\n")}
</tbody>
</table></div>
<p>Most real programs don't pick one: Timsort, the sort behind Python's sorted() and Java's sort for objects, combines merge sort with insertion sort for short runs. Use your language's own sort unless you have a reason not to.</p>
</section>

<section>
<h2>Which sorts your exam needs</h2>
<p>Every GCSE Computer Science specification in England names bubble sort and merge sort; OCR adds insertion sort, and quick sort first appears at A level. The board-by-board table, with the wording from each specification, is on <a href="/data/gcse-sorting-algorithms/">Which sorting algorithms do GCSE and A-level students have to learn?</a></p>
</section>

<section>
<h2>Print it, share it, embed it</h2>
<ul>
<li><strong>Print</strong>: download the <a href="/data/sorting-field-guide/sorting-field-guide-poster.pdf" download>poster PDF</a> (A3 landscape, scales to A4), or use the button at the top to print just the nine cards from your browser.</li>
<li><strong>Data</strong>: the <a href="/data/sorting-field-guide/sorting-field-guide.csv" download>CSV</a> has every property and operation count on the cards, plus all five starting orders.</li>
<li><strong>Link</strong>: each card has its own anchor, for example <a href="#merge-sort">sortingalgo.com/data/sorting-field-guide/#merge-sort</a>.</li>
</ul>
</section>

<section class="method">
<h2>Where the numbers come from</h2>
<ul>
<li>The complexity, memory and stability on each card come from the same data the visualizer shows for that algorithm, so the guide and the visualizer never disagree.</li>
<li>Quick sort here uses the last item as its pivot (Lomuto partition), which is what makes it slow on lists that are already sorted or reversed. Bubble sort and cocktail shaker sort stop after a pass with no swaps. Shell sort uses gaps n/2, n/4 … 1: its best case is O(n log n) and its worst case O(n²) for these gaps, and no proven result gives its average case, so the card says “unknown”.</li>
<li>Operation counts: ${N} numbers from seed ${SEED36}, the same lists as <a href="/data/how-much-work/">How much work does each sorting algorithm do?</a>, where the method is described in full.</li>
<li>Exam boards: from the specifications listed on <a href="/data/gcse-sorting-algorithms/">our GCSE and A-level page</a>, checked ${PUBLISHED}.</li>
<li>Checked on 24 November 2026 against Sedgewick and Wayne's summary of sorting performance (<a href="https://algs4.cs.princeton.edu/cheatsheet/">algs4.cs.princeton.edu/cheatsheet</a>) for selection, insertion, bubble, shell, merge, quick and heap sort, and against <a href="https://en.wikipedia.org/wiki/Shellsort">Wikipedia's Shellsort article</a> for the halving gaps. Cocktail shaker sort makes the same swaps as bubble sort and shares its bounds. Radix sort isn't in that summary; its O(d·(n + b)) is the usual bound for least-significant-digit radix sort.</li>
<li>Further reading: Cormen, Leiserson, Rivest and Stein, <em>Introduction to Algorithms</em>; Sedgewick and Wayne, <em>Algorithms</em>, 4th edition (<a href="https://algs4.cs.princeton.edu/20sorting/">algs4.cs.princeton.edu</a>).</li>
</ul>
</section>`,
  })
);

// ---------- 5. Working out big-O by counting ----------
// Learners keep asking how to get from code to a big-O, what O(1) means when the input has a limit, and why a
// hash lookup is "O(1)". This page answers with the site's own counts.
const BIG_O: { id: Algorithm; claim: string }[] = [
  { id: "selection", claim: "n²" },
  { id: "bubble", claim: "n²" },
  { id: "cocktail", claim: "n²" },
  { id: "insertion", claim: "n² (n when sorted)" },
  { id: "shell", claim: "unknown (n² worst)" },
  { id: "quick", claim: "n log n (n² when sorted)" },
  { id: "merge", claim: "n log n" },
  { id: "heap", claim: "n log n" },
  { id: "radix", claim: "d·n (d = digits)" },
];
const dbl = (a: Algorithm, o: InputOrder) => total(g(a, o, 400)) / total(g(a, o, 200));
const selCmp200 = g("selection", "random", 200).comparisons;
const mergeCmp200 = g("merge", "random", 200).comparisons;
const nlog200 = Math.round(200 * Math.log2(200));
const quickRnd200 = total(g("quick", "random", 200));
const quickSorted200 = total(g("quick", "sorted", 200));
const insSorted200 = total(g("insertion", "sorted", 200));
const bigORows = BIG_O.map(({ id, claim }) => {
  // only the 200-item run is linked: phones show at most 200 bars (see N), so that replay is the same everywhere
  const cells = ([100, 200, 400] as const).map((s) =>
    s === N ? `<td><a href="${runUrl(id, "random", s)}">${fmt(total(g(id, "random", s)))}</a></td>` : `<td>${fmt(total(g(id, "random", s)))}</td>`
  );
  return `<tr><th scope="row"><a href="/${algo(id).slug}">${algo(id).name}</a></th><td style="text-align:left">${claim}</td>${cells.join("")}<td>×${dbl(id, "random").toFixed(2)}</td></tr>`;
}).join("\n");
const bigOCsv: (string | number)[][] = [["algorithm", "input_order", "big_o_average", "ops_100", "ops_200", "ops_400", "ratio_200_to_400", "replay_url_200"]];
for (const o of ["random", "sorted", "reversed"] as InputOrder[])
  for (const { id, claim } of BIG_O)
    bigOCsv.push([id, o, claim, total(g(id, o, 100)), total(g(id, o, 200)), total(g(id, o, 400)), dbl(id, o).toFixed(3), SITE + runUrl(id, o, N)]);

// Graphs (issue #71): the site's own topological sort (Kahn) on directed graphs with
// the same nodes and more and more edges, counting what it does. Each node comes off the ready list once and each
// edge is looked at once, so the steps are exactly V + E, and E is what moves.
const dagWith = (v: number, edges: [number, number][]): Graph => ({
  nodes: Array.from({ length: v }, (_, i) => ({ x: i / Math.max(1, v - 1), y: 0.5 })),
  edges: edges.map(([a, b]) => ({ a, b, w: 1 })),
  aspect: 1,
  start: 0,
  directed: true,
});
const GRAPH_SHAPES = [
  { id: "chain", label: "A chain: each node points to the next", edges: (v: number) => Array.from({ length: v - 1 }, (_, i): [number, number] => [i, i + 1]) },
  {
    id: "three",
    label: "Up to three arrows out of each node",
    edges: (v: number) => Array.from({ length: v }, (_, i) => [1, 2, 3].filter((d) => i + d < v).map((d): [number, number] => [i, i + d])).flat(),
  },
  {
    id: "all",
    label: "Every arrow: each node to every later one",
    edges: (v: number) => Array.from({ length: v }, (_, i) => Array.from({ length: v - i - 1 }, (_, k): [number, number] => [i, i + k + 1])).flat(),
  },
];
const GRAPH_VS = [10, 20, 40, 80];
const kahnCount = (graph: Graph) => {
  let pops = 0;
  let looks = 0;
  for (const step of graphSearches.topo(graph)) {
    if (step.type === "pop") pops++;
    else if (step.type === "edge") looks++;
  }
  return { pops, looks };
};
const graphCounts = GRAPH_SHAPES.map((shape) => ({
  ...shape,
  rows: GRAPH_VS.map((v) => {
    const graph = dagWith(v, shape.edges(v));
    const { pops, looks } = kahnCount(graph);
    if (pops !== v || looks !== graph.edges.length) throw new Error(`topological sort on ${shape.id}/${v}: ${pops} nodes taken, ${looks} edges looked at`);
    return { v, e: graph.edges.length, steps: pops + looks };
  }),
}));
const gAt = (id: string, v: number) => graphCounts.find((g) => g.id === id)!.rows.find((r) => r.v === v)!;
write(
  "big-o-by-counting/graph-steps.csv",
  csv([
    ["graph", "nodes_v", "edges_e", "nodes_taken", "edges_looked_at", "total_steps"],
    ...graphCounts.flatMap((g) => g.rows.map((r) => [g.id, r.v, r.e, r.v, r.e, r.steps])),
  ])
);
const graphRows = graphCounts
  .map((g) => `<tr><th scope="row">${g.label}</th>${g.rows.map((r) => `<td>${fmt(r.e)} edges<br><strong>${fmt(r.steps)}</strong> steps</td>`).join("")}</tr>`)
  .join("\n");
write("big-o-by-counting/big-o-doubling.csv", csv(bigOCsv));

write(
  "big-o-by-counting/index.html",
  page({
    path: "big-o-by-counting",
    title: "How to work out an algorithm's big-O: count the steps, then double the list",
    description: `Count the loops, write the recurrence, then check it: double the list and the work goes up ×4 for n², ×2 for n and a little over ×2 for n log n. Measured on nine sorting algorithms.`,
    kicker: "Explainer · Big-O",
    h1: "How to work out an algorithm's big-O: count the steps, then double the list",
    dek: "Big-O stops being a label to memorise once you count the steps yourself. Here is the method, the mix-ups behind most arguments about it, and a test you can run on any algorithm: double the input and see what happens to the work.",
    published: ["6 December 2026", "2026-12-06"],
    body: `
<aside class="key">
<p class="key-number">×${dbl("bubble", "random").toFixed(1)}</p>
<p>Double a random list from 200 to 400 numbers and <strong>bubble sort</strong> does ${dbl("bubble", "random").toFixed(1)} times the work: the signature of n². <strong>Merge sort</strong> does ${dbl("merge", "random").toFixed(2)} times the work, a little over double: the signature of n log n.</p>
<p class="key-links"><a class="button" href="${raceUrl(["bubble", "merge"], "random", 200)}">Race them on 200 numbers</a><a class="button ghost" href="/data/big-o-by-counting/big-o-doubling.csv" download>Download the doubling data (CSV)</a></p>
</aside>

<section>
<h2>1. What big-O measures, and what it doesn't</h2>
<p>Big-O describes how the work grows <strong>as the input grows without limit</strong>. It is not a stopwatch time, and it is not the work for one particular size. That second point settles a common argument: if a problem caps the input (say, numbers below a billion), then any correct program finishes within some fixed number of steps for every allowed input, so in a strict sense everything becomes O(1). That's true and useless, which is why complexity is stated in terms of n as it keeps growing. A solution that leans on a size limit is fast for that limit; its big-O still describes what happens past it.</p>
<p>Big-O also drops constant factors and smaller terms. An algorithm that does 3n² + 5n + 40 steps is O(n²), because once n is large the n² term is all that matters.</p>
</section>

<section>
<h2>2. Count the loops: one after another adds, one inside another multiplies</h2>
<p>Most of the time you can read the big-O straight off the code. Two loops that run one after the other cost their sum; a loop inside a loop costs their product.</p>
<p>Take <a href="/selection-sort">selection sort</a>. The outer loop visits each position; the inner loop scans everything after it for the smallest value. The inner loop runs n − 1 times, then n − 2, and so on down to 1. Add those up and you get n(n − 1)/2 comparisons, which is O(n²). It isn't an estimate: on 200 numbers the site's own run makes exactly <strong>${fmt(selCmp200)}</strong> comparisons, and 200 × 199 / 2 = 19,900. <a href="${runUrl("selection", "random", 200)}">Step through that run</a> and watch the inner scan shrink by one each pass.</p>
<p>Graph algorithms use two letters because the input has two sizes: V vertices and E edges. O(V + E) means the algorithm does something once per vertex and, separately, once per edge, as <a href="/learn/topological-sort">topological sort</a> does when it removes each vertex and crosses each edge once. O(V·E) would mean that for every vertex it walks every edge. Keep the two apart: in a sparse graph E is close to V and O(V + E) behaves like O(V), but a dense graph can have nearly V² edges.</p>
</section>

<section>
<h2>3. Divide and conquer: write the recurrence</h2>
<p>When an algorithm splits the problem and calls itself, loops are harder to see. Write down how the work at size n relates to the work on the smaller pieces instead.</p>
<ul>
<li><strong><a href="/merge-sort">Merge sort</a></strong> sorts two halves and then merges them with one pass over n items: T(n) = 2T(n/2) + n. Halving n until you reach single items takes log₂ n levels, and each level merges n items in total, so the work is about n log₂ n. For 200 numbers that bound is ${fmt(nlog200)}; the site's run made <strong>${fmt(mergeCmp200)}</strong> comparisons, under the bound as it should be.</li>
<li><strong>Binary search</strong> looks at one item and throws away half of what's left: T(n) = T(n/2) + 1, which gives O(log n). A sorted list of a million items needs about 20 looks.</li>
<li><strong><a href="/quick-sort">Quick sort</a></strong> has the same recurrence as merge sort only when the pivot splits the section into two similar halves. When one side is always empty, the recurrence becomes T(n) = T(n − 1) + n, which adds up to O(n²).</li>
</ul>
</section>

<section>
<h2>4. Best, average and worst are three different questions</h2>
<p>“What's the big-O of quick sort?” has no single answer until you say which case. On 200 shuffled numbers the visualizer's quick sort takes <strong>${fmt(quickRnd200)}</strong> operations. On the same numbers already in order it takes <strong>${fmt(quickSorted200)}</strong>, because its last-item pivot is always the largest value and every split is lopsided. <a href="${raceUrl(["quick", "merge", "insertion"], "sorted", 200)}">Race it on a sorted list</a>: <a href="/insertion-sort">insertion sort</a>, O(n²) on average, finishes first with ${fmt(insSorted200)}.</p>
<p>The same distinction explains why a hash table lookup is called O(1). It is the <strong>average</strong> case: with a hash function that spreads keys evenly, and a table that grows as it fills so that each bucket holds a handful of keys at most on average, a lookup checks a constant number of entries however many keys are stored. The <strong>worst</strong> case, every key landing in the same bucket, is a linear search, O(n). Growing the table now and then costs O(n) once, but spread over all the inserts that caused it, it adds only a constant per insert (that's what “amortised O(1)” means).</p>
</section>

<section>
<h2>5. Check your answer: double the list</h2>
<p>You can test a big-O claim without any maths. Run the algorithm on n items, then on 2n, and divide. If the work is O(n), it doubles. If it's O(n²), it goes up four times. If it's O(n log n), it goes up a little more than twice (about 2.3 times between 200 and 400). Here is every sorting algorithm on the site, on random lists (tap a 200-item count to replay that run):</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Algorithm</th><th scope="col">Big-O (average)</th><th scope="col">100 items</th><th scope="col">200 items</th><th scope="col">400 items</th><th scope="col">200 → 400</th></tr></thead>
<tbody>
${bigORows}
</tbody></table></div>
<p class="scroll-hint">Swipe the table sideways to see every column.</p>
<p>The <a href="/data/big-o-by-counting/big-o-doubling.csv" download>CSV</a> has the same counts for random, sorted and reversed lists, each with a link that replays the 200-item run.</p>
<p>Two rows to look at closely. Radix sort's work exactly doubles: it makes one placement per item per digit, and numbers up to 400 still have three digits. And quick sort on <em>sorted</em> input goes up ×${dbl("quick", "sorted").toFixed(2)} from 200 to 400, the n² worst case showing up in the numbers. Insertion sort on sorted input goes up ×${dbl("insertion", "sorted").toFixed(2)}: its best case is O(n).</p>
<p>Doubling is a check, not a proof. Small inputs can hide the true growth behind constant costs, so compare sizes in the hundreds or more, and back the result with the counting from sections 2 and 3.</p>
</section>

<section>
<h2>6. Graphs have two inputs: O(V + E)</h2>
<p>Lists have one size, n. A graph has two: V, the number of nodes, and E, the number of edges. Plenty of graph algorithms are O(V + E), and the same counting explains why. Take <a href="/learn/topological-sort">topological sort</a> (Kahn's algorithm): each node comes off the ready list once, and when it does, the algorithm looks along each of its outgoing edges once. Nothing is looked at twice, so the work is V + E steps. Breadth-first and depth-first search count the same way: each node visited once, each edge followed once (twice when edges go both ways), so O(V + E).</p>
<p>The trap is reading V + E as “about V”. E can be anything from about V, when each node has a couple of edges, up to V(V − 1)/2 when every node is joined to every other. Here is the site's own topological sort run on graphs with the same nodes and more and more edges:</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Graph</th>${GRAPH_VS.map((v) => `<th scope="col">${v} nodes</th>`).join("")}</tr></thead>
<tbody>
${graphRows}
</tbody></table></div>
<p class="scroll-hint">Swipe the table sideways to see every size.</p>
<p>Double the nodes on the chain and the steps double (${fmt(gAt("chain", 40).steps)} → ${fmt(gAt("chain", 80).steps)}): there, O(V + E) behaves like O(V). Double them when every arrow is drawn and the steps go up almost four times (${fmt(gAt("all", 40).steps)} → ${fmt(gAt("all", 80).steps)}): there, it behaves like O(V²). The algorithm is the same; the input changed. That's why careful answers keep V and E apart instead of calling everything n, and why “O(V + E)” says more than “O(V²)”: it's only slow on graphs that really have that many edges.</p>
<p>The counts are in a <a href="/data/big-o-by-counting/graph-steps.csv" download>CSV</a> too.</p>
</section>

<section class="method">
<h2>How we counted</h2>
<ul>
<li>Operations are comparisons + swaps + writes, counted from the same code that animates the sorts on SortingAlgo, on lists made from seed ${SEED36}. The full method and every count are on <a href="/data/how-much-work/">How much work does each sorting algorithm do?</a></li>
<li>Quick sort uses the last item as its pivot (Lomuto partition). Bubble sort stops early after a pass with no swaps. Shell sort halves its gap each pass; no proven average-case bound covers that gap sequence.</li>
<li>The graph counts in section 6 come from the topological sort that animates <a href="/learn/topological-sort">the topological sort page</a> (<code>src/modules/graphs/searches.ts</code>), run on directed graphs whose arrows all point from an earlier node to a later one, so none has a loop. Every run took exactly V + E steps; the build stops if one doesn't.</li>
<li>Complexity bounds checked against Cormen, Leiserson, Rivest and Stein, <em>Introduction to Algorithms</em> (chapters on growth of functions, recurrences, hash tables and elementary graph algorithms) and Sedgewick and Wayne's summary of sorting performance (<a href="https://algs4.cs.princeton.edu/cheatsheet/">algs4.cs.princeton.edu/cheatsheet</a>).</li>
</ul>
</section>`,
  })
);

// ---------- 6. Joke sorts, run for real ----------
// Sorting memes (Stalin sort, bogosort) are everywhere in programming humour. This page
// runs the famous joke algorithms on the site's own seeded lists and counts what they do, and names the rule of a real
// sort that each one breaks.
const JOKE_SIZES = [10, 20, 40, 100, 200, 400] as const;
const isSorted = (a: number[]) => a.every((v, k) => k === 0 || a[k - 1] <= v);
/** Keep an item only if it is at least as big as the last item kept. */
const stalinKept = (a: number[]) => {
  const kept: number[] = [];
  for (const v of a) if (kept.length === 0 || v >= kept[kept.length - 1]) kept.push(v);
  return kept.length;
};
/** Length of the longest non-decreasing subsequence: the fewest deletions that leave a sorted list (patience sorting). */
const longestSorted = (a: number[]) => {
  const tails: number[] = [];
  for (const v of a) {
    let lo = 0, hi = tails.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (tails[m] <= v) lo = m + 1;
      else hi = m;
    }
    tails[lo] = v;
  }
  return tails.length;
};
/** Bogosort with a Fisher-Yates shuffle from the site's seeded generator: returns shuffles and comparisons. */
const bogosort = (items: number[], seed: number) => {
  const a = [...items], random = seededRandom(seed);
  let shuffles = 0, comparisons = 0;
  for (;;) {
    let ok = true;
    for (let k = 1; k < a.length; k++) {
      comparisons++;
      if (a[k - 1] > a[k]) { ok = false; break; }
    }
    if (ok) return { shuffles, comparisons };
    for (let k = a.length - 1; k > 0; k--) {
      const j = Math.floor(random() * (k + 1));
      [a[k], a[j]] = [a[j], a[k]];
    }
    shuffles++;
  }
};
/** Slowsort (Broder and Stolfi, 1984): returns its comparisons. */
const slowsort = (items: number[]) => {
  const a = [...items];
  let comparisons = 0;
  const go = (i: number, j: number) => {
    if (i >= j) return;
    const m = (i + j) >> 1;
    go(i, m);
    go(m + 1, j);
    comparisons++;
    if (a[j] < a[m]) [a[j], a[m]] = [a[m], a[j]];
    go(i, j - 1);
  };
  go(0, a.length - 1);
  if (!isSorted(a)) throw new Error("slowsort left the array unsorted");
  return comparisons;
};
const factorial = (n: number) => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };
const harmonic = (n: number) => { let h = 0; for (let k = 1; k <= n; k++) h += 1 / k; return h; };
const duration = (seconds: number) =>
  seconds < 1 ? "under a second"
  : seconds < 120 ? `${Math.round(seconds)} seconds`
  : seconds < 7200 ? `${Math.round(seconds / 60)} minutes`
  : seconds < 172800 ? `${Math.round(seconds / 3600)} hours`
  : seconds < 2 * YEAR_S ? `${Math.round(seconds / 86400)} days`
  : `${fmt(seconds / YEAR_S)} years`;

const JOKE_ORDERS: InputOrder[] = ["random", "nearlySorted", "reversed", "sorted"];
const stalin: Record<string, { kept: number; best: number }> = {};
for (const o of JOKE_ORDERS)
  for (const size of JOKE_SIZES) {
    const items = itemsFor(size, o, SEED);
    stalin[`${o}|${size}`] = { kept: stalinKept(items), best: longestSorted(items) };
  }
const st = (o: InputOrder, size = N) => stalin[`${o}|${size}`];
const stalinRnd = st("random");
const BOGO_N = 10; // the smallest list the visualizer offers
const bogoRun = bogosort(itemsFor(BOGO_N, "random", SEED), SEED);
const BOGO_TABLE = [5, 8, 10, 12, 13, 15, 20];
const SHUFFLES_PER_S = 1e9; // a round, generous rate for one processor core, as on the Santa page
const SLOW_SIZES = [10, 20, 40, 100, 200] as const;
const slow = SLOW_SIZES.map((size) => {
  const items = itemsFor(size, "random", SEED);
  return { size, slow: slowsort(items), merge: count("merge", items).comparisons, bubble: count("bubble", items).comparisons };
});
const slow200 = slow.find((r) => r.size === 200)!;

const jokeCsv: (string | number)[][] = [["joke_sort", "input_order", "size", "seed", "measure", "value", "compared_with", "compared_value"]];
for (const o of JOKE_ORDERS)
  for (const size of JOKE_SIZES)
    jokeCsv.push(["stalin", o, size, SEED36, "items_kept", st(o, size).kept, "longest_sorted_subsequence", st(o, size).best]);
jokeCsv.push(["bogosort", "random", BOGO_N, SEED36, "shuffles", bogoRun.shuffles, "expected_shuffles_n_factorial", factorial(BOGO_N)]);
jokeCsv.push(["bogosort", "random", BOGO_N, SEED36, "comparisons", bogoRun.comparisons, "merge_sort_comparisons", count("merge", itemsFor(BOGO_N, "random", SEED)).comparisons]);
for (const r of slow) jokeCsv.push(["slowsort", "random", r.size, SEED36, "comparisons", r.slow, "merge_sort_comparisons", r.merge]);
write("joke-sorts/joke-sorts.csv", csv(jokeCsv));

const stalinRows = JOKE_ORDERS.map(
  (o) =>
    `<tr><th scope="row">${ORDERS.find((x) => x.id === o)!.name}</th>${JOKE_SIZES.map((size) => `<td>${fmt(st(o, size).kept)} <span class="of">/ ${fmt(st(o, size).best)}</span></td>`).join("")}</tr>`
).join("\n");
const bogoRows = BOGO_TABLE.map(
  (n) => `<tr><th scope="row">${n}</th><td>${fmt(factorial(n))}</td><td>${duration(factorial(n) / SHUFFLES_PER_S)}</td></tr>`
).join("\n");
const slowRows = slow
  .map((r) => `<tr><th scope="row">${r.size}</th><td>${fmt(r.slow)}</td><td><a href="${runUrl("bubble", "random", r.size)}">${fmt(r.bubble)}</a></td><td><a href="${runUrl("merge", "random", r.size)}">${fmt(r.merge)}</a></td></tr>`)
  .join("\n");

write(
  "joke-sorts/index.html",
  page({
    path: "joke-sorts",
    title: "Joke sorting algorithms, run for real: Stalin sort, bogosort, sleep sort and slowsort",
    description: `We ran the famous joke sorts on the same numbers SortingAlgo uses. Stalin sort kept ${stalinRnd.kept} of ${N} shuffled numbers; slowsort made ${fmt(slow200.slow)} comparisons where merge sort made ${fmt(slow200.merge)}.`,
    kicker: "Data · Joke sorts",
    h1: "Joke sorting algorithms, run for real",
    dek: "Sorting memes keep going viral, so we ran the famous joke algorithms on the same lists the visualizer uses and counted what they actually do. Each one breaks a different rule that every real sort keeps, and that's the part worth learning.",
    published: ["6 December 2026", "2026-12-06"],
    body: `
<aside class="key">
<p class="key-number">${stalinRnd.kept} of ${N}</p>
<p><strong>Stalin sort</strong> “sorts” a list by deleting every item that's smaller than the last item it kept. On ${N} shuffled numbers it kept <strong>${stalinRnd.kept}</strong> and threw away <strong>${fmt(N - stalinRnd.kept)}</strong>. The result is in order. It just isn't your list any more.</p>
<p class="key-links"><a class="button" href="${raceUrl(["bubble", "merge", "quick"], "random", N)}">Watch three real sorts instead</a><a class="button ghost" href="/data/joke-sorts/joke-sorts.csv" download>Download the data (CSV)</a></p>
</aside>

<section>
<h2>1. Stalin sort: fast, because it deletes the evidence</h2>
<p>Walk along the list and keep an item only if it's at least as big as the last item you kept. One pass, about n comparisons, and what's left is always in order. The catch is how much is left. On a shuffled list an item survives only if it's bigger than everything before it, and those “record” values get rarer the further you go: on average about ln n + 0.58 survive, roughly ${harmonic(N).toFixed(1)} for ${N} numbers. Our ${N}-number list kept ${stalinRnd.kept}.</p>
<p>It does much better on lists that are almost in order (it kept ${fmt(st("nearlySorted").kept)} of ${N}) and keeps exactly one item of a reversed list. There's a serious version of the same idea: if you want a sorted list by <em>deleting as few items as possible</em>, you're looking for the longest sorted subsequence, which a method called patience sorting finds in n log n steps. On the same shuffled ${N} numbers it keeps ${fmt(stalinRnd.best)}.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Starting order</th>${JOKE_SIZES.map((s) => `<th scope="col">${s} items</th>`).join("")}</tr></thead>
<tbody>
${stalinRows}
</tbody></table></div>
<p class="scroll-hint">Items Stalin sort kept / the most any sorted subsequence could keep. Swipe sideways for every size.</p>
<p><strong>The rule it breaks:</strong> a sort has to hand back every item it was given, just in a different order. Computer scientists say the output must be a <em>permutation</em> of the input.</p>
</section>

<section>
<h2>2. Bogosort: shuffle until it happens to be sorted</h2>
<p>Check whether the list is in order. If not, shuffle it and check again. With n different items there are n! possible orders and only one of them is sorted, so each fair shuffle has a 1 in n! chance and bogosort needs n! shuffles on average. That number explodes. On the visualizer's smallest list, ${BOGO_N} numbers, our run needed <strong>${fmt(bogoRun.shuffles)}</strong> shuffles and ${fmt(bogoRun.comparisons)} comparisons (luckier than the ${fmt(factorial(BOGO_N))} you'd expect on average). Merge sort sorts the same ${BOGO_N} numbers with ${fmt(count("merge", itemsFor(BOGO_N, "random", SEED)).comparisons)} comparisons.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Items</th><th scope="col">Average shuffles (n!)</th><th scope="col">At a billion shuffles a second</th></tr></thead>
<tbody>
${bogoRows}
</tbody></table></div>
<p>The shuffle has to be fair, too. A biased shuffle can make some orders, including the sorted one, rarer than others; see <a href="/data/ai-shuffle-test/">the AI shuffle test</a> for how easily that happens.</p>
<p><strong>The rule it breaks:</strong> a real sort finishes within a number of steps you can state in advance for every list of a given size. Bogosort's average is finite, but no number of shuffles is guaranteed to be enough.</p>
</section>

<section>
<h2>3. Sleep sort: let the clock do it</h2>
<p>Posted anonymously on 4chan's programming board in 2011: for each number, start a timer that waits that many milliseconds (or seconds), and print the number when its timer goes off. Small numbers wake up first, so they come out in order, and the program never compares two numbers itself.</p>
<p>Three things go wrong. The time depends on the <em>largest value</em>, not on how many items there are: ${N} numbers up to ${N} milliseconds finish in about a fifth of a second, but a single 1,000,000 in the list makes everyone wait about 17 minutes. Values closer together than the timer's precision can wake in the wrong order, especially when the computer is busy. And negative numbers can't wait a negative time. The comparisons don't disappear either: the operating system has to keep every waiting timer in order of its wake-up time, so the sorting still happens, just inside the system's scheduler.</p>
<p><strong>The rule it breaks:</strong> a sort's answer has to depend only on the values, not on how fast the machine happens to be running.</p>
</section>

<section>
<h2>4. Slowsort: correct, and slow on purpose</h2>
<p>Andrei Broder and Jorge Stolfi published slowsort in 1984 as a parody of “divide and conquer”, which they called <em>multiply and surrender</em>. Sort the first half, sort the second half, move the larger of the two halves' last items to the end, then sort everything except that last item, all over again, the same way. Unlike the other jokes it always gives the right answer. It just takes a remarkably long time: on ${N} numbers it made <strong>${fmt(slow200.slow)}</strong> comparisons. Bubble sort, the usual “slow” example, made ${fmt(slow200.bubble)}; merge sort made ${fmt(slow200.merge)}.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Items</th><th scope="col">Slowsort</th><th scope="col">Bubble sort</th><th scope="col">Merge sort</th></tr></thead>
<tbody>
${slowRows}
</tbody></table></div>
<p class="scroll-hint">Comparisons on the same shuffled lists. Tap a bubble or merge count to replay that run.</p>
<p>Its work follows the recurrence T(n) = 2T(n/2) + T(n − 1) + 1, which grows faster than any power of n: slowsort isn't even polynomial. It also never stops early, so it makes exactly the same number of comparisons on a list that's already sorted. If recurrences are new to you, <a href="/data/big-o-by-counting/">working out big-O by counting</a> walks through merge sort's.</p>
<p><strong>The rule it bends:</strong> none, technically. It's a real sort, and a reminder that “correct” and “fast” are separate questions.</p>
</section>

<section>
<h2>What the jokes have in common</h2>
<p>Each one fails exactly one test that every algorithm in the visualizer passes: keep every item (Stalin sort), finish in a bounded number of steps (bogosort), depend only on the values (sleep sort), and don't waste work you've already done (slowsort). They're a quick way to check whether you can say what makes a sort a sort. To see the real ones side by side, <a href="${raceUrl(["bubble", "merge", "quick"], "random", N)}">race bubble, merge and quick sort on the same ${N} numbers</a>.</p>
</section>

<section class="method">
<h2>How we counted</h2>
<ul>
<li>Every list comes from the visualizer's own generator with seed ${SEED36}, the same lists as the site's other data pages. Bubble and merge sort counts come from the code that animates them on SortingAlgo.</li>
<li>Stalin sort keeps an item when it is greater than or equal to the last item kept. The “most any sorted subsequence could keep” is the longest non-decreasing subsequence, found by patience sorting. The average-survivors figure is the harmonic number H(n), the expected number of left-to-right maxima in a random order.</li>
<li>Bogosort checks neighbours left to right, stopping at the first pair out of order, and shuffles with Fisher-Yates using the site's seeded random numbers. One run on ${BOGO_N} items; the table's times assume a billion shuffles a second, which is generous.</li>
<li>Slowsort follows Broder and Stolfi, “Pessimal Algorithms and Simplexity Analysis”, <em>ACM SIGACT News</em> 16(3), 1984 (<a href="https://doi.org/10.1145/990534.990536">doi:10.1145/990534.990536</a>). Sleep sort isn't counted: it has no comparisons of its own to count.</li>
</ul>
</section>`,
  })
);

// ---------- 7. Bubble sort by hand ----------
// Beginners often go blank on the inner loop's n − 1 − i, and the usual advice is to sort four numbers by hand.
// This page does exactly that with
// the site's own bubble sort, then counts what the shrinking bound saves.
const HAND = [5, 1, 4, 2];
type HandRow = { pass: number; j: number; a: number; b: number; swapped: boolean; after: number[]; settledFrom: number };
const handRows: HandRow[] = [];
const handPasses: { pass: number; swaps: number }[] = [];
{
  const arr = [...HAND];
  let pass = 0, swaps = 0;
  // The generator only reads the array; the caller applies each swap (as in ./counts.ts), so it must see this one.
  for (const step of sortAlgorithms.bubble(arr)) {
    if (step.type === "compare") {
      handRows.push({ pass, j: step.i, a: arr[step.i], b: arr[step.j], swapped: false, after: [...arr], settledFrom: HAND.length - pass });
    } else if (step.type === "swap") {
      [arr[step.i], arr[step.j]] = [arr[step.j], arr[step.i]];
      const row = handRows[handRows.length - 1];
      row.swapped = true;
      row.after = [...arr];
      swaps++;
    } else if (step.type === "done" || step.type === "highlight") {
      // "done": the pass settled a[n − 1 − i]; "highlight": a pass with no swaps, the early exit.
      handPasses.push({ pass, swaps });
      pass++;
      swaps = 0;
    }
  }
}
const handN = HAND.length;
const handCmp = handRows.length;
const stopPass = handPasses.find((p) => p.swaps === 0);
const handTable = handRows
  .map((r, k) => {
    const first = k === 0 || handRows[k - 1].pass !== r.pass;
    const cells = r.after
      .map((v, idx) => {
        const cls = [idx === r.j || idx === r.j + 1 ? "cmp" : "", idx >= r.settledFrom ? "settled" : ""].filter(Boolean).join(" ");
        return `<span${cls ? ` class="${cls}"` : ""}>${v}</span>`;
      })
      .join(" ");
    return `<tr${first ? ' class="pass-start"' : ""}><th scope="row">${first ? `i = ${r.pass}` : ""}</th><td>j = ${r.j}</td><td class="trace-list">${cells}</td><td>${r.a} &gt; ${r.b}? ${r.swapped ? "Yes, swap" : "No"}</td></tr>`;
  })
  .join("\n");
const HAND_SIZES = [10, 20, 100, 200, 400];
const handCounts = HAND_SIZES.map((n) => ({
  n,
  full: (n - 1) * (n - 1),
  shrink: (n * (n - 1)) / 2,
  site: count("bubble", itemsFor(n, "random", SEED)).comparisons,
  sorted: count("bubble", itemsFor(n, "sorted", SEED)).comparisons,
}));
const hc200 = handCounts.find((r) => r.n === 200)!;
write(
  "bubble-sort-by-hand/bubble-sort-comparisons.csv",
  csv([
    ["size", "seed", "comparisons_inner_loop_to_n_minus_1", "comparisons_inner_loop_to_n_minus_1_minus_i", "site_bubble_sort_random", "site_bubble_sort_sorted", "replay_url"],
    ...handCounts.map((r) => [r.n, SEED36, r.full, r.shrink, r.site, r.sorted, `${SITE}${runUrl("bubble", "random", r.n)}`]),
  ])
);
const handCountRows = handCounts
  .map((r) => `<tr><th scope="row">${r.n}</th><td>${fmt(r.full)}</td><td>${fmt(r.shrink)}</td><td><a href="${runUrl("bubble", "random", r.n)}">${fmt(r.site)}</a></td></tr>`)
  .join("\n");

write(
  "bubble-sort-by-hand/index.html",
  page({
    path: "bubble-sort-by-hand",
    title: "Bubble sort by hand: why the inner loop stops at n − 1 − i",
    description: `A pencil-and-paper trace of bubble sort on ${handN} numbers, pass by pass, and what the n − 1 − i bound saves: ${fmt(hc200.shrink)} comparisons instead of ${fmt(hc200.full)} on ${N} items.`,
    kicker: "Data · Bubble sort",
    h1: "Bubble sort by hand: why the inner loop stops at n − 1 − i",
    dek: `The inner loop's limit is where most people get stuck on bubble sort. The best fix is the slow one: sort ${handN} numbers on paper and watch the end of the list fill up. Here is that trace, step by step, from the same code the visualizer runs.`,
    published: ["7 December 2026", "2026-12-07"],
    body: `
<aside class="key">
<p class="key-number">n − 1 − i</p>
<p>After pass <strong>i</strong> (counting from 0), the last <strong>i + 1</strong> items are already in their final places. The inner loop compares <code>a[j]</code> with <code>a[j + 1]</code>, so it can stop once <code>j + 1</code> reaches the first settled slot: <strong>j &lt; n − 1 − i</strong>. The “− 1” is there because each step looks one place ahead; the “− i” skips the items earlier passes have already settled.</p>
<p class="key-links"><a class="button" href="${runUrl("bubble", "random", 10)}">Step through it on 10 numbers</a><a class="button ghost" href="/data/bubble-sort-by-hand/bubble-sort-comparisons.csv" download>Download the counts (CSV)</a></p>
</aside>

<section>
<h2>1. The code, with nothing hidden</h2>
<pre tabindex="0" aria-label="Bubble sort pseudocode"><code>for i from 0 to n − 2:
  swapped = false
  for j from 0 to n − 2 − i:
    if a[j] &gt; a[j + 1]:
      swap a[j] and a[j + 1]
      swapped = true
  if not swapped: stop</code></pre>
<p>Each value of i is one pass. The inner loop's last step is j = n − 2 − i, which is the same as writing <code>j &lt; n − 1 − i</code>. The last line is the early exit: a pass where nothing moved means the list is already sorted.</p>
<p>That's the version SortingAlgo animates. Read the inner loop as a job description: walk from the left, look at each pair of neighbours, and swap them if the bigger one is on the left. The biggest value you meet gets carried along with you, so by the end of the walk it has reached the last unsettled slot.</p>
</section>

<section>
<h2>2. Sorting ${HAND.join(", ")} by hand</h2>
<p>Here n = ${handN}. Each row is one comparison. The two numbers being compared are <span class="cmp">outlined</span>; numbers that have reached their final place are <span class="settled">shaded</span>. Copy the first two columns onto paper and write the list after each step yourself before you look.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table class="trace">
<thead><tr><th scope="col">Pass</th><th scope="col">Step</th><th scope="col">List afterwards</th><th scope="col">Compare, swap?</th></tr></thead>
<tbody>
${handTable}
</tbody></table></div>
<p class="scroll-hint">Swipe sideways to see each comparison.</p>
<p>Count the rows in each pass: ${handPasses.map((p) => handRows.filter((r) => r.pass === p.pass).length).join(", then ")}. That's n − 1 − i for i = ${handPasses.map((p) => p.pass).join(", ")}: three comparisons when nothing is settled, two once the 5 is in place, one once the 4 is too.${stopPass ? ` Pass i = ${stopPass.pass} makes no swaps, so the early-exit check stops the sort there.` : ""} In total: <strong>${handCmp} comparisons</strong>. If the inner loop always ran to n − 1, the same ${stopPass ? stopPass.pass + 1 : handPasses.length} passes would have made ${(stopPass ? stopPass.pass + 1 : handPasses.length) * (handN - 1)}, and the extra ones would only have re-checked numbers that can't move any more.</p>
</section>

<section>
<h2>3. Why the end of the list is safe to skip</h2>
<p>Take pass i = 0. Wherever the largest number starts, the walk reaches it, and from then on every comparison finds it on the left of something smaller, so it gets swapped one place right, again and again, until it lands in the last slot. Nothing can push it back out, because nothing is bigger. Pass i = 1 does the same for the second-largest, which stops just before the largest. After pass i, the last i + 1 slots hold the i + 1 largest values in order, so the next pass only needs to walk up to the slot before them.</p>
<p>This is the block of “Final position” colour you see growing from the right in the visualizer. It's also why exam questions like “show the list after each pass of a bubble sort” always have the right-hand end filling up first.</p>
</section>

<section>
<h2>4. The off-by-one traps</h2>
<ul>
<li><strong>Writing <code>j &lt; n − i</code>.</strong> On the first pass j reaches n − 1, so the code compares <code>a[n − 1]</code> with <code>a[n]</code>, a slot that doesn't exist. Python raises an IndexError and Java an ArrayIndexOutOfBoundsException; JavaScript quietly compares with <code>undefined</code>, gets false, and hides the bug.</li>
<li><strong>Writing <code>j &lt; n − 1</code> and leaving out the − i.</strong> The sort still works. It just re-checks the settled end of the list on every pass.</li>
<li><strong>Counting passes from 1.</strong> If your outer loop runs i = 1 … n − 1, the bound becomes <code>j &lt; n − i</code> (with j from 0). Both are right; what matters is that the number of comparisons in pass k is n − k when passes are counted from 1.</li>
</ul>
</section>

<section>
<h2>5. What the − i saves</h2>
<p>Without it, every one of the n − 1 passes makes n − 1 comparisons: (n − 1)² in all. With it, the passes make n − 1, n − 2, … , 1 comparisons, which add up to n(n − 1)/2, almost exactly half. The early-exit check saves more on lists that are nearly sorted, and on a list that's already sorted it stops after a single pass of n − 1 comparisons.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Items (n)</th><th scope="col">Inner loop to n − 1</th><th scope="col">Inner loop to n − 1 − i</th><th scope="col">SortingAlgo's bubble sort, shuffled list</th></tr></thead>
<tbody>
${handCountRows}
</tbody></table></div>
<p class="scroll-hint">Comparisons. The first two columns run every pass to the end; tap a count in the last column to replay that run.</p>
<p>Halving the work is worth having, but it doesn't change how bubble sort grows: double n and both counts still roughly quadruple, which is what O(n²) means. <a href="/data/big-o-by-counting/">Working out big-O by counting</a> shows how to see that from the loops.</p>
</section>

<section class="method">
<h2>How we counted</h2>
<ul>
<li>The trace and the last column come from the bubble sort generator that animates the visualizer (<code>src/modules/sorting/bubbleSort.ts</code>): it compares neighbours with j &lt; n − 1 − i and stops after a pass with no swaps.</li>
<li>The shuffled lists come from the visualizer's own generator with seed ${SEED36}, the same lists as the site's other data pages, so each replay link reproduces the exact run.</li>
<li>The first two columns are formulas, not runs: (n − 1)² and n(n − 1)/2 comparisons, both without the early exit.</li>
</ul>
</section>`,
  })
);

// ---------- 8. How much extra memory does each sort use? (issue #85) ----------
// Learners can count time but get stuck on space. Two figures come from the
// sort generators' own step streams: quick sort's nesting (the partition ranges open at once, one stack frame each)
// and merge sort's buffer (the range each merge copies out of the array). The rest are in place by construction.
const MEM_SIZES = [10, 20, 40, 100, 200, 400] as const;
const MEM_ORDERS: InputOrder[] = ["random", "sorted", "reversed", "fewUnique"];
const quickNesting = (items: number[]) => {
  const arr = [...items];
  const open: [number, number][] = [];
  let deepest = 0;
  for (const step of sortAlgorithms.quick(arr)) {
    if (step.type === "highlight" && step.focus && step.focus.length > 1 && step.pivot != null) {
      const lo = step.focus[0];
      const hi = step.focus[step.focus.length - 1];
      while (open.length && !(open[open.length - 1][0] <= lo && hi <= open[open.length - 1][1])) open.pop();
      open.push([lo, hi]);
      deepest = Math.max(deepest, open.length);
    } else if (step.type === "swap") [arr[step.i], arr[step.j]] = [arr[step.j], arr[step.i]];
  }
  return deepest;
};
const mergeBuffer = (items: number[]) => {
  const arr = [...items];
  let widest = 0;
  for (const step of sortAlgorithms.merge(arr)) {
    if (step.type === "highlight" && step.focus) widest = Math.max(widest, step.focus.length);
    else if (step.type === "move") {
      const [v] = arr.splice(step.from, 1);
      arr.splice(step.to, 0, v);
    }
  }
  return widest;
};
const inPlace = (a: Algorithm, items: number[]) => {
  // Every step of these sorts only compares, swaps or shifts values inside the array, so nothing else is held.
  const arr = [...items];
  for (const step of sortAlgorithms[a](arr)) {
    if (step.type === "swap") [arr[step.i], arr[step.j]] = [arr[step.j], arr[step.i]];
    else if (step.type === "move") {
      const [v] = arr.splice(step.from, 1);
      arr.splice(step.to, 0, v);
    }
  }
  return arr.every((v, k) => k === 0 || arr[k - 1] <= v);
};
const memGrid: Record<string, { quick: number; merge: number }> = {};
for (const size of MEM_SIZES)
  for (const o of MEM_ORDERS) {
    const items = itemsFor(size, o, SEED);
    memGrid[`${o}|${size}`] = { quick: quickNesting(items), merge: mergeBuffer(items) };
  }
const mem = (o: InputOrder, size: number) => memGrid[`${o}|${size}`];
for (const a of ["selection", "insertion", "bubble", "cocktail", "shell", "heap", "radix"] as Algorithm[])
  if (!inPlace(a, itemsFor(N, "random", SEED))) throw new Error(`${a} did not sort in place`);
if (mem("random", N).merge !== N) throw new Error("merge sort's widest merge should cover the whole list");
const memCsv: (string | number)[][] = [["algorithm", "input_order", "size", "extra_values", "how_measured", "replay_url"]];
for (const size of MEM_SIZES)
  for (const o of MEM_ORDERS) {
    const m = mem(o, size);
    for (const a of ALGORITHMS) {
      const [extra, how] =
        a.id === "quick" ? [m.quick, "deepest nesting of partition ranges in the run (stack frames)"]
        : a.id === "merge" ? [m.merge, "values copied out in the widest merge"]
        : [0, a.id === "radix" ? "the animation shifts values in place (a textbook radix sort adds n + 10)" : "every step swaps or shifts inside the array"];
      memCsv.push([a.id, o, size, extra, how, SITE + runUrl(a.id, o, size)]);
    }
  }
write("extra-memory/extra-memory.csv", csv(memCsv));
const memRows = (
  [
    ["selection", "0", "Swaps and compares inside the array. Only a few counters (i, j, the smallest so far)."],
    ["insertion", "0", "Slides each value left inside the array."],
    ["bubble", "0", "Swaps neighbours inside the array."],
    ["cocktail", "0", "Swaps neighbours inside the array, in both directions."],
    ["shell", "0", "Insertion sort on values a gap apart, inside the array."],
    ["heap", "0", "The heap is the array itself: sift-down swaps inside it."],
    ["quick", `${mem("random", N).quick} levels (random) to ${mem("sorted", N).quick} (sorted)`, "Each open partition range is one stack frame. The depth depends on the input; see the next table."],
    ["merge", `${mem("random", N).merge} values`, "The widest merge copies the whole list out and writes it back. The recursion adds about log₂ n frames."],
    ["radix", "0 here; n + 10 in a textbook version", "SortingAlgo's animation moves each value into place by shifting. The usual version copies the list into an output array and keeps ten counters."],
  ] as [Algorithm, string, string][]
)
  .map(([id, extra, why]) => `<tr><th scope="row"><a href="/${algo(id).slug}">${algo(id).name}</a></th><td style="text-align:left">${extra}</td><td style="text-align:left">${why}</td></tr>`)
  .join("\n");
const quickMemRows = MEM_ORDERS.map(
  (o) =>
    `<tr><th scope="row">${ORDERS.find((x) => x.id === o)!.name}</th>${MEM_SIZES.map((size) =>
      size === N ? `<td><a href="${runUrl("quick", o, size)}">${mem(o, size).quick}</a></td>` : `<td>${mem(o, size).quick}</td>`
    ).join("")}</tr>`
).join("\n");
write(
  "extra-memory/index.html",
  page({
    path: "extra-memory",
    title: "Space complexity, measured: how much extra memory each sorting algorithm uses",
    description: `Space complexity is the extra memory an algorithm needs beyond its input. Measured on nine sorts: six use none, merge sort copies the list, and quick sort's stack is ${mem("random", N).quick} deep on a random list of ${N} but ${mem("sorted", N).quick} on a sorted one.`,
    kicker: "Explainer · Space complexity",
    h1: "Space complexity, measured: how much extra memory each sort uses",
    dek: "Time complexity counts steps. Space complexity counts the memory an algorithm needs on top of the list it was handed. Here is the rule, and what it comes to for nine sorting algorithms, counted from the runs the visualizer plays.",
    published: ["14 December 2026", "2026-12-14"],
    body: `
<aside class="key">
<p class="key-number">${mem("random", N).quick} vs ${mem("sorted", N).quick}</p>
<p>The same quick sort, on ${N} numbers: <strong>${mem("random", N).quick}</strong> partitions open at once on a random list, <strong>${mem("sorted", N).quick}</strong> on a list that's already sorted. Its memory use depends on the input, not just on n.</p>
<p class="key-links"><a class="button" href="${runUrl("quick", "sorted", N)}">Watch quick sort on a sorted list</a><a class="button ghost" href="/data/extra-memory/extra-memory.csv" download>Download the data (CSV)</a></p>
</aside>

<section>
<h2>1. The rule: count the extra, not the input</h2>
<p>Space complexity measures the memory an algorithm uses <strong>beyond the input it was given</strong> (often called auxiliary space). A list of a million numbers takes a million slots whatever you do with it; the question is what else you allocate. Three things to look for:</p>
<ul>
<li><strong>A few variables</strong> (loop counters, a "smallest so far"): constant, O(1), however long the list is.</li>
<li><strong>A new list or copy</strong> the size of the input: O(n).</li>
<li><strong>Recursion.</strong> Every call that is still waiting for an inner call to finish is kept in memory, so the number of calls open at once counts, even though no list is created.</li>
</ul>
<p>A quick test: if you doubled the input, would the extra memory double? If not, it's O(1) or grows more slowly than n.</p>
</section>

<section>
<h2>2. What each of the nine sorts needs</h2>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Sort</th><th scope="col">Extra memory (${N} items)</th><th scope="col">Why</th></tr></thead>
<tbody>
${memRows}
</tbody></table></div>
<p class="scroll-hint">Swipe sideways to read the reasons.</p>
<p>Six of the nine need nothing but a few counters. The two that don't are the ones that split the list up: merge sort copies it, and quick sort remembers where it left off in each half.</p>
</section>

<section>
<h2>3. Quick sort: the stack depends on the input</h2>
<p>Quick sort picks a pivot, partitions the range, then sorts the left part and the right part. While it works on the left part, the right part has to wait, so each open partition is one stack frame. This quick sort takes the <strong>last</strong> value as its pivot. On a random list the pivot lands near the middle, each part is about half the size, and the nesting stays small. On a sorted list the last value is the biggest, so every partition peels off one value and leaves everything else in a single part: the nesting grows by one per value.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Input</th>${MEM_SIZES.map((x) => `<th scope="col">n = ${x}</th>`).join("")}</tr></thead>
<tbody>
${quickMemRows}
</tbody></table></div>
<p class="scroll-hint">Most partitions open at once (stack frames). Tap the ${N}-item counts to replay that run.</p>
<p>That's why the table on the quick sort page says O(log n) to O(n): the first for a pivot that splits well, the second for the worst case. Choosing the pivot differently (the visualizer's pivot setting has a middle, median and random rule) keeps the sorted case shallow. Sorting the smaller part first and looping on the larger one would cap it at log₂ n whatever the input; that isn't what this animation does.</p>
</section>

<section>
<h2>4. Merge sort: the copy is the cost</h2>
<p>Merge sort's last merge combines two sorted halves into one sorted list, and this version does it by copying both halves out, then writing the merged values back. At the top level that copy holds the whole list: ${mem("random", N).merge} values for ${N}, and it is the same for every input order because merge sort splits the same way every time. The calls waiting on one another add about log₂ n frames, which is small next to the copy. So merge sort is O(n) extra memory, the price of its steady O(n log n) time.</p>
</section>

<section>
<h2>5. In place, and what it costs</h2>
<p>Selection, insertion, bubble, cocktail, shell and heap sort never leave the array: they compare and swap values where they sit. That's what "in place" means. Radix sort is the awkward one. The animation here keeps values in the array and shifts the ones in between, which uses no extra memory but does extra moving. The standard version avoids the shifting by copying the list into an output array on each pass and keeping ten counters, one for each digit, so it needs n + 10 extra slots: memory traded for speed.</p>
</section>

<section class="method">
<h2>How we counted</h2>
<ul>
<li>The nesting depth and the merge copy are read from the step streams of the same generators that animate the visualizer (<code>src/modules/sorting/quickSort.ts</code> and <code>mergeSort.ts</code>). Quick sort's depth is the largest number of partition ranges, each inside the one before, open at once. Merge sort's copy is the largest range merged at one time.</li>
<li>For the other sorts the build script runs each generator and checks that it sorts the list using only compare, swap and shift steps on the array itself; the constant counters aren't counted, as usual in space complexity.</li>
<li>Lists come from the visualizer's own generator with seed ${SEED36}, so every replay link reproduces the exact run. The CSV has sizes 10 to 400 and four input orders.</li>
</ul>
</section>`,
  })
);

// ---------- 9. Why n log n is the floor (issue #86) ----------
// "What if no O(n log n) comparison sort had been invented?" The answer is a
// counting argument, so this page counts: every ordering of n values, run through the site's own merge and insertion sorts.
const FLOOR_NS = [3, 4, 5, 6, 7, 8, 9];
const permutations = (n: number): number[][] => {
  const out: number[][] = [];
  const a = Array.from({ length: n }, (_, i) => i);
  const heap = (k: number) => {
    if (k === 1) {
      out.push([...a]);
      return;
    }
    for (let i = 0; i < k; i++) {
      heap(k - 1);
      const j = k % 2 === 0 ? i : 0;
      [a[j], a[k - 1]] = [a[k - 1], a[j]];
    }
  };
  heap(n);
  return out;
};
const log2Fact = (n: number) => {
  let x = 0;
  for (let k = 2; k <= n; k++) x += Math.log2(k);
  return x;
};
const floorRows = FLOOR_NS.map((n) => {
  const perms = permutations(n);
  const stat = (id: Algorithm) => {
    let worst = 0;
    let sum = 0;
    for (const p of perms) {
      const c = count(id, p).comparisons;
      worst = Math.max(worst, c);
      sum += c;
    }
    return { worst, avg: sum / perms.length };
  };
  const fact = perms.length;
  const need = Math.ceil(log2Fact(n));
  const merge = stat("merge");
  const insertion = stat("insertion");
  if (merge.worst < need || insertion.worst < need) throw new Error(`a sort beat the n! counting bound at n = ${n}`);
  if (merge.avg < log2Fact(n) || insertion.avg < log2Fact(n)) throw new Error(`a sort's average beat log2(n!) at n = ${n}`);
  const sortedInsertion = count("insertion", Array.from({ length: n }, (_, i) => i)).comparisons;
  return { n, fact, need, merge, insertion, sortedInsertion };
});
const floorAt = (n: number) => floorRows.find((r) => r.n === n)!;
const FLOOR_BIG = [10, 20, 40, 100, 200, 400] as const;
const floorBig = FLOOR_BIG.map((n) => {
  const items = itemsFor(n, "random", SEED);
  const radix = count("radix", items);
  return { n, floor: Math.ceil(log2Fact(n)), merge: g("merge", "random", n).comparisons, insertion: g("insertion", "random", n).comparisons, radixCmp: radix.comparisons };
});
if (floorBig.some((r) => r.radixCmp !== 0)) throw new Error("radix sort compared two values");
write(
  "n-log-n-floor/n-log-n-floor.csv",
  csv([
    ["n", "orderings_n_factorial", "min_comparisons_ceil_log2_n_factorial", "merge_worst", "merge_average", "insertion_worst", "insertion_average", "insertion_on_sorted"],
    ...floorRows.map((r) => [r.n, r.fact, r.need, r.merge.worst, r.merge.avg.toFixed(3), r.insertion.worst, r.insertion.avg.toFixed(3), r.sortedInsertion]),
    [],
    ["n", "min_comparisons_ceil_log2_n_factorial", "merge_comparisons_random_list", "insertion_comparisons_random_list", "radix_comparisons", "replay_url_merge"],
    ...floorBig.map((r) => [r.n, r.floor, r.merge, r.insertion, r.radixCmp, SITE + runUrl("merge", "random", r.n)]),
  ])
);
const floorTable = floorRows
  .map(
    (r) =>
      `<tr><th scope="row">${r.n}</th><td>${fmt(r.fact)}</td><td><strong>${r.need}</strong></td><td>${r.merge.worst}</td><td>${r.merge.avg.toFixed(2)}</td><td>${r.insertion.worst}</td><td>${r.insertion.avg.toFixed(2)}</td></tr>`
  )
  .join("\n");
const floorBigTable = floorBig
  .map(
    (r) =>
      `<tr><th scope="row">${r.n}</th><td>${fmt(r.floor)}</td><td><a href="${runUrl("merge", "random", r.n)}">${fmt(r.merge)}</a></td><td>${fmt(r.insertion)}</td><td>${r.radixCmp}</td></tr>`
  )
  .join("\n");
const f9 = floorAt(9);
write(
  "n-log-n-floor/index.html",
  page({
    path: "n-log-n-floor",
    title: "Why no comparison sort can beat n log n, shown by counting every ordering",
    description: `A comparison sort must tell apart all n! orderings, and each comparison gives one yes-or-no answer, so it needs at least log₂(n!) comparisons. Checked against every ordering of up to 9 values.`,
    kicker: "Explainer · Lower bounds",
    h1: "Why no comparison sort can beat n log n, shown by counting every ordering",
    dek: "People ask what would have happened if nobody had found a sort faster than O(n²). The surprise is that the O(n log n) floor isn't a record nobody has beaten yet: it is a counting argument, and you can check it by running every ordering of a short list.",
    published: ["14 December 2026", "2026-12-14"],
    body: `
<aside class="key">
<p class="key-number">${f9.need} comparisons</p>
<p>Nine values can be in ${fmt(f9.fact)} different orders. A comparison has two answers, so to tell the orders apart a sort needs at least <strong>${f9.need}</strong> comparisons in its worst case. Merge sort's worst case, over all ${fmt(f9.fact)} orders, is <strong>${f9.merge.worst}</strong>. Insertion sort's is <strong>${f9.insertion.worst}</strong>.</p>
<p class="key-links"><a class="button" href="${raceUrl(["merge", "insertion"], "random", 40)}">Race merge and insertion sort</a><a class="button ghost" href="/data/n-log-n-floor/n-log-n-floor.csv" download>Download the counts (CSV)</a></p>
</aside>

<section>
<h2>1. The argument</h2>
<p>A <strong>comparison sort</strong> learns about the list only by asking "is this value bigger than that one?" It never looks inside the values. Suppose the list has n different values. They could be in any of <strong>n!</strong> orders (3 × 2 × 1 = 6 for three values), and the sort has to end up knowing which one it was, because each order needs a different rearrangement.</p>
<p>Each comparison has two possible answers. Draw the sort as a tree: every question is a fork, every ending is one ordering. A tree with k levels has at most 2<sup>k</sup> endings, and there must be at least n! of them, so 2<sup>k</sup> ≥ n!, which means <strong>k ≥ log₂(n!)</strong>. For some orders, the sort has to ask at least that many questions.</p>
<p>How big is log₂(n!)? It's log₂ 1 + log₂ 2 + … + log₂ n, and the biggest half of those terms are each at least log₂(n/2). So it's at least (n/2)·log₂(n/2): the same growth as n log n. That is the whole proof. Nobody has failed to find a faster comparison sort; none can exist.</p>
</section>

<section>
<h2>2. Checking it on every ordering</h2>
<p>For 3 to 9 values the build script ran the site's merge sort and insertion sort on <strong>every</strong> ordering and kept the largest and average number of comparisons. Neither can go below log₂(n!), and neither does.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Values (n)</th><th scope="col">Orderings (n!)</th><th scope="col">Fewest possible, worst case: ⌈log₂ n!⌉</th><th scope="col">Merge sort, worst</th><th scope="col">Merge sort, average</th><th scope="col">Insertion sort, worst</th><th scope="col">Insertion sort, average</th></tr></thead>
<tbody>
${floorTable}
</tbody></table></div>
<p class="scroll-hint">Comparisons, over every ordering of n different values. Swipe sideways to see all columns.</p>
<p>Merge sort stays within a comparison or two of the floor; insertion sort's worst case, n(n − 1)/2, runs away from it. Merge sort isn't exactly optimal at every size (the table shows it one or two comparisons over the floor), but it grows at the right rate.</p>
<p><strong>The floor is for the worst case and the average, not for every input.</strong> Insertion sort on a list that's already in order makes only ${f9.sortedInsertion} comparisons for nine values, far below ${f9.need}. It isn't breaking the rule: it gets lucky on that one ordering and pays for it on the others, which is why its worst case in the table is so high.</p>
</section>

<section>
<h2>3. Bigger lists</h2>
<p>Past 9 values there are too many orderings to try, so here are single random lists from the visualizer, next to the same floor.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Values (n)</th><th scope="col">Floor, ⌈log₂ n!⌉</th><th scope="col">Merge sort</th><th scope="col">Insertion sort</th><th scope="col">Radix sort</th></tr></thead>
<tbody>
${floorBigTable}
</tbody></table></div>
<p class="scroll-hint">Comparisons on one random list (seed ${SEED36}). Tap a merge sort count to replay it.</p>
<p>Merge sort sits just above the floor all the way up, while insertion sort's count races away from it. The last column is the one to look at: <strong>radix sort made no comparisons at all</strong>.</p>
</section>

<section>
<h2>4. Why radix sort isn't stopped by this</h2>
<p>The argument assumes the only way to learn about the list is to compare values. Radix sort doesn't: it reads the digits of each number and files it under that digit. One look at a digit has ten answers, not two, so the tree is wider and the counting argument gives no n log n floor. The price is the condition we started with: the keys have to be numbers (or strings) that can be split into digits. Its work is d·(n + b) for d digits in base b, so it grows only like n for numbers of a fixed length. For anything you can only compare, with no digits to read, the floor applies.</p>
</section>

<section>
<h2>5. So what if no O(n log n) sort had been found?</h2>
<p>The counting argument sets a floor: no comparison sort can do better than n log n. It doesn't promise the floor can be reached, and that part took inventing: merge sort, heap sort and quick sort (on average) show that it can. Take them away and the floor would still be there, but the best sort you had would sit above it. Other tools would suffer too, because they contain a sort. Insert n values one by one into a balanced search tree or a heap and read them back in order, and you have sorted them by comparing; so the n inserts together cost at least n log n, which is why a good tree or heap spends about log n per insert and not less.</p>
</section>

<section class="method">
<h2>How we counted</h2>
<ul>
<li>Comparisons are the compare steps of the generators that animate the visualizer (<code>mergeSort.ts</code>, <code>insertionSort.ts</code>), counted the same way as on the other data pages. Radix sort's count comes from its own generator and is 0 for every list in the table.</li>
<li>For 3 to 9 values every one of the n! orderings of distinct values was run (362,880 for nine). "Worst" is the largest count and "average" the mean.</li>
<li>⌈log₂ n!⌉ is the least integer k with 2<sup>k</sup> ≥ n!. The lists for 10 to 400 values come from the visualizer's own generator with seed ${SEED36}.</li>
</ul>
</section>`,
  })
);

// ---------- 10. Sorting by two columns (issue #87) ----------
// Sort by the secondary key first, then by the primary with a stable sort. The site's
// nine sorts run on records so the page can show which ones keep that order and which scramble it.
type Rec = { p: number; s: number };
const sortRecords = (id: Algorithm, recs: Rec[], key: (r: Rec) => number): Rec[] => {
  const out = [...recs];
  const keys = out.map(key);
  for (const step of sortAlgorithms[id](keys)) {
    if (step.type === "swap") {
      [keys[step.i], keys[step.j]] = [keys[step.j], keys[step.i]];
      [out[step.i], out[step.j]] = [out[step.j], out[step.i]];
    } else if (step.type === "move") {
      const [k] = keys.splice(step.from, 1);
      keys.splice(step.to, 0, k);
      const [r] = out.splice(step.from, 1);
      out.splice(step.to, 0, r);
    }
  }
  return out;
};
const makeRecs = (n: number, levels: number, seed: number): Rec[] => {
  const rnd = seededRandom(seed);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.map((s) => ({ p: 1 + Math.floor(rnd() * levels), s }));
};
const byBoth = (a: Rec, b: Rec) => a.p - b.p || a.s - b.s;
const twoPass = (id: Algorithm, recs: Rec[]) => sortRecords(id, sortRecords(id, recs, (r) => r.s), (r) => r.p);
const onePass = (id: Algorithm, recs: Rec[]) => sortRecords(id, recs, (r) => r.p * 1000 + r.s);
const isRight = (out: Rec[]) => out.every((r, k) => k === 0 || byBoth(out[k - 1], r) <= 0);
const STAB_TRIALS = 500;
const STAB_N = 40;
const STAB_LEVELS = 4;
const stabRows = ALGORITHMS.map((a) => {
  let right2 = 0;
  let right1 = 0;
  let broken = 0;
  let pairs = 0;
  for (let t = 0; t < STAB_TRIALS; t++) {
    const recs = makeRecs(STAB_N, STAB_LEVELS, SEED * 1000 + t);
    const two = twoPass(a.id, recs);
    if (isRight(two)) right2++;
    if (isRight(onePass(a.id, recs))) right1++;
    for (let k = 1; k < two.length; k++) if (two[k - 1].p === two[k].p) { pairs++; if (two[k - 1].s > two[k].s) broken++; }
  }
  return { ...a, right2, right1, broken, pairs };
});
const stableIds = new Set(sortingAlgorithms ? (Object.keys(sortingAlgorithms) as Algorithm[]).filter((id) => sortingAlgorithms[id].stable) : []);
for (const r of stabRows) {
  if (r.right1 !== STAB_TRIALS) throw new Error(`${r.id}: sorting once on both keys failed`);
  if (stableIds.has(r.id) && r.right2 !== STAB_TRIALS) throw new Error(`${r.id} is marked stable but scrambled equal keys`);
  if (!stableIds.has(r.id) && r.broken === 0) throw new Error(`${r.id} is marked unstable but never scrambled equal keys here`);
}
const stabExample = makeRecs(10, 3, SEED);
const group = (out: Rec[]) =>
  [1, 2, 3].map((p) => `<span class="grp"><strong>${p}</strong> → ${out.filter((r) => r.p === p).map((r) => r.s + 1).join(" ")}</span>`).join(" · ");
const exampleRows = ALGORITHMS.map((a) => {
  const out = twoPass(a.id, stabExample);
  return `<tr><th scope="row"><a href="/${a.slug}">${a.name}</a></th><td>${stableIds.has(a.id) ? "Yes" : "No"}</td><td style="text-align:left">${group(out)}</td><td>${isRight(out) ? "✓" : "✗"}</td></tr>`;
}).join("\n");
const stabTable = stabRows
  .map(
    (r) =>
      `<tr><th scope="row"><a href="/${r.slug}">${r.name}</a></th><td>${stableIds.has(r.id) ? "Yes" : "No"}</td><td>${r.right2} of ${STAB_TRIALS}</td><td>${fmt(r.broken)} of ${fmt(r.pairs)}</td><td>${r.right1} of ${STAB_TRIALS}</td></tr>`
  )
  .join("\n");
write(
  "sort-by-two-columns/sort-by-two-columns.csv",
  csv([
    ["algorithm", "stable_on_site", "two_pass_correct_of_500", "equal_priority_pairs_out_of_order", "equal_priority_pairs", "one_pass_combined_key_correct_of_500", "records_per_list", "priority_levels"],
    ...stabRows.map((r) => [r.id, stableIds.has(r.id) ? "yes" : "no", r.right2, r.broken, r.pairs, r.right1, STAB_N, STAB_LEVELS]),
  ])
);
write(
  "sort-by-two-columns/index.html",
  page({
    path: "sort-by-two-columns",
    title: "Sorting by two columns: which sorts keep the first order (stability, shown)",
    description: `Sort by the secondary key, then the primary: it only works if the sort is stable. Tried on 500 lists of ${STAB_N} records with all nine sorting algorithms: the stable ones got it right every time, the others never did.`,
    kicker: "Explainer · Stability",
    h1: "Sorting by two columns: which sorts keep the first order",
    dek: `"Stable" is a column in every sorting table and rarely explained. Here is what it does to a real task, sorting records by priority and then by creation time, run on all nine sorts.`,
    published: ["14 December 2026", "2026-12-14"],
    body: `
<aside class="key">
<p class="key-number">${stabRows.filter((r) => r.right2 === STAB_TRIALS).length} of 9</p>
<p>Sort ${STAB_N} tasks by creation time, then by priority, and only <strong>${stabRows.filter((r) => r.right2 === STAB_TRIALS).length}</strong> of the nine sorts end up with tasks in the right order inside each priority, on all ${STAB_TRIALS} lists tried. Sort once on both keys together and <strong>all nine</strong> get it right.</p>
<p class="key-links"><a class="button" href="${raceUrl(["merge", "quick"], "fewUnique", 40)}">Race a stable and an unstable sort on repeated values</a><a class="button ghost" href="/data/sort-by-two-columns/sort-by-two-columns.csv" download>Download the data (CSV)</a></p>
</aside>

<section>
<h2>1. The task</h2>
<p>You have a list of tasks, each with a <strong>priority</strong> (1 is most urgent) and a <strong>creation time</strong>. You want the most urgent first, and among tasks with the same priority, the oldest first. A common recipe is to sort by the secondary key first (creation time), then sort by the primary key (priority) and rely on the second sort not to disturb the order of tasks that tie on priority.</p>
<p>That reliance has a name. A sort is <strong>stable</strong> if records that compare equal come out in the order they went in. The priority sort treats two priority-2 tasks as equal, so a stable one leaves them in creation order, and an unstable one is free to swap them.</p>
</section>

<section>
<h2>2. One list, nine sorts</h2>
<p>Ten tasks, three priorities. The creation time is a number from 1 (oldest) to 10. Each row shows the list after sorting by creation time and then by priority, as the creation times inside each priority group. Correct means every group reads in rising order.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Sort</th><th scope="col">Stable?</th><th scope="col">Priority → creation times, in the order the sort left them</th><th scope="col">Right?</th></tr></thead>
<tbody>
${exampleRows}
</tbody></table></div>
<p class="scroll-hint">Swipe sideways to read each row.</p>
</section>

<section>
<h2>3. Five hundred lists</h2>
<p>One list could be luck, so the same test ran on ${STAB_TRIALS} random lists of ${STAB_N} tasks with ${STAB_LEVELS} priorities. The last column sorts <em>once</em>, by a single combined key (priority first, creation time second) instead of two passes.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>
<thead><tr><th scope="col">Sort</th><th scope="col">Stable?</th><th scope="col">Two passes: lists right</th><th scope="col">Two passes: same-priority neighbours out of order</th><th scope="col">One pass on both keys: lists right</th></tr></thead>
<tbody>
${stabTable}
</tbody></table></div>
<p class="scroll-hint">Swipe sideways to see all columns.</p>
<p>The split matches the Stable column on each algorithm's page exactly. What decides it is whether the sort ever moves a value past another one it ties with: selection sort swaps across the list, quick sort's partition swaps values over the pivot's side, heap sort's sift-down moves values far from where they were, and shell sort's gap sorts jump past equal values.</p>
</section>

<section>
<h2>4. What to do about it</h2>
<ul>
<li><strong>Sort once on both keys.</strong> It's the safer habit: it works with any sort, stable or not, and it doesn't rely on a promise that's easy to forget. In most languages that means a key that is a pair, like <code>(priority, created)</code>, or a comparison function that checks priority and then the creation time. The last column above is this.</li>
<li><strong>Know your library.</strong> Python's <code>sorted</code> and <code>list.sort</code> are stable (they use Timsort). JavaScript's <code>Array.prototype.sort</code> was only required to be stable from the 2019 edition of the language, so older engines could not be relied on. C++'s <code>std::sort</code> isn't stable; <code>std::stable_sort</code> is.</li>
<li><strong>Stable sorts are what lets a table's column headers stack.</strong> Clicking "Priority" after "Created" gives the combined order only if the table sorts stably, which is why spreadsheets and some table libraries use stable sorts for the interface.</li>
</ul>
</section>

<section class="method">
<h2>How we counted</h2>
<ul>
<li>Every sort is the generator that animates the visualizer. The records are sorted by feeding the key column to the generator and applying each swap and shift it yields to the records as well, so a record always travels with its key.</li>
<li>Creation times are unique; priorities repeat. The ${STAB_TRIALS} lists are seeded, so the page rebuilds to the same numbers. The 10-task list in section 2 uses seed ${SEED36}.</li>
<li>"Stable" is the flag the site's algorithm pages use; the build script fails if a sort marked stable scrambles a tie or one marked unstable never does.</li>
</ul>
</section>`,
  })
);

console.log(`wrote public/data (${csvRows.length - 1} runs; seed ${SEED36})`);
