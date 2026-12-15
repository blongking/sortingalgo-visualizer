import { useShallow } from "zustand/react/shallow";
import { sortingAlgorithms } from "./algorithms";
import { selectFrame, selectLastIndex, useStore } from "@/store";
import { cn } from "@/utils/cn";
import { count } from "@/utils/count";
import { localized } from "@/i18n";
import { shapeOf } from "./slice";

const text = localized({
  en: {
    legend: "Legend",
    comparing: "Comparing",
    finalPosition: "Final position",
    lowToHigh: "Low to high",
    raised: "Raised: comparing",
    clockwise: "Clockwise from the top: list order",
    comparisons: (n: number) => count(n, "comparison"),
    writes: (n: number) => count(n, "write"),
    swaps: (n: number) => count(n, "swap"),
    // The dock's one line of counters; the full words fit in English.
    short: null as null | { comparisons: (n: number) => string; writes: (n: number) => string; swaps: (n: number) => string },
  },
  es: {
    legend: "Leyenda",
    comparing: "Comparando",
    finalPosition: "Lugar final",
    lowToHigh: "De menor a mayor",
    raised: "Elevadas: comparando",
    clockwise: "En sentido horario desde arriba: orden de la lista",
    comparisons: (n) => count(n, "comparación", "comparaciones"),
    writes: (n) => count(n, "escritura"),
    swaps: (n) => count(n, "intercambio"),
    // "comparaciones · intercambios" doesn't fit beside the desktop dock's speed control.
    short: {
      comparisons: (n) => `${n.toLocaleString("es")} comp.`,
      writes: (n) => `${n.toLocaleString("es")} escr.`,
      swaps: (n) => `${n.toLocaleString("es")} interc.`,
    },
  },
});
const Swatch = ({ className, label }: { className: string; label: string }) => (
  <li className="flex items-center gap-2">
    <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0 rounded-full", className)} />
    {label}
  </li>
);

/** How a wheel or spiral lays out the list, which a first-time viewer can't tell from the picture. */
const Clockwise = () => (
  <li className="flex items-center gap-2">
    <span aria-hidden className="font-mono leading-none">↻</span>
    {text.clockwise}
  </li>
);

/**
 * The same note for phones, which have no legend: a line in the band a round shape always leaves clear at the top of
 * the stage (roundPainter.ts). It floats over the stage, so it never moves it, and it gives way to the finish summary.
 */
export const RoundHint = ({ className }: { className?: string }) => (
  <p className={cn("pointer-events-none flex items-center gap-2 text-xs text-foreground/80", className)}>
    <span aria-hidden className="font-mono leading-none">↻</span>
    {text.clockwise}
  </p>
);

/** What each bar color means. Yellow means something different per algorithm, so races leave it out. */
export const Legend = ({ className }: { className?: string }) => {
  const tempLabel = useStore((s) =>
    s.view === "race" ? undefined : sortingAlgorithms[s.sorting.algorithm].tempLabel
  );
  // Race lanes always use state colours.
  const rainbow = useStore((s) => s.view === "single" && (s.sorting.show ? s.sorting.showPalette : s.sorting.palette) === "rainbow");
  // Round shapes run the list clockwise from twelve o'clock (roundPainter.ts); bars, numbers and dots read left to right.
  const round = useStore((s) => s.view === "single" && ["wheel", "spiral"].includes(shapeOf(s.sorting)));
  if (rainbow) {
    return (
      <ul aria-label={text.legend} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground md:text-sm", className)}>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-2.5 w-8 shrink-0 rounded-full bg-linear-to-r from-rainbow-1 via-rainbow-3 to-rainbow-6" />
          {text.lowToHigh}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-outline" />
          {text.raised}
        </li>
        {round && <Clockwise />}
      </ul>
    );
  }
  return (
    <ul
      aria-label={text.legend}
      className={cn(
        "flex text-xs text-foreground md:text-sm",
        "flex-wrap items-center gap-x-4 gap-y-1",
        className
      )}
    >
      <Swatch className="bg-secondary" label={text.comparing} />
      {tempLabel && <Swatch className="bg-tertiary" label={tempLabel} />}
      <Swatch className="bg-primary" label={text.finalPosition} />
      {round && <Clockwise />}
    </ul>
  );
};

// Re-renders on every frame, so these stay small.
const useStats = () =>
  useStore(
    useShallow((s) => ({
      stats: selectFrame(s).stats,
      step: s.frameIndex,
      lastIndex: selectLastIndex(s),
      countsWrites: sortingAlgorithms[s.sorting.algorithm].countsWrites,
    }))
  );

/** Counters on one line, for narrow layouts. */
export const StatsInline = ({ className }: { className?: string }) => {
  const { stats, countsWrites } = useStats();
  const full = `${text.comparisons(stats.comparisons)} · ${countsWrites ? text.writes(stats.writes) : text.swaps(stats.swaps)}`;
  if (!text.short) {
    return (
      <p className={cn("whitespace-nowrap font-mono text-xs text-foreground/80", className)}>
        {text.comparisons(stats.comparisons)} ·{" "}
        {countsWrites ? text.writes(stats.writes) : text.swaps(stats.swaps)}
      </p>
    );
  }
  const { comparisons, writes, swaps } = text.short;
  return (
    <p title={full} className={cn("whitespace-nowrap font-mono text-xs text-foreground/80", className)}>
      <span aria-hidden>
        {comparisons(stats.comparisons)} · {countsWrites ? writes(stats.writes) : swaps(stats.swaps)}
      </span>
      <span className="sr-only">{full}</span>
    </p>
  );
};
