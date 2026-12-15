import { localized } from "@/i18n";
import type { GapRule } from "./types";

/** In the order the picker lists them; "halving" is what shell sort has always done here. */
export const gapRules = ["halving", "knuth", "ciura"] as const satisfies readonly GapRule[];

const CIURA = [1, 4, 10, 23, 57, 132, 301, 701];

/** The gaps for `n` values, largest first, ending at 1. Every rule keeps its gaps below n so the first round compares something. */
export const gapsFor = (rule: GapRule, n: number): number[] => {
  const gaps: number[] = [];
  if (rule === "halving") {
    for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) gaps.push(gap);
  } else if (rule === "knuth") {
    // 1, 4, 13, 40 …: each is three times the one before, plus one.
    for (let gap = 1; gap < n; gap = gap * 3 + 1) gaps.unshift(gap);
  } else {
    // Ciura's hand-tuned gaps stop at 701; past that, grow by 2.25 as is usual.
    const all = [...CIURA];
    while (all[all.length - 1] * 2.25 < n) all.push(Math.floor(all[all.length - 1] * 2.25));
    for (const gap of all) if (gap < n) gaps.unshift(gap);
  }
  return gaps.length === 0 ? [] : gaps;
};

export const gapLabels = localized<Record<GapRule, { label: string; description: string }>>({
  en: {
    halving: { label: "Halving", description: "n/2, n/4 … 1: Shell's original. Simple, but its worst case is O(n²)." },
    knuth: { label: "Knuth", description: "1, 4, 13, 40 …: each gap is three times the last, plus one. O(n^1.5) worst case." },
    ciura: { label: "Ciura", description: "1, 4, 10, 23, 57, 132, 301, 701: hand-tuned, the best known in practice." },
  },
  es: {
    halving: { label: "Mitades", description: "n/2, n/4 … 1: la original de Shell. Simple, pero su peor caso es O(n²)." },
    knuth: { label: "Knuth", description: "1, 4, 13, 40 …: cada salto es el triple del anterior, más uno. Peor caso O(n^1.5)." },
    ciura: { label: "Ciura", description: "1, 4, 10, 23, 57, 132, 301, 701: afinada a mano, la mejor conocida en la práctica." },
  },
});
