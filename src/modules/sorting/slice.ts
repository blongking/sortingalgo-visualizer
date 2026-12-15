import type { View } from "@/appStore";
import { SORT_ALGORITHMS } from "./generators";
import type { Timeline, StepKind } from "./timeline";
import { runFor } from "./runs";
import { sizes, sizesFor } from "./sizesMap";
import { questionsOf } from "@/game";
import { sortQuestions } from "./questions";
import { localized } from "@/i18n";
import { DEFAULT_OPTIONS } from "./pivotRules";
import type { Algorithm, DisplayMode, InputOrder, Palette, GapRule, PivotRule, Shape, ShowShape, Size, SortOptions } from "./types";
import { sortingLink, type SortingLink } from "./link";
import { generateItems } from "./generateItems";
import { newSeed, seededRandom } from "@/utils/random";
import { defineModule, toggleRacer, withRacer, type SliceContext } from "@/modules/slice";

/** What a run takes besides its algorithm and array. */
const optionsOf = (s: Pick<SortingState, "pivot" | "earlyExit" | "gaps">): SortOptions => ({ pivot: s.pivot, earlyExit: s.earlyExit, gaps: s.gaps });

export type SortingState = {
  algorithm: Algorithm;
  /** How many items the array has. */
  size: number;
  displayMode: DisplayMode;
  /** Show: the same run drawn for the eye (a shape, colour by value), without captions or guess mode. */
  show: boolean;
  /** How Show draws the array. */
  showShape: ShowShape;
  /** Visualize's colours: a rainbow by value by default, state colours on request. */
  palette: Palette;
  /** Show's colours: a rainbow by value by default. */
  showPalette: Palette;
  /** How the generated array starts out (random, reversed...). */
  inputOrder: InputOrder;
  /** Quick sort's pivot rule. Only quick sort's run reads it, but the choice survives a trip to another algorithm. */
  pivot: PivotRule;
  /** Bubble sort stops after a pass with no swaps. Like the pivot, only its own algorithm reads it. */
  earlyExit: boolean;
  /** Shell sort's gap sequence, read only by shell sort. */
  gaps: GapRule;
  /** Seeds the current array, so a link can reproduce it exactly. */
  seed: number;
  /** The whole run, precomputed. Frame 0 is the unsorted array. */
  run: Timeline;
  /** Algorithms racing on the array, in the sidebar's order. */
  racers: Algorithm[];
  /** One run per racer, on the same array as `run`. Empty outside race view. */
  raceRuns: Timeline[];
  /** Bumped on every new array so bars remount instead of animating. */
  inputId: number;
};

/**
 * Share of a full step each kind of step takes during playback. Moves get the
 * full beat, comparisons a shorter one, and steps that only move the
 * pseudocode line pass instantly, so the rhythm reads "look, move" instead of
 * an even tick with pauses where nothing happens.
 */
const STEP_WEIGHT: Record<StepKind, number> = {
  swap: 1,
  move: 1,
  finish: 1,
  compare: 0.6,
  highlight: 0.5,
  done: 0.4,
  line: 0,
};

// In sidebar order, like any selection the user makes.
const DEFAULT_RACERS: Algorithm[] = ["insertion", "bubble", "quick", "merge"];

const itemsFor = (size: number, order: InputOrder, seed: number) => generateItems(size, order, seededRandom(seed));

const raceRunsFor = (view: View, racers: Algorithm[], items: readonly number[]) =>
  view === "race" ? racers.map((a) => runFor(a, items)) : [];

/** What the stage draws: Show's shape, or Visualize's display mode. */
export const shapeOf = (s: Pick<SortingState, "show" | "showShape" | "displayMode">): Shape =>
  s.show ? s.showShape : s.displayMode;

/** The colours on stage: each view keeps its own choice. */
export const paletteOf = (s: Pick<SortingState, "show" | "palette" | "showPalette">): Palette =>
  s.show ? s.showPalette : s.palette;

/** The biggest size on offer (see sizesFor). */
const maxSizeFor = (shape: Shape, isMobile: boolean) => {
  const offered = sizesFor(shape, isMobile);
  return offered[offered.length - 1];
};

/** A new array of `size` items in the slice's order, and every run on it. */
const fresh = (s: SortingState, ctx: SliceContext, size: number, inputOrder = s.inputOrder) => {
  const seed = newSeed();
  const items = itemsFor(size, inputOrder, seed);
  return {
    size,
    inputOrder,
    seed,
    inputId: s.inputId + 1,
    run: runFor(s.algorithm, items, optionsOf(s)),
    raceRuns: raceRunsFor(ctx.view, s.racers, items),
  };
};

/** Sorting plays guess mode with this many items at most. */
export const SORT_GUESS_MAX_SIZE = 20;

/**
 * The sizes Guess plays with in sorting, in words ("10 or 20"); the tour says them too.
 * Bigger arrays have bars too thin to follow and too many moments to stop at.
 */
const guessText = localized({
  en: { or: " or ", unavailable: (sizes: string) => `Guess works with ${sizes} items`, notInShow: "Guess works in Visualize", needsRow: "Guess works with bars or numbers" },
  es: { or: " o ", unavailable: (sizes) => `Adivina funciona con ${sizes} elementos`, notInShow: "Adivina funciona en Solo", needsRow: "Adivina funciona con barras o números" },
});
export const sortGuessSizes = sizes.filter((size) => size <= SORT_GUESS_MAX_SIZE).join(guessText.or);
const guessUnavailable = (s: SortingState) =>
  s.show
    ? guessText.notInShow
    : // Guess names values on bars and tiles; round shapes and dots don't label them.
      s.displayMode === "wheel" || s.displayMode === "spiral" || s.displayMode === "dots"
      ? guessText.needsRow
      : s.size <= SORT_GUESS_MAX_SIZE
        ? null
        : guessText.unavailable(sortGuessSizes);

export const sortingSlice = defineModule<SortingState, Algorithm, SortingLink>()({
  // Only e2e asks for these (src/utils/stepSentences.ts), so they load on demand, never with the app.
  sentences: () => import("./sentences").then((m) => m.sentences()),
  // The first module's key, from before every module had a tour.
  tourKey: "tour-done",

  link: sortingLink,
  hydrate: (link, ctx) => {
    const displayMode = link.params.displayMode ?? "bars";
    // Race lanes draw plain bars: a Show link opened in race view is just a race.
    const show = (link.params.show ?? false) && ctx.view !== "race";
    const showShape = link.params.showShape ?? "wheel";
    const palette = (!show && link.params.palette) || "rainbow";
    const showPalette = (show && link.params.palette) || "rainbow";
    const shape = shapeOf({ show, showShape, displayMode });
    const size = Math.min(link.params.size ?? (ctx.isMobile ? 20 : show ? 100 : 40), maxSizeFor(shape, ctx.isMobile));
    const inputOrder = link.params.inputOrder ?? "random";
    const seed = link.params.seed ?? newSeed();
    const options: SortOptions = { pivot: link.params.pivot ?? DEFAULT_OPTIONS.pivot, earlyExit: link.params.earlyExit ?? DEFAULT_OPTIONS.earlyExit, gaps: link.params.gaps ?? DEFAULT_OPTIONS.gaps };
    const algorithm = link.algorithm ?? "selection";
    const racers = link.params.racers ?? DEFAULT_RACERS;
    const items = itemsFor(size, inputOrder, seed);
    return {
      algorithm,
      size,
      displayMode,
      show,
      showShape,
      palette,
      showPalette,
      inputOrder,
      seed,
      ...options,
      run: runFor(algorithm, items, options),
      racers,
      raceRuns: raceRunsFor(ctx.view, racers, items),
      inputId: 0,
    };
  },

  current: (s) => s.algorithm,

  // Keeps the same array so algorithms can be compared on identical data.
  pick: (s, _, algorithm) => ({ algorithm, run: runFor(algorithm, s.run.values, optionsOf(s)) }),

  actions: {
    setSize: (s, ctx, size: number) => fresh(s, ctx, size),
    setInputOrder: (s, ctx, inputOrder: InputOrder) => fresh(s, ctx, s.size, inputOrder),
    // The same array, sorted again with the new rule, so the two runs can be compared.
    setPivot: (s, _, pivot: PivotRule) => (pivot === s.pivot ? null : { pivot, run: runFor(s.algorithm, s.run.values, { ...optionsOf(s), pivot }) }),
    setGaps: (s, _, gaps: GapRule) => (gaps === s.gaps ? null : { gaps, run: runFor(s.algorithm, s.run.values, { ...optionsOf(s), gaps }) }),
    setEarlyExit: (s, _, earlyExit: boolean) => (earlyExit === s.earlyExit ? null : { earlyExit, run: runFor(s.algorithm, s.run.values, { ...optionsOf(s), earlyExit }) }),
    toggleRacer: (s, ctx, racer: Algorithm) => {
      const racers = toggleRacer(SORT_ALGORITHMS, s.racers, racer);
      return racers && { racers, raceRuns: raceRunsFor(ctx.view, racers, s.run.values) };
    },
  },

  settings: {
    setDisplayMode: (_s: SortingState, _: SliceContext, displayMode: DisplayMode) => ({ displayMode }),
    setShow: (_s: SortingState, _: SliceContext, show: boolean) => ({ show }),
    setShowShape: (_s: SortingState, _: SliceContext, showShape: ShowShape) => ({ showShape }),
    /** Sets the palette of the view on stage. */
    setPalette: (s: SortingState, _: SliceContext, palette: Palette) => (s.show ? { showPalette: palette } : { palette }),
  },

  addRacer: (s, racer) => ({ racers: withRacer(SORT_ALGORITHMS, s.racers, racer) }),

  forView: (s, ctx) => ({ raceRuns: raceRunsFor(ctx.view, s.racers, s.run.values) }),

  // Big arrays' runs are recorded in a worker (./runs.ts): once they're all there, they take the
  // pending runs' places, unless a newer run has replaced them in the meantime.
  settle: (s) => {
    const pending = [s.run, ...s.raceRuns].filter((run) => run.ready);
    if (pending.length === 0) return null;
    return Promise.all(pending.map((run) => run.ready!.then((whole) => [run, whole] as const))).then((pairs) => {
      const whole = new Map<Timeline, Timeline>(pairs);
      return (now: SortingState) => {
        const run = whole.get(now.run) ?? now.run;
        const raceRuns = now.raceRuns.map((r) => whole.get(r) ?? r);
        const changed = run !== now.run || raceRuns.some((r, i) => r !== now.raceRuns[i]);
        return changed ? { run, raceRuns } : null;
      };
    });
  },

  // Shrinks the array if the screen or the display mode got too small for it (e.g. rotating a tablet).
  fit: (s, ctx) => {
    const maxSize = maxSizeFor(shapeOf(s), ctx.isMobile);
    return s.size > maxSize ? fresh(s, ctx, maxSize) : null;
  },

  newInput: (s, ctx) => fresh(s, ctx, s.size),

  engine: {
    lastIndex: (s, view) => (view === "race" ? Math.max(0, ...s.raceRuns.map((t) => t.totalOps)) : s.run.length - 1),
    stepWeight: (s, index) => STEP_WEIGHT[s.run.kindAt(index) ?? "finish"],
    pace: (view) => (view === "race" ? 30 : 240),
    search: (s, ctx) =>
      sortingLink.write(
        // The slice only ever holds sizes from the sizes list.
        {
          size: s.size as Size,
          inputOrder: s.inputOrder,
          displayMode: s.displayMode,
          seed: s.seed,
          racers: s.racers,
          ...(s.algorithm === "quick" && s.pivot !== DEFAULT_OPTIONS.pivot && { pivot: s.pivot }),
          ...(s.algorithm === "shell" && s.gaps !== DEFAULT_OPTIONS.gaps && { gaps: s.gaps }),
          ...(s.algorithm === "bubble" && s.earlyExit !== DEFAULT_OPTIONS.earlyExit && { earlyExit: s.earlyExit }),
          // Show and its look only matter outside race view, and only the non-default ones go in the link.
          ...(ctx.view !== "race" && s.show && { show: true, showShape: s.showShape }),
          ...(ctx.view !== "race" && paletteOf(s) !== "rainbow" && { palette: paletteOf(s) }),
        },
        ctx.speedPreset,
      ),
    game: (s) => (guessUnavailable(s) ? [] : questionsOf(s.run, (run) => sortQuestions(run, s.algorithm))),
    gameUnavailable: guessUnavailable,
  },
});
