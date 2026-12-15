// The Rainbow palette: colour by value. Its stops are theme tokens (--color-rainbow-1…6 in
// src/index.css), so it follows the theme like every other canvas color (UX.md rule 6).
// Between stops it blends in OKLab, which keeps the steps even to the eye.

import { hexToRgb, type CanvasColors, type RGB } from "./theme";

type Lab = [number, number, number];

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => {
  const c = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, c * 255));
};

/** sRGB (0–255) to OKLab (Björn Ottosson, 2020). */
export const rgbToOklab = ([r, g, b]: RGB): Lab => {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

/** OKLab to sRGB (0–255), clamped to the gamut. */
export const oklabToRgb = ([L, a, b]: Lab): RGB => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

const STEPS = 256;

/** The theme's rainbow stops, low values first. */
export const rainbowStops = (colors: CanvasColors): RGB[] =>
  [colors.rainbow1, colors.rainbow2, colors.rainbow3, colors.rainbow4, colors.rainbow5, colors.rainbow6].map(hexToRgb);

/**
 * A lookup table from a value's place in the range (0 = lowest, 1 = highest) to its color.
 * Precomputed once per theme, so drawing hundreds of items costs one array read each.
 */
export const rainbowRamp = (stops: RGB[]) => {
  const labs = stops.map(rgbToOklab);
  const table: RGB[] = Array.from({ length: STEPS }, (_, i) => {
    const t = (i / (STEPS - 1)) * (labs.length - 1);
    const k = Math.min(Math.floor(t), labs.length - 2);
    const f = t - k;
    const [a, b] = [labs[k], labs[k + 1]];
    return oklabToRgb([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
  });
  return (t: number): RGB => table[Math.round(Math.min(1, Math.max(0, t)) * (STEPS - 1))];
};
export type RainbowRamp = ReturnType<typeof rainbowRamp>;
