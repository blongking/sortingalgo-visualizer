import {
  MAX_AREA_WIDTH,
  barHeight,
  drawOrder,
  drawPivotLine,
  drawSweepLine,
  fillOf,
  rowLayout,
  sweepPop,
  type PaintView,
  type ShapePainter,
} from "./paint";

// Same lift as bars, so a compared dot rises as far as a compared bar.
const LIFT = 0.06;
// A dot is a little narrower than its slot, never smaller than this (so 200 on a phone stay visible),
// and never bigger than this (so 10 on a desktop don't turn into balloons).
const MIN_RADIUS = 2.5;
const MAX_RADIUS = 9;
// Compared dots grow by half again, as the spiral's do.
const LIFT_GROWTH = 0.5;

const radiusOf = (view: PaintView) => Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, rowLayout(view).slot * 0.4));

/**
 * Dots: one per item, in a row, as high as its value (a scatter plot of position against value).
 * A sorted array is a straight line from bottom left to top right. Compared dots rise, grow and get
 * an outline, items set aside (rainbow) a dashed one, the pivot a ring; the finish sweeps like bars.
 */
export const dotsPainter: ShapePainter = {
  hopHeight: (view, distance) => view.height * (0.06 + 0.02 * Math.min(distance, 3)),

  draw(view, input) {
    const { ctx, width, height, colors } = view;
    if (input.glow) view.drawGlow(width / 2, height * 0.75, Math.min(width, MAX_AREA_WIDTH) * 0.5);

    const { offsetX, slot } = rowLayout(view);
    const r = radiusOf(view);
    // The lowest dot's centre: a grown dot sits clear of the bottom edge.
    const base = r * (1 + LIFT_GROWTH) + 2;
    const liftPx = height * LIFT;
    const sweep = view.sweepPosition();
    const temp = new Set(input.frame.temp);

    // The pivot's value, level with the pivot dot's centre.
    ctx.save();
    ctx.translate(0, -base);
    drawPivotLine(view, offsetX, slot);
    ctx.restore();

    for (const { item, id } of drawOrder(view.items, (item) => item.arc > 0 || item.lift.value > 0.05)) {
      const cx = offsetX + (item.x + 0.5) * slot;
      const offsetY = item.lift.value * liftPx + item.arc + sweepPop(view, sweep, item, height * 0.03);
      const cy = height - base - barHeight(view, input.values[id]) - offsetY;
      // A new array's dots swell in, left to right, where bars grow up.
      const radius = r * (1 + LIFT_GROWTH * item.lift.value) * item.grow.value;
      if (radius <= 0.1) continue;

      const shape = new Path2D();
      shape.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.globalAlpha = item.alpha.value;
      ctx.fillStyle = fillOf(item).css;
      ctx.fill(shape);

      // The same cues as the other shapes, so state never depends on colour (UX.md rule 6).
      const isPivot = id === input.frame.pivot;
      const lifted = item.lift.value > 0.05;
      const setAside = input.palette === "rainbow" && temp.has(id);
      if (lifted || isPivot || setAside) {
        ctx.save();
        ctx.strokeStyle = colors.outline;
        ctx.lineWidth = isPivot ? 2 : 1.5;
        if (setAside && !lifted && !isPivot) ctx.setLineDash([3, 3]);
        ctx.globalAlpha = (isPivot ? 1 : 0.9 * Math.max(item.lift.value, 0.6)) * item.alpha.value;
        if (isPivot) {
          // A ring around the pivot, clear of its fill, as bars get.
          ctx.beginPath();
          ctx.arc(cx, cy, radius + 3, 0, 2 * Math.PI);
          ctx.stroke();
        } else ctx.stroke(shape);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;

    if (sweep !== null) drawSweepLine(view, offsetX + sweep * slot);
  },
};
