import { SORT_ALGORITHMS } from "./generators";
import { displayModes, palettes, showShapes } from "./displayModes";
import { inputOrders } from "./inputOrders";
import { sizes } from "./sizesMap";
import { pivotRules } from "./pivotRules";
import { gapRules } from "./shellGaps";
import type { Algorithm, DisplayMode, InputOrder, Palette, GapRule, PivotRule, ShowShape, Size } from "./types";
import { isOneOf, readRacers, speedParam, toQuery, type LinkCodec } from "@/modules/link";

/** A sorting run as a link carries it. With the seed, a link reproduces the exact same array. */
export type SortingLink = {
  size?: Size;
  inputOrder?: InputOrder;
  displayMode?: DisplayMode;
  /** The run opens in Show (`view=show`). */
  show?: boolean;
  /** Show's shape (`style=`). */
  showShape?: ShowShape;
  /** The colours of the view the link opens in (`palette=`). */
  palette?: Palette;
  seed?: number;
  /** Quick sort's pivot rule (`pivot=`); left out for the default, the last value. */
  pivot?: PivotRule;
  /** Bubble sort's early exit (`early=off`); left out for the default, on. */
  earlyExit?: boolean;
  /** Shell sort's gap sequence (`gaps=`); left out for the default, halving. */
  gaps?: GapRule;
  /** Who races on the array, in the picker's order. */
  racers?: Algorithm[];
};

export const sortingLink: LinkCodec<SortingLink> = {
  read: (params: URLSearchParams): SortingLink => {
    const link: SortingLink = {};
    const size = Number(params.get("size"));
    if (isOneOf(sizes, size)) link.size = size;
    const inputOrder = params.get("input");
    if (isOneOf(Object.keys(inputOrders) as InputOrder[], inputOrder)) link.inputOrder = inputOrder;
    const displayMode = params.get("mode");
    if (isOneOf(displayModes, displayMode)) link.displayMode = displayMode;
    if (params.get("view") === "show") link.show = true;
    const showShape = params.get("style");
    if (isOneOf(showShapes, showShape)) link.showShape = showShape;
    const palette = params.get("palette");
    if (isOneOf(palettes, palette)) link.palette = palette;
    const seed = parseInt(params.get("seed") ?? "", 36);
    if (Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32) link.seed = seed;
    const pivot = params.get("pivot");
    if (isOneOf(pivotRules, pivot)) link.pivot = pivot;
    const gaps = params.get("gaps");
    if (isOneOf(gapRules, gaps)) link.gaps = gaps;
    if (params.get("early") === "off") link.earlyExit = false;
    const racers = readRacers(params, SORT_ALGORITHMS);
    if (racers) link.racers = racers;
    return link;
  },
  write: (link, speed) =>
    toQuery({
      size: link.size?.toString(),
      input: link.inputOrder,
      mode: link.displayMode,
      view: link.show ? "show" : undefined,
      style: link.showShape,
      palette: link.palette,
      ...speedParam(speed),
      seed: link.seed?.toString(36),
      pivot: link.pivot,
      gaps: link.gaps,
      early: link.earlyExit === false ? "off" : undefined,
      race: link.racers?.join(","),
    }),
};
