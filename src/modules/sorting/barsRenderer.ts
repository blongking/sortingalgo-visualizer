import type { Shape } from "./types";
import { smoothDamp } from "@/canvas/smoothDamp";
import { css, mix, readColors, type RGB } from "@/canvas/theme";
import { barHeight, clamp01, easeArc, paletteFor, spring, type ItemState, type PaintView, type RenderInput, type ShapePainter, type Spring } from "./paint";
import { barsPainter } from "./barsPainter";
import { painterOf } from "./shapes";

export type { RenderInput } from "./paint";

// Highlighted items outside the focus fade a little; plain ones switch to the dim color.
const DIMMED_ALPHA = 0.6;
// The finish: a line sweeps left to right, checking each bar and turning it
// green as it passes. Same length for 10 bars or 400.
const SWEEP_DURATION = 0.9;
const MIN_HOP_DURATION = 0.08; // below this, moves are too quick for an arc to read
// In the rainbow, compared items lighten a little and items outside the focus sink toward the background.
const RAINBOW_ACTIVE_LIGHTEN = 0.3;
const RAINBOW_DIM = 0.45;

// Symmetric ease-in-out: moves start and stop gently, like a hand moving a card.
const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

/**
 * Draws the array on a canvas and animates between frames. React hands it
 * frames through `update`; it runs its own animation loop only while
 * something is moving, and goes idle otherwise.
 */
export class BarsRenderer implements PaintView {
  // Read by the shapes' drawing code (PaintView, in paint.ts); only the renderer changes them.
  readonly ctx: CanvasRenderingContext2D;
  width = 0;
  height = 0;
  dpr = 1;
  items: ItemState[] = [];
  maxValue = 1;
  readonly pivotLine = { y: spring(0), alpha: spring(0) };
  colors = readColors();
  palette = paletteFor(this.colors);

  private readonly reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private input: RenderInput | null = null;
  private minValue = 0;
  /** The shape drawn last, and its drawing code. */
  private painted: { shape: Shape; painter: ShapePainter } = { shape: "bars", painter: barsPainter };
  private clock = 0;
  private lastTick = 0;
  private frameRequest = 0;
  /** When the finishing sweep started (renderer clock), while it runs. */
  private sweepStart: number | null = null;
  /** Items that were already green when the sweep started; they stay green. */
  private doneBeforeSweep = new Set<number>();

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
    // Number tiles use a web font; draw again once it's ready instead of keeping the fallback.
    document.fonts?.ready.then(() => this.draw());
  }

  /** Picks up the theme's colors again; bars ease into them. */
  refreshColors() {
    this.colors = readColors();
    this.palette = paletteFor(this.colors);
    this.start();
  }

  /** Draws again, in the shape on stage: its drawing code has just loaded. */
  redraw() {
    this.draw();
  }

  destroy() {
    cancelAnimationFrame(this.frameRequest);
    this.frameRequest = 0;
  }

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.draw();
  }

  update(input: RenderInput) {
    const previous = this.input;
    this.input = input;
    const reduce = this.reducedMotion.matches;
    const { order, hop } = input.frame;

    if (!previous || previous.runId !== input.runId || this.items.length !== order.length) {
      this.reset(input, reduce);
    } else {
      const canHop = !reduce && input.moveDuration >= MIN_HOP_DURATION;
      order.forEach((id, position) => {
        const item = this.items[id];
        if (item.targetX === position) return;
        // Start from wherever the item is now, so interrupted moves stay continuous.
        item.fromX = item.x;
        item.targetX = position;
        item.moveStart = this.clock;
        item.moveDuration = reduce ? 0 : input.moveDuration;
        item.hopHeight = canHop && id === hop ? this.hopHeightFor(Math.abs(position - item.fromX)) : 0;
      });

      if (input.celebrate && !previous.celebrate && !reduce) {
        // Starts once the last moves (started just above) have landed.
        this.sweepStart = this.clock + input.moveDuration;
        this.doneBeforeSweep = new Set(previous.frame.done);
      }
      if (!input.celebrate) this.sweepStart = null;
    }

    this.start();
  }

  private reset(input: RenderInput, reduce: boolean) {
    const { order } = input.frame;
    this.maxValue = Math.max(1, ...input.values);
    this.minValue = Math.min(...input.values);
    // Bars grow in left to right, over at most ~0.3s in total.
    const stagger = Math.min(0.012, 0.3 / Math.max(order.length, 1));
    this.items = new Array(order.length);
    order.forEach((id, position) => {
      this.items[id] = {
        x: position,
        fromX: position,
        targetX: position,
        moveStart: 0,
        moveDuration: 0,
        hopHeight: 0,
        arc: 0,
        lift: spring(0),
        alpha: spring(1),
        color: this.restingColor(input, id).map(spring) as ItemState["color"],
        grow: spring(reduce ? 1 : 0),
        growDelay: reduce ? 0 : position * stagger,
      };
    });
  }

  /** An item's colour when nothing is happening to it. */
  private restingColor(input: RenderInput, id: number): RGB {
    if (input.palette !== "rainbow") return this.palette.base;
    const range = this.maxValue - this.minValue;
    return this.palette.rainbow(range > 0 ? (input.values[id] - this.minValue) / range : 0.5);
  }

  private hopHeightFor(distance: number) {
    return this.painter().hopHeight(this, distance);
  }

  private start() {
    if (this.frameRequest) return;
    this.lastTick = performance.now();
    this.frameRequest = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.lastTick) / 1000);
    this.lastTick = now;
    this.clock += dt;
    const busy = this.step(dt);
    this.draw();
    this.frameRequest = busy ? requestAnimationFrame(this.tick) : 0;
  };

  /** Advances every animation by `dt` seconds. Returns whether anything is still moving. */
  private step(dt: number) {
    const input = this.input;
    if (!input) return false;
    const reduce = this.reducedMotion.matches;
    const { frame } = input;
    const active = new Set(frame.active);
    const temp = new Set(frame.temp);
    const done = new Set(frame.done);
    const focus = new Set(frame.focus);

    // Highlights ease with a spring; moves follow a fixed-duration curve (below).
    const fadeTime = reduce ? 0 : Math.min(0.12, Math.max(0.03, input.moveDuration / 3));
    let busy = false;
    const follow = (s: Spring, target: number, time: number) => {
      s.value = smoothDamp(s.value, target, s, time, dt);
      if (Math.abs(s.value - target) > 0.001 || Math.abs(s.velocity) > 0.001) busy = true;
      else {
        s.value = target;
        s.velocity = 0;
      }
    };

    // Where the finishing sweep is, in slots; bars to its right wait to turn green.
    let sweep = Infinity;
    if (this.sweepStart !== null) {
      const t = (this.clock - this.sweepStart) / SWEEP_DURATION;
      if (t < 1) {
        sweep = Math.max(0, t) * this.items.length;
        busy = true;
      } else this.sweepStart = null;
    }

    this.items.forEach((item, id) => {
      const progress =
        item.moveDuration > 0 ? clamp01((this.clock - item.moveStart) / item.moveDuration) : 1;
      const eased = easeInOutCubic(progress);
      item.x = item.fromX + (item.targetX - item.fromX) * eased;
      item.arc = item.hopHeight * easeArc(eased);
      if (progress < 1) busy = true;
      else item.hopHeight = 0;

      follow(item.lift, active.has(id) ? 1 : 0, fadeTime);
      // Items that already reached their place stay green even outside the focus.
      const dimmed = focus.size > 0 && !focus.has(id) && !done.has(id);
      const highlighted = active.has(id) || temp.has(id);
      follow(item.alpha, dimmed && highlighted ? DIMMED_ALPHA : 1, fadeTime);
      let color: RGB;
      if (input.palette === "rainbow") {
        // The rainbow keeps each item's colour: state shows as lift, outlines and dimming instead.
        const own = this.restingColor(input, id);
        color = active.has(id)
          ? mix(own, this.palette.foreground, RAINBOW_ACTIVE_LIGHTEN)
          : dimmed
            ? mix(own, this.palette.background, RAINBOW_DIM)
            : own;
      } else {
        color = active.has(id)
          ? this.palette.active
          : temp.has(id)
            ? this.palette.temp
            : done.has(id) && (item.x + 0.5 <= sweep || this.doneBeforeSweep.has(id))
              ? this.palette.done
              : dimmed
                ? this.palette.dim
                : this.palette.base;
      }
      item.color.forEach((channel, c) => follow(channel, color[c], fadeTime));

      if (item.growDelay > 0) {
        item.growDelay -= dt;
        busy = true;
      } else {
        follow(item.grow, 1, 0.12);
      }
    });

    // Bars and dots show a value as height, so the pivot's value reads as a line across them.
    const pivotVisible = frame.pivot !== null && (input.mode === "bars" || input.mode === "dots");
    if (frame.pivot !== null) {
      const target = barHeight(this, input.values[frame.pivot]);
      // Jump straight to the first pivot instead of sweeping up from the bottom.
      if (this.pivotLine.alpha.value < 0.01) this.pivotLine.y.value = target;
      follow(this.pivotLine.y, target, fadeTime * 1.5);
    }
    follow(this.pivotLine.alpha, pivotVisible ? 1 : 0, fadeTime);

    return busy;
  }

  /** The finishing sweep's position in slots, or null when it isn't running. */
  sweepPosition() {
    if (this.sweepStart === null) return null;
    const t = (this.clock - this.sweepStart) / SWEEP_DURATION;
    return t < 1 ? Math.max(0, t) * this.items.length : null;
  }

  /**
   * The drawing code for the shape on stage. A shape still loading (a switch to it just now; see
   * shapes.ts) keeps the one drawn last.
   */
  private painter(): ShapePainter {
    const shape = this.input?.mode;
    const painter = shape ? painterOf(shape) : undefined;
    if (painter && shape) {
      this.painted = { shape, painter };
      return painter;
    }
    return this.painted.painter;
  }

  private draw() {
    const { ctx, dpr, width, height, input } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!input || this.items.length === 0 || width === 0 || height === 0) return;
    this.painter().draw(this, input);
    // The shape on the canvas, for tests (e2e/first-view-paint.spec.ts): it can't be read from the pixels.
    if (this.canvas.dataset.shape !== this.painted.shape) this.canvas.dataset.shape = this.painted.shape;
  }

  /** A soft pool of light under the shape, in the rainbow's middle colour (or the bars' colour). */
  drawGlow(cx: number, cy: number, radius: number) {
    const { ctx, input } = this;
    const tint = input?.palette === "rainbow" ? this.palette.rainbow(0.5) : this.palette.base;
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gradient.addColorStop(0, css(tint, 0.14));
    gradient.addColorStop(1, css(tint, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}
