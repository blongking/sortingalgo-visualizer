import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import upstream from "./fixtures/upstream-prose.json";

/**
 * The page prose must be our own writing, not the upstream project's: search engines treat copied text as
 * duplicate content. The fixture holds the upstream prose (every long string in these files at the fork),
 * and no current string may share more than 30% of its three-word runs with it.
 */
const FILES = [
  "src/modules/sorting/algorithms.ts",
  "src/modules/sorting/articles.tsx",
  "src/modules/sorting/manifest.ts",
  "src/modules/sorting/inputOrders.ts",
  "src/modules/structures/algorithms.ts",
  "src/modules/structures/articles.tsx",
  "src/modules/structures/manifest.ts",
  "src/modules/graphs/algorithms.ts",
  "src/modules/graphs/articles.tsx",
  "src/modules/graphs/manifest.ts",
  "src/components/About.tsx",
];
const LIMIT = 0.3;

const STRING = /(["`])((?:(?!\1)[^\\\n]|\\.){60,})\1/g;
/** Long string literals that read as sentences: not paths, URLs or Tailwind class lists. */
const prose = (source: string) =>
  [...source.matchAll(STRING)]
    .map((m) => m[2])
    .filter((s) => /\s\S+\s\S+\s/.test(s) && !/^[./@]|className|https?:|hover:|tap-target/.test(s));

/**
 * Names of things, which any text about them has to use: each counts as one word, so that saying
 * "binary search tree" is not counted as copying three words.
 */
const TERMS = [
  "binary search tree",
  "self-balancing",
  "minimum spanning tree",
  "topological sort",
  "árbol binario de búsqueda",
  "árbol de expansión mínima",
  "orden topológico",
  "montículo mínimo",
  "montículo binario",
  "algoritmos de ordenamiento",
  "algoritmo de kruskal",
  "árbol avl",
  "avl tree",
  "sorting algorithms",
  "paso a paso",
  "step by step",
];

const words = (s: string) =>
  TERMS.reduce((t, term) => t.split(term).join(term.replace(/[\s-]+/g, "_")), s.toLowerCase())
    .replace(/\$\{[^}]*\}/g, " ")
    .split(/[^\p{L}\p{N}²_]+/u)
    .filter(Boolean);
const trigrams = (s: string) => {
  const w = words(s);
  return new Set(w.slice(2).map((_, i) => `${w[i]} ${w[i + 1]} ${w[i + 2]}`));
};

const seen = new Set((upstream as string[]).flatMap((s) => [...trigrams(s)]));
/** The share of a string's three-word runs that also appear somewhere in the upstream prose. */
const overlap = (s: string) => {
  const grams = [...trigrams(s)];
  return grams.length === 0 ? 0 : grams.filter((g) => seen.has(g)).length / grams.length;
};

describe("page prose is original", () => {
  it("measures copied text as copied", () => {
    expect(overlap((upstream as string[])[0])).toBe(1);
    expect(overlap("A heap keeps the largest value on top, ready to be taken off.")).toBeLessThan(LIMIT);
  });

  for (const file of FILES) {
    it(`${file} shares at most ${LIMIT * 100}% with the upstream text`, () => {
      const copied = prose(readFileSync(file, "utf8"))
        .map((s) => ({ s: s.slice(0, 80), share: Math.round(overlap(s) * 100) }))
        .filter(({ share }) => share > LIMIT * 100);
      expect(copied).toEqual([]);
    });
  }
});
