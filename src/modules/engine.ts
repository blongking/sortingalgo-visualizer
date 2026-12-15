import type { Question } from "@/game";
import { hasStart, modulePages, moduleRoute, type ModuleId, type Route } from "@/routes";
import type { StoreState, View } from "@/store";
import { speedFor } from "@/utils/speed";
import type { graphsSlice } from "./graphs/slice";
import type { BoundSlice, ModuleSlice, SliceContext } from "./slice";
import { sortingSlice } from "./sorting/slice";
import type { structuresSlice } from "./structures/slice";

/** Every module's slice, by id: the one place a module is registered with the store. */
type Slices = {
  sorting: typeof sortingSlice;
  graphs: typeof graphsSlice;
  structures: typeof structuresSlice;
};

/**
 * The /learn modules' slices load on demand (one loader per module but sorting, so a module without
 * a slice fails the typecheck here), so a sorting page never downloads them (Phase 2 code
 * splitting). Sorting is the site and ships with the app.
 */
const loaders: { [M in Exclude<ModuleId, "sorting">]: () => Promise<Slices[M]> } = {
  graphs: () => import("./graphs/slice").then((m) => m.graphsSlice),
  structures: () => import("./structures/slice").then((m) => m.structuresSlice),
};

/**
 * The slices loaded so far, by id. The store holds each loaded slice's state under its id and binds
 * its actions. A module is loaded before the store first shows it: the store loads the page's own
 * module before it opens (src/store.ts), and navigate() loads a module before switching to it
 * (src/urlSync.ts). So code that reaches a slice, its state or its engine for the module on stage
 * always finds it; only code that loops over every module needs `isLoaded`.
 */
export const slices = { sorting: sortingSlice } as Slices;

/** Whether a module's slice has loaded (and the store can hold its state). */
export const isLoaded = (module: ModuleId) => module in slices;

const pending: Partial<Record<ModuleId, Promise<void>>> = {};

/** Loads a module's slice and its engine, once. */
export const loadSlice = (module: ModuleId): Promise<void> => {
  if (module === "sorting" || isLoaded(module)) return Promise.resolve();
  return (pending[module] ??= loaders[module]().then(
    (slice) => {
      (slices as Record<ModuleId, unknown>)[module] = slice;
      engines[module] = engineOf(module);
    },
    (error: unknown) => {
      // A failed download (offline, a stale deploy) is tried again the next time it's asked for.
      delete pending[module];
      throw error;
    },
  ));
};

/** Each module's state, under its id. */
export type SliceStates = { [M in ModuleId]: ReturnType<(typeof slices)[M]["hydrate"]> };
/** Each module's actions, bound by the store: `s.actions.fourier.setCircles(25)`. */
export type SliceActions = { [M in ModuleId]: BoundSlice<(typeof slices)[M]> };
/** A module's part of the link, as its slice reads it (see ./slice.ts Link). */
export type SliceLink<M extends ModuleId> = Parameters<(typeof slices)[M]["hydrate"]>[0];
/** The algorithms a module can put on stage (in backtracking, the problems). */
export type SliceAlgorithm<M extends ModuleId> = ReturnType<(typeof slices)[M]["current"]>;

/** What a module's slice reads from the shared store: its own view is single while it's off stage. */
export const contextFor = (s: StoreState, module: ModuleId): SliceContext => ({
  view: s.module === module ? s.view : "single",
  isModuleStart: s.isModuleStart,
  speedPreset: s.speedPreset,
  isMobile: s.isMobile,
  isPortrait: s.isPortrait,
});

/**
 * The page a module is on, the same way for every module: its race (if it has
 * one), its start page, or `algorithm`'s page.
 */
export const routeIn = (module: ModuleId, algorithm: string, ctx: SliceContext): Route => {
  if (ctx.view === "race" && modulePages[module].race) return moduleRoute(module, "race");
  // A module without a start page of its own (the /learn concept pages) is always on an algorithm page.
  return ctx.isModuleStart && hasStart(module) ? moduleRoute(module, "start") : moduleRoute(module, "algorithm", algorithm);
};

/**
 * What playback needs from a module, without React: how long a run is and
 * how its steps are paced. Read by the store and the playback loop.
 */
export type ModuleEngine = {
  /** The last playback position: a frame index in single view, the race clock in race view. */
  lastIndex: (s: StoreState, view: View) => number;
  /** Share of a beat the step into frame `index` takes in single view (races tick evenly). */
  stepWeight: (s: StoreState, index: number) => number;
  /** How many seconds a run in `view` should take at most at 1× (see autoSpeed in utils/speed). */
  pace: (view: View) => number;
  /** The algorithm on stage in this module (in backtracking, the problem), on stage or not. */
  current: (s: StoreState) => string;
  /** The page the store is on, within this module. */
  route: (s: StoreState) => Route;
  /** The query string that reproduces the run (array, grid, racers, speed). */
  search: (s: StoreState) => string;
  /** Guess mode: the questions for the run on stage, in frame order. Without it, the module has no guess mode. */
  game?: (s: StoreState) => Question[];
  /** Why guess mode can't play the run on stage, shown on its toggle; null when it can. */
  gameUnavailable?: (s: StoreState) => string | null;
};

/** A slice's engine, read from the whole store. */
const engineOf = (module: ModuleId): ModuleEngine => {
  // Each slice's types hold where it's declared; here they're read through one shape.
  const slice = slices[module] as unknown as ModuleSlice<object, string, object, never>;
  const { engine } = slice;
  const read = (s: StoreState) => s[module] as object;
  const { game, gameUnavailable } = engine;
  return {
    lastIndex: (s, view) => engine.lastIndex(read(s), view),
    stepWeight: (s, index) => engine.stepWeight(read(s), index),
    pace: engine.pace,
    current: (s) => slice.current(read(s)),
    route: (s) => routeIn(module, slice.current(read(s)), contextFor(s, module)),
    search: (s) => engine.search(read(s), contextFor(s, module)),
    ...(game && { game: (s: StoreState) => game(read(s)) }),
    ...(gameUnavailable && { gameUnavailable: (s: StoreState) => gameUnavailable(read(s)) }),
  };
};

/** Each loaded module's engine (see `slices`). */
export const engines = { sorting: engineOf("sorting") } as Record<ModuleId, ModuleEngine>;

/**
 * The speed playback runs at: the chosen preset, as a multiple of the pace of the
 * run on stage. Worked out from the state, so it follows every new run by itself.
 */
export const selectSpeed = (s: StoreState) => {
  const engine = engines[s.module];
  return speedFor(s.speedPreset, engine.lastIndex(s, s.view), engine.pace(s.view));
};
