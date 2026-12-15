// What every shape's drawing code shares: the renderer's state as a shape sees it (PaintView), and the
// helpers more than one shape uses. The renderer (barsRenderer.ts) animates; a ShapePainter draws.
// Each shape other than bars is its own chunk, loaded when it's first shown (shapes.ts).
import type { Frame, Palette, Shape } from "./types";
import { hexToRgb, type CanvasColors, type RGB } from "@/canvas/theme";
import { rainbowRamp, rainbowStops } from "@/canvas/rainbow";

export type RenderInput = {
  frame: Frame;
  /** Value of each item, by id. */
  values: readonly number[];
  /** Bars, numbers or dots in a row, or round shapes: a wheel of wedges or a spiral of dots. */
  mode: Shape;
  /** State colours (the default), or a rainbow by value; state then shows as lift, outlines and dimming. */
  palette?: Palette;
  /** A soft light under the shape (Show). */
  glow?: boolean;
  /** Seconds a move should take. 0 snaps. */
  moveDuration: number;
  /** The run just finished; plays the verification sweep once. */
  celebrate: boolean;
  /** Changes when a new array is generated; bars are rebuilt instead of animated. */
  runId: number;
  /** Label compared bars with their values and the pivot by name, when bars are wide enough. */
  annotate?: boolean;
  /** Items labelled with their values whatever they're doing (guess mode's question names them). */
  labels?: readonly number[];
  /** Every bar shows its value (guess mode: a question is answered by comparing values). */
  labelAll?: boolean;
};

export type Spring = { value: number; velocity: number };
export const spring = (value: number): Spring => ({ value, velocity: 0 });

export type ItemState = {
  /** Horizontal position, in slots (0 = first position). */
  x: number;
  /** The current move: from `fromX` to `targetX`, starting at `moveStart` (renderer clock). */
  fromX: number;
  targetX: number;
  moveStart: number;
  moveDuration: number;
  /** Arc height in px for the current move; 0 for a straight slide. */
  hopHeight: number;
  /** Current arc offset in px, derived from the move's progress. */
  arc: number;
  lift: Spring;
  alpha: Spring;
  color: [Spring, Spring, Spring];
  /** 0 → 1 when a new array appears. */
  grow: Spring;
  growDelay: number;
};

export const paletteFor = (colors: CanvasColors) => ({
  base: hexToRgb(colors.bar),
  active: hexToRgb(colors.secondary),
  temp: hexToRgb(colors.tertiary),
  done: hexToRgb(colors.primary),
  dim: hexToRgb(colors.dim),
  background: hexToRgb(colors.background),
  foreground: hexToRgb(colors.foreground),
  rainbow: rainbowRamp(rainbowStops(colors)),
});

/** The renderer's state, as the drawing code of a shape reads it. */
export type PaintView = {
  readonly ctx: CanvasRenderingContext2D;
  /** CSS pixels. */
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
  /** By item id. */
  readonly items: readonly ItemState[];
  readonly maxValue: number;
  readonly colors: CanvasColors;
  readonly palette: ReturnType<typeof paletteFor>;
  readonly pivotLine: { y: Spring; alpha: Spring };
  /** The finishing sweep's position in slots, or null when it isn't running. */
  sweepPosition(): number | null;
  /** A soft pool of light under the shape, in the rainbow's middle colour (or the bars' colour). */
  drawGlow(cx: number, cy: number, radius: number): void;
};

/** How one shape draws the array. The renderer animates the items; this puts them on the canvas. */
export type ShapePainter = {
  draw: (view: PaintView, input: RenderInput) => void;
  /** How high an item arcs when it moves `distance` slots, in px. */
  hopHeight: (view: PaintView, distance: number) => number;
};

export const MAX_AREA_WIDTH = 1200; // beyond this, bars for small arrays get uncomfortably wide

export const clamp01 = (p: number) => Math.min(Math.max(p, 0), 1);
export const easeArc = (p: number) => Math.sin(Math.PI * clamp01(p));

/** Bars and number tiles in a row: where each slot starts and how wide its item is. */
export const rowLayout = (view: PaintView) => {
  const n = Math.max(view.items.length, 1);
  const areaWidth = Math.min(view.width, MAX_AREA_WIDTH);
  const offsetX = (view.width - areaWidth) / 2;
  const slot = areaWidth / n;
  // Gaps shrink as bars get thinner, and disappear once they'd be under ~1px.
  const gap = n <= 50 ? Math.min(12, slot * 0.25) : slot >= 6 ? slot * 0.15 : 0;
  return { offsetX, slot, gap, barWidth: slot - gap };
};

/** Items in the order to draw them: moving ones last, so they pass over their neighbours. */
export const drawOrder = (items: readonly ItemState[], moving: (item: ItemState) => boolean) =>
  items.map((item, id) => ({ item, id })).sort((a, b) => Number(moving(a.item)) - Number(moving(b.item)));

/** The finishing line as it passes a row of items: each hops a little over a few slots behind it. */
export const sweepPop = (view: PaintView, sweep: number | null, item: ItemState, height: number) => {
  if (sweep === null) return 0;
  const popSlots = Math.max(1.5, view.items.length * 0.04);
  const behind = sweep - (item.x + 0.5);
  return behind > 0 && behind < popSlots ? height * easeArc(behind / popSlots) : 0;
};

/** An item's current colour, as CSS. */
export const fillOf = (item: ItemState) => {
  const [r, g, b] = item.color.map((c) => Math.round(c.value));
  return { rgb: [r, g, b] as RGB, css: `rgb(${r} ${g} ${b})` };
};

export const BAR_MAX_HEIGHT = 0.8; // leaves room above the tallest bar for lifts and arcs

/** A bar's full height for a value, in px. */
export const barHeight = (view: PaintView, value: number) => (value / view.maxValue) * view.height * BAR_MAX_HEIGHT;

/** Thin items are snapped to device pixels; otherwise their fractional edges blend into stripes (moiré). */
export const snapper = (barWidth: number, dpr: number) =>
  barWidth < 6 ? (v: number) => Math.round(v * dpr) / dpr : (v: number) => v;

/** The quicksort pivot's value, as a dashed line across the row (it fades out in other shapes). */
export const drawPivotLine = (view: PaintView, offsetX: number, slot: number) => {
  const { ctx, height, colors, pivotLine } = view;
  if (pivotLine.alpha.value <= 0.01) return;
  const y = height - pivotLine.y.value;
  ctx.save();
  ctx.globalAlpha = 0.6 * pivotLine.alpha.value;
  ctx.strokeStyle = colors.outline;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(offsetX, Math.round(y) + 0.5);
  ctx.lineTo(offsetX + slot * view.items.length, Math.round(y) + 0.5);
  ctx.stroke();
  ctx.restore();
};

/**
 * The non-colour state cues on a row item: a dashed outline on items set aside (rainbow), a thin
 * outline on compared items, and a ring around the pivot. `alpha` is the item's fill opacity.
 */
export const drawRowCues = (
  view: PaintView,
  input: RenderInput,
  id: number,
  item: ItemState,
  box: { x: number; y: number; w: number; h: number; radius: number },
  alpha: number,
) => {
  const { ctx, colors } = view;
  const { x, y, w, h, radius } = box;
  // In the rainbow, items set aside (the yellow ones in state colours) get a dashed outline instead.
  if (input.palette === "rainbow" && input.frame.temp.includes(id) && w >= 4) {
    ctx.save();
    ctx.globalAlpha = 0.9 * item.alpha.value;
    ctx.strokeStyle = colors.outline;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, Math.max(0, radius - 0.75));
    ctx.stroke();
    ctx.restore();
  }

  // A thin outline on compared items, so they don't depend on color alone.
  if (item.lift.value > 0.05 && w >= 4) {
    ctx.globalAlpha = 0.9 * item.lift.value * item.alpha.value;
    ctx.strokeStyle = colors.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, Math.max(0, radius - 0.75));
    ctx.stroke();
    ctx.globalAlpha = alpha;
  }

  if (id === input.frame.pivot) {
    ctx.strokeStyle = colors.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 3, y - 3, w + 6, h + 6, radius + 2);
    ctx.stroke();
  }
};

/** The finishing sweep's line across a row, with a soft fade so it reads as light, not a cursor. */
export const drawSweepLine = (view: PaintView, x: number) => {
  const { ctx, height, colors } = view;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "transparent");
  gradient.addColorStop(0.25, colors.primary);
  gradient.addColorStop(1, colors.primary);
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(Math.round(x) + 0.5, 0);
  ctx.lineTo(Math.round(x) + 0.5, height);
  ctx.stroke();
};
