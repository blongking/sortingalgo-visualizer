import { drawOrder, easeArc, fillOf, type PaintView, type RenderInput, type ShapePainter } from "./paint";

// Round shapes (Show): the circle's share of the stage, and the hole in the middle. The finish
// summary floats over the top of the stage, so the circle sits a little low and keeps clear of it.
const ROUND_RADIUS = 0.43;
const ROUND_TOP_CLEARANCE = 64;
const ROUND_HOLE = 0.14;

const roundRadius = ({ width, height }: PaintView) =>
  Math.max(0, Math.min(width * ROUND_RADIUS, height / 2 - ROUND_TOP_CLEARANCE / 2, height * ROUND_RADIUS));

const hopHeight = (view: PaintView, distance: number) => roundRadius(view) * (0.04 + 0.015 * Math.min(distance, 3));

/**
 * Show's round shapes. The array runs clockwise from twelve o'clock, one slot per item.
 * A wheel draws each item as a wedge as long as its value; a spiral draws it as a dot that far
 * from the centre, so a sorted array becomes a spiral. Compared items move out and get an outline,
 * the pivot gets a ring, and the finishing sweep turns like a clock hand.
 */
const drawRound = (view: PaintView, input: RenderInput, isWheel: boolean) => {
  const { ctx, width, height, colors, items } = view;
  const n = items.length;
  const cx = width / 2;
  const R = roundRadius(view);
  // Low enough that the rim clears the finish summary at the top, lifted items included.
  const cy = Math.max(height / 2, ROUND_TOP_CLEARANCE + R * 1.08);
  const hole = R * ROUND_HOLE;
  const slot = (2 * Math.PI) / n;
  const startAngle = -Math.PI / 2;
  // Few wedges get a gap between them; many touch, and overlap a hair so no seams show between them.
  const gap = isWheel && n <= 60 ? slot * 0.14 : -Math.min(slot * 0.15, 0.004);
  const dot = Math.min(10, Math.max(2, ((Math.PI * R) / n) * 0.7));
  const liftPx = R * 0.07;
  const sweep = view.sweepPosition();
  const popSlots = Math.max(1.5, n * 0.04);
  const reach = (value: number) => (value / view.maxValue) * (R - hole);
  const temp = new Set(input.frame.temp);

  if (input.glow) view.drawGlow(cx, cy, R * 1.25);

  // A spiral joins its dots in array order, faintly: a clean curve once sorted, a scribble before.
  if (!isWheel && n > 1) {
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    input.frame.order.forEach((id, position) => {
      const angle = startAngle + (position + 0.5) * slot;
      const r = hole + reach(input.values[id]) * items[id].grow.value;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (position === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (const { item, id } of drawOrder(items, (item) => item.arc > 0 || item.lift.value > 0.05)) {
    let pop = 0;
    if (sweep !== null) {
      const behind = sweep - (item.x + 0.5);
      if (behind > 0 && behind < popSlots) pop = R * 0.04 * easeArc(behind / popSlots);
    }
    const out = item.lift.value * liftPx + item.arc + pop;
    const length = reach(input.values[id]) * item.grow.value;
    const mid = startAngle + (item.x + 0.5) * slot;
    ctx.globalAlpha = item.alpha.value;

    const shape = new Path2D();
    if (isWheel) {
      // Pushed out along its own middle, so a lifted wedge leaves a gap where it was.
      const ox = cx + Math.cos(mid) * out;
      const oy = cy + Math.sin(mid) * out;
      const a0 = startAngle + item.x * slot + gap / 2;
      const a1 = a0 + slot - gap;
      shape.arc(ox, oy, hole, a0, a1);
      shape.arc(ox, oy, hole + Math.max(length, 1), a1, a0, true);
      shape.closePath();
    } else {
      const radius = hole + length + out;
      shape.arc(cx + Math.cos(mid) * radius, cy + Math.sin(mid) * radius, dot * (1 + 0.5 * item.lift.value), 0, 2 * Math.PI);
    }
    ctx.fillStyle = fillOf(item).css;
    ctx.fill(shape);

    const outlined = item.lift.value > 0.05 || id === input.frame.pivot || (input.palette === "rainbow" && temp.has(id));
    if (outlined && (isWheel ? n <= 200 : true)) {
      ctx.save();
      ctx.strokeStyle = colors.outline;
      ctx.lineWidth = id === input.frame.pivot ? 2 : 1.5;
      if (temp.has(id) && item.lift.value <= 0.05 && id !== input.frame.pivot) ctx.setLineDash([3, 3]);
      ctx.globalAlpha = (id === input.frame.pivot ? 1 : 0.9 * Math.max(item.lift.value, 0.6)) * item.alpha.value;
      ctx.stroke(shape);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;

  if (sweep !== null) {
    // The checking hand, from the hole to the rim.
    const angle = startAngle + sweep * slot;
    const gradient = ctx.createLinearGradient(cx, cy, cx + Math.cos(angle) * R * 1.08, cy + Math.sin(angle) * R * 1.08);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(0.3, colors.primary);
    gradient.addColorStop(1, colors.primary);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * hole * 0.5, cy + Math.sin(angle) * hole * 0.5);
    ctx.lineTo(cx + Math.cos(angle) * R * 1.08, cy + Math.sin(angle) * R * 1.08);
    ctx.stroke();
  }
};

/** Show's wheel: one wedge per item, as long as its value. */
export const wheelPainter: ShapePainter = { hopHeight, draw: (view, input) => drawRound(view, input, true) };

/** Show's spiral: one dot per item, its value's distance from the centre. */
export const spiralPainter: ShapePainter = { hopHeight, draw: (view, input) => drawRound(view, input, false) };
