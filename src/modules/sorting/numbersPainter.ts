import { hexToRgb, type CanvasColors, type RGB } from "@/canvas/theme";
import {
  MAX_AREA_WIDTH,
  drawOrder,
  drawPivotLine,
  drawRowCues,
  drawSweepLine,
  fillOf,
  rowLayout,
  snapper,
  sweepPop,
  type PaintView,
  type ShapePainter,
} from "./paint";

// Relative luminance (WCAG), 0 for black to 1 for white. Gamma-corrected, unlike theme.ts's
// luminance, and the label thresholds are tuned to it: keep it separate.
const luminance = (rgb: RGB) => {
  const [r, g, b] = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The theme's darkest and lightest colors, for text drawn on top of tiles. */
const inkFor = (colors: CanvasColors) => {
  const pair = [colors.background, colors.foreground];
  const [dark, light] = luminance(hexToRgb(pair[0])) < luminance(hexToRgb(pair[1])) ? pair : [pair[1], pair[0]];
  return { dark, light };
};

const tileSize = (view: PaintView) => Math.min(rowLayout(view).barWidth, view.height * 0.22, 72);

/** Numbers: a row of square tiles, each with its value, across the middle of the stage. */
export const numbersPainter: ShapePainter = {
  hopHeight: (view) => tileSize(view) * 0.9,

  draw(view, input) {
    const { ctx, width, height, dpr, colors } = view;
    if (input.glow) view.drawGlow(width / 2, height * 0.75, Math.min(width, MAX_AREA_WIDTH) * 0.5);

    const { offsetX, slot, gap, barWidth } = rowLayout(view);
    const tile = tileSize(view);
    const liftPx = tile * 0.6;
    const sweep = view.sweepPosition();
    const radius = Math.min(6, tile * 0.15);
    const snap = snapper(barWidth, dpr);
    const ink = inkFor(colors);
    const font = `600 ${Math.max(10, Math.round(tile * 0.38))}px "JetBrains Mono Variable", ui-monospace, monospace`;

    // Fades out when switching from bars mid-quicksort.
    drawPivotLine(view, offsetX, slot);

    for (const { item, id } of drawOrder(view.items, (item) => item.arc > 0)) {
      const x = snap(offsetX + item.x * slot + gap / 2);
      const w = Math.max(snap(x + barWidth) - x, 1 / dpr);
      const offsetY = item.lift.value * liftPx + item.arc + sweepPop(view, sweep, item, tile * 0.3);
      const y = (height - tile) / 2 - offsetY;
      const fill = fillOf(item);
      const alpha = item.alpha.value * item.grow.value;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill.css;
      ctx.beginPath();
      if (w >= 3) ctx.roundRect(x, y, w, tile, radius);
      else ctx.rect(x, y, w, tile);
      ctx.fill();
      drawRowCues(view, input, id, item, { x, y, w, h: tile, radius }, alpha);

      // Dark digits on light tiles and light digits on dark ones, whatever the theme.
      ctx.fillStyle = luminance(fill.rgb) > 0.4 ? ink.dark : ink.light;
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(input.values[id]), x + w / 2, y + tile / 2 + 1);
    }
    ctx.globalAlpha = 1;

    if (sweep !== null) drawSweepLine(view, offsetX + sweep * slot);
  },
};
