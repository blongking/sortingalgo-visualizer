import { localized } from "@/i18n";
import type { Algorithm } from "./types";

const labels = localized({
  en: { simple: "Simple", between: "In between", fast: "Fast", noComparisons: "No comparisons", gaps: "gap-based" },
  es: { simple: "Simples", between: "Intermedios", fast: "Rápidos", noComparisons: "Sin comparaciones", gaps: "por saltos" },
});

/** Algorithms grouped by how they scale, which is the first thing to learn about them. */
export const algorithmGroups: { label: string; hint: string; algorithms: Algorithm[] }[] = [
  { label: labels.simple, hint: "O(n²)", algorithms: ["selection", "insertion", "bubble", "cocktail"] },
  // Shell Sort's worst case is O(n²), so it doesn't belong with the n log n sorts, but it runs far faster than
  // the simple ones in practice.
  { label: labels.between, hint: labels.gaps, algorithms: ["shell"] },
  { label: labels.fast, hint: "O(n log n)", algorithms: ["quick", "merge", "heap"] },
  { label: labels.noComparisons, hint: "O(d·(n+b))", algorithms: ["radix"] },
];
