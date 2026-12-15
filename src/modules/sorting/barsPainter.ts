import { localized } from "@/i18n";
import {
  MAX_AREA_WIDTH,
  barHeight,
  drawOrder,
  drawPivotLine,
  drawRowCues,
  drawSweepLine,
  fillOf,
  rowLayout,
  snapper,
  sweepPop,
  type PaintView,
  type RenderInput,
  type ShapePainter,
} from "./paint";

const PIVOT = localized({ en: "pivot", es: "pivote" });

const LIFT = 0.06;
// A value goes over its bar only if its text fits the bar's slot; a smaller size is tried before giving up.
const LABEL_SIZES = [12, 10];
const labelFont = (px: number) => `600 ${px}px "JetBrains Mono Variable", ui-monospace, monospace`;

/** Bars as tall as their values, in a row. The default shape, so it ships with the page. */
export const barsPainter: ShapePainter = {
  hopHeight: (view, distance) => view.height * (0.06 + 0.02 * Math.min(distance, 3)),

  draw(view, input) {
    const { ctx, width, height, dpr } = view;
    if (input.glow) view.drawGlow(width / 2, height * 0.75, Math.min(width, MAX_AREA_WIDTH) * 0.5);

    const { offsetX, slot, gap, barWidth } = rowLayout(view);
    const liftPx = height * LIFT;
    const sweep = view.sweepPosition();
    const radius = Math.min(4, barWidth * 0.3);
    const snap = snapper(barWidth, dpr);

    drawPivotLine(view, offsetX, slot);

    for (const { item, id } of drawOrder(view.items, (item) => item.arc > 0)) {
      const x = snap(offsetX + item.x * slot + gap / 2);
      const w = Math.max(snap(x + barWidth) - x, 1 / dpr);
      const offsetY = item.lift.value * liftPx + item.arc + sweepPop(view, sweep, item, height * 0.03);
      const h = barHeight(view, input.values[id]) * item.grow.value;
      const y = height - h - offsetY;

      ctx.globalAlpha = item.alpha.value;
      ctx.fillStyle = fillOf(item).css;
      ctx.beginPath();
      if (w >= 3) ctx.roundRect(x, y, w, h, radius);
      else ctx.rect(x, y, w, h);
      ctx.fill();
      drawRowCues(view, input, id, item, { x, y, w, h, radius }, item.alpha.value);
    }
    ctx.globalAlpha = 1;

    if (sweep !== null) drawSweepLine(view, offsetX + sweep * slot);
    if (input.annotate) drawLabels(view, input, slot, offsetX, gap, barWidth, liftPx);
  },
};

/**
 * Values above the compared bars, and "pivot" above the pivot, like callouts on a figure.
 * With `labelAll`, every bar gets its value; the ones in play stay in the accent color.
 */
function drawLabels(view: PaintView, input: RenderInput, slot: number, offsetX: number, gap: number, barWidth: number, liftPx: number) {
  const { ctx, height, colors } = view;
  const widest = String(Math.max(...input.values));
  const size = LABEL_SIZES.find((px) => {
    ctx.font = labelFont(px);
    return ctx.measureText(widest).width <= slot - 2;
  });
  if (size === undefined) return;
  ctx.font = labelFont(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const named = new Set(input.labels);
  view.items.forEach((item, id) => {
    const isPivot = id === input.frame.pivot;
    const lifted = isPivot ? Math.max(item.lift.value, view.pivotLine.alpha.value) : item.lift.value;
    const inPlay = named.has(id) || lifted >= 0.05;
    const strength = named.has(id) ? 1 : input.labelAll ? Math.max(lifted, 0.75) : lifted;
    if (strength < 0.05) return;
    const value = input.values[id];
    const top = height - barHeight(view, value) * item.grow.value - item.lift.value * liftPx - item.arc;
    const x = offsetX + item.x * slot + gap / 2 + barWidth / 2;
    ctx.globalAlpha = strength * item.alpha.value;
    ctx.fillStyle = isPivot ? colors.foreground : inPlay ? colors.secondary : colors.muted;
    ctx.fillText(String(value), x, top - 8);
    if (isPivot) {
      // Wider than its bar: kept inside the canvas when the pivot is at either end.
      const half = ctx.measureText(PIVOT).width / 2;
      ctx.fillStyle = colors.muted;
      ctx.fillText(PIVOT, Math.min(Math.max(x, half), view.width - half), top - 24);
    }
  });
  ctx.globalAlpha = 1;
}
