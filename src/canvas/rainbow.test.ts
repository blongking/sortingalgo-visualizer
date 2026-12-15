import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { oklabToRgb, rainbowRamp, rgbToOklab } from "./rainbow";
import { deltaE2000Lab, rgbToLab } from "./colorDifference";
import { hexToRgb, type RGB } from "./theme";

// The stops as the stylesheet defines them, per theme.
const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
const stopsIn = (block: string): RGB[] =>
  [1, 2, 3, 4, 5, 6].map((k) => hexToRgb(block.match(new RegExp(`--color-rainbow-${k}:\\s*(#[0-9a-f]{6})`, "i"))![1]));
const themes = {
  dark: stopsIn(css.slice(css.indexOf("@theme"), css.indexOf(':root[data-theme="light"]'))),
  light: stopsIn(css.slice(css.indexOf(':root[data-theme="light"]'))),
};

// Machado, Oliveira and Fernandes (2009), severity 1, applied in linear RGB.
const CVD: Record<string, number[][]> = {
  none: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (v: number) => 255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
const simulate = (rgb: RGB, m: number[][]): RGB => {
  const l = rgb.map(lin);
  return m.map((row) => unlin(row[0] * l[0] + row[1] * l[1] + row[2] * l[2])) as RGB;
};

// CIEDE2000 across a tenth of the range; about 2.3 is a just-noticeable difference.
const MIN_SPAN = 4;

describe("OKLab", () => {
  it("round-trips sRGB colors", () => {
    for (const rgb of [[255, 0, 0], [12, 200, 90], [128, 128, 128]] as RGB[]) {
      oklabToRgb(rgbToOklab(rgb)).forEach((c, i) => expect(c).toBeCloseTo(rgb[i], 1));
    }
  });
});

describe.each(Object.entries(themes))("the %s rainbow", (_, stops) => {
  const ramp = rainbowRamp(stops);

  it("starts and ends on the theme's first and last stops", () => {
    ramp(0).forEach((c, i) => expect(c).toBeCloseTo(stops[0][i], 0));
    ramp(1).forEach((c, i) => expect(c).toBeCloseTo(stops[5][i], 0));
  });

  // n = 100. Value is always drawn twice (height, wedge length or distance from the centre, as well as
  // color), so neighbours may look alike; what must not happen is a flat stretch where a tenth of the
  // range reads as one color, or ends that look the same.
  it.each(Object.keys(CVD))("has no flat stretch and distinct ends with %s", (vision) => {
    const colors = Array.from({ length: 100 }, (_, i) => rgbToLab(simulate(ramp(i / 99), CVD[vision])));
    const spans = colors.slice(10).map((lab, i) => deltaE2000Lab(colors[i], lab));
    expect(Math.min(...spans)).toBeGreaterThan(MIN_SPAN);
    expect(deltaE2000Lab(colors[0], colors[99])).toBeGreaterThan(20);
  });
});
