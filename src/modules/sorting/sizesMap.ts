import type { Shape, Size } from "./types";

export const sizes: Size[] = [10, 20, 40, 100, 200, 400];

/**
 * Bars get too thin to read past this on a phone. So do dots: at 200 a phone's slot is under 2px and
 * each dot is drawn 5px wide (dotsPainter's smallest), already overlapping its neighbours; at 400 the
 * slot is under 1px and the row smears into a band where a compared dot can't be picked out.
 */
export const MAX_MOBILE_SIZE = 200;

/** Wheels and spirals spread items around a circle, so phones can show more of them (Show mode). */
export const MAX_MOBILE_ROUND_SIZE = 400;

/** Numbers mode only fits so many tiles. */
const NUMBERS_LIMIT = { desktop: 20, mobile: 10 };

/** The sizes the size slider offers: numbers mode only fits so many tiles, and phones only so many bars. */
export const sizesFor = (shape: Shape, isMobile: boolean): Size[] => {
  const max =
    shape === "numbers"
      ? isMobile ? NUMBERS_LIMIT.mobile : NUMBERS_LIMIT.desktop
      : !isMobile ? Infinity
      : shape === "bars" || shape === "dots" ? MAX_MOBILE_SIZE : MAX_MOBILE_ROUND_SIZE;
  return sizes.filter((size) => size <= max);
};
