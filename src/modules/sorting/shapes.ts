import type { Shape } from "./types";
import type { ShapePainter } from "./paint";
import { barsPainter } from "./barsPainter";

/**
 * Each shape's drawing code. Bars ship with the page; every other shape is its own chunk, loaded
 * the first time it's shown. A page that opens on another shape (the first-view test's wheel or
 * spiral, a link with `mode=` or `style=`) loads it before React starts (src/main.tsx), so its
 * first frame is drawn in that shape. Switching shape later draws the old one until the new one
 * arrives, a few milliseconds. A new shape: write its ShapePainter in its own file and add a
 * loader here.
 */
const loaders: Record<Exclude<Shape, "bars">, () => Promise<ShapePainter>> = {
  numbers: () => import("./numbersPainter").then((m) => m.numbersPainter),
  // Wheel and spiral share their drawing code, and so one chunk.
  wheel: () => import("./roundPainter").then((m) => m.wheelPainter),
  spiral: () => import("./roundPainter").then((m) => m.spiralPainter),
  dots: () => import("./dotsPainter").then((m) => m.dotsPainter),
};

const loaded = new Map<Shape, ShapePainter>([["bars", barsPainter]]);
const loading = new Map<Shape, Promise<ShapePainter>>();

/** The shape's drawing code, if it has loaded. */
export const painterOf = (shape: Shape): ShapePainter | undefined => loaded.get(shape);

/** Loads a shape's drawing code (once). Settles straight away for bars. */
export const loadPainter = (shape: Shape): Promise<ShapePainter> => {
  const ready = loaded.get(shape);
  if (ready) return Promise.resolve(ready);
  let pending = loading.get(shape);
  if (!pending) {
    pending = loaders[shape as Exclude<Shape, "bars">]().then((painter) => {
      loaded.set(shape, painter);
      return painter;
    });
    // A failed download can be tried again on the next switch.
    pending.catch(() => loading.delete(shape));
    loading.set(shape, pending);
  }
  return pending;
};
