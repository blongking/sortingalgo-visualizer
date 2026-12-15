import { pseudocode } from "./generators";
import { AlgorithmVisualizer } from "./AlgorithmVisualizer";
import { Complexity } from "./Complexity";
import { Legend, StatsInline } from "./RunInfo";
import { SortingSettings } from "./Settings";
import { algorithmGroups } from "./algorithmGroups";
import { inputOrders } from "./inputOrders";
import { raceDescription, sortingAlgorithms } from "./algorithms";
import { lazy } from "react";
import { localized } from "@/i18n";
import { selectFrame, useStore } from "@/store";
import type { Algorithm } from "./types";
import { narrate } from "./narrate";
import { SoundToggle } from "./SoundToggle";
import type { ModuleUI } from "@/modules/types";
import { ARRIVAL_SEARCH, firstViewVariant } from "./firstView";
import { loadPainter } from "./shapes";
import { shapeOf } from "./slice";

const text = localized({
  en: {
    title: "Sorting",
    bars: "bars",
    numbers: "numbers",
    wheel: "wheel",
    spiral: "spiral",
    dots: "dots",
    items: (n: number) => `${n} items`,
    newRun: "New array",
    always: (o: string) => `${o} always`,
    avgWorst: (avg: string, worst: string) => `${avg} avg · ${worst} worst`,
    tagline: "Same array, same clock",
    unit: { one: "operation", short: "ops" },
  },
  es: {
    title: "Ordenamiento",
    bars: "barras",
    numbers: "números",
    wheel: "rueda",
    spiral: "espiral",
    dots: "puntos",
    items: (n) => `${n} elementos`,
    newRun: "Nuevo arreglo",
    always: (o) => `${o} siempre`,
    // "prom. · peor" runs past the top bar at 1280px; the info popover has the full table.
    avgWorst: (avg, worst) => `${avg} · peor ${worst}`,
    tagline: "Mismo arreglo, mismo reloj",
    unit: { one: "operación", short: "ops" },
  },
});

/** Short enough for a field listing four racers on a phone. */
const shortName = (algorithm: Algorithm) =>
  sortingAlgorithms[algorithm].title.replace(/ Sort$/, "").replace("Cocktail Shaker", "Cocktail");

export const sortingUI: ModuleUI = {
  id: "sorting",
  title: text.title,

  Stage: AlgorithmVisualizer,
  Legend,
  Stats: StatsInline,
  Settings: SortingSettings,
  Facts: Complexity,

  settingsSummary: (s) => {
    const input = inputOrders[s.sorting.inputOrder].label;
    // Race lanes always draw bars, so the shape only matters in single view.
    const shape = s.sorting.show ? s.sorting.showShape : s.sorting.displayMode;
    const display = s.view === "race" ? "" : `, ${text[shape]}`;
    return { main: String(s.sorting.size), detail: input, mono: true, label: `${text.items(s.sorting.size)}, ${input}${display}` };
  },
  newRunLabel: text.newRun,

  algorithms: algorithmGroups.map((group) => ({
    label: group.label,
    hint: group.hint,
    items: group.algorithms.map((id) => ({ id, title: sortingAlgorithms[id].title, short: shortName(id) })),
  })),
  current: (s) => s.sorting.algorithm,
  pick: (id) => useStore.getState().pick("sorting", id as Algorithm),

  about: (s) => sortingAlgorithms[s.sorting.algorithm],
  summary: (s) => {
    const { average, worst } = sortingAlgorithms[s.sorting.algorithm].timeComplexity;
    return average === worst ? text.always(average) : text.avgWorst(average, worst);
  },
  race: {
    // The lanes load when a race first shows (App wraps the stage in Suspense), not with every page.
    Stage: lazy(() => import("./RaceLanes").then((m) => ({ default: m.RaceLanes }))),
    racers: (s) => s.sorting.racers,
    toggleRacer: (id) => useStore.getState().actions.sorting.toggleRacer(id as Algorithm),
    tagline: text.tagline,
    description: raceDescription,
    unit: text.unit,
  },

  code: {
    lines: (s) => pseudocode[s.sorting.algorithm],
    line: (s) => selectFrame(s).line,
    narrate: (s, index) => narrate(s.sorting.run, Math.min(index, s.sorting.run.length - 1), pseudocode[s.sorting.algorithm]),
  },

  show: {
    isOn: (s) => s.view === "single" && s.sorting.show,
    set: (on) => useStore.getState().actions.sorting.setShow(on),
    Toggle: SoundToggle,
  },

  // Loaded when the tour opens (src/components/Tour.tsx), not with the page.
  tour: () => import("./tour").then((m) => m.sortingTour),

  // Shapes other than bars load on demand (shapes.ts). A page whose first frame isn't bars (the
  // first-view test's wheel or spiral, which useArrival puts on stage, or a link's `mode=` or
  // `style=`) loads that shape before React starts, so its very first frame is drawn in it.
  preload: (s) => {
    if (s.view !== "single") return Promise.resolve();
    return loadPainter((!s.sorting.show && firstViewVariant(ARRIVAL_SEARCH)) || shapeOf(s.sorting));
  },
};
