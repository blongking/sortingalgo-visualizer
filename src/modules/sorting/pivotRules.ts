import { localized } from "@/i18n";
import type { PivotRule, SortOptions } from "./types";

/** In the order the picker lists them; "last" is what quick sort has always done here. */
export const pivotRules = ["last", "first", "middle", "median", "random"] as const satisfies readonly PivotRule[];

export const DEFAULT_PIVOT: PivotRule = "last";
export const DEFAULT_OPTIONS: SortOptions = { pivot: DEFAULT_PIVOT, earlyExit: true, gaps: "halving" };

export const pivotLabels = localized<Record<PivotRule, { label: string; description: string }>>({
  en: {
    last: { label: "Last value", description: "The classic textbook choice. Sorted or reversed input makes every split lopsided: the worst case." },
    first: { label: "First value", description: "Just as simple, and just as bad on sorted input." },
    middle: { label: "Middle value", description: "Sorted and reversed input split evenly, but a crafted array can still defeat it." },
    median: { label: "Median of three", description: "The median of the first, middle and last values: a common fix in real libraries." },
    random: { label: "Random value", description: "No fixed input is reliably bad for it. Here it is seeded from the array, so a link replays the same run." },
  },
  es: {
    last: { label: "Último valor", description: "La elección clásica de los libros. Con entrada ordenada o invertida cada partición queda desigual: el peor caso." },
    first: { label: "Primer valor", description: "Igual de simple, e igual de mala con entrada ordenada." },
    middle: { label: "Valor central", description: "La entrada ordenada o invertida se parte parejo, pero un arreglo hecho a propósito aún puede vencerla." },
    median: { label: "Mediana de tres", description: "La mediana del primer, el central y el último valor: una solución común en las bibliotecas reales." },
    random: { label: "Valor al azar", description: "Ninguna entrada fija es mala para ella de forma fiable. Aquí se siembra con el arreglo, así que un enlace repite la misma ejecución." },
  },
});
