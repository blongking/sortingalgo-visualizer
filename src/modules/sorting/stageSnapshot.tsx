import { useLayoutEffect, useRef, type RefObject } from "react";
import { localized } from "@/i18n";
import { cn } from "@/utils/cn";
import { seededRandom } from "@/utils/random";
import { generateItems } from "./generateItems";

/**
 * The sorting stage as plain HTML, so a page shows its array before (or without) JavaScript.
 *
 * The stage is a canvas (./barsRenderer.ts), which is blank until the app runs. The prerender
 * (src/seo/render.tsx, through src/Page.tsx) writes this snapshot of the first frame into the
 * stage instead: bars in the Rainbow palette, the first view's default, coloured with the theme's
 * --color-rainbow-* tokens, so the light and dark themes both draw it right (UX.md rule 6).
 *
 * It sits in the box the canvas will fill: an invisible copy of the app's layout (src/App.tsx)
 * puts it there, and e2e/stage-snapshot.spec.ts checks that the two boxes match. When the app
 * runs, the canvas mounts over it (the canvas is transparent) and the snapshot hides once the
 * canvas has drawn, so the stage never goes blank and nothing moves.
 */

/**
 * The seed of the snapshot's array. The app picks a fresh random seed for a page opened without
 * one (sortingSlice.hydrate), so the bars the app draws change heights once when it takes over.
 * Starting the app from this seed too would make them the same array.
 */
export const FIRST_SEED = 2026;

/** The sizes the app starts with: 20 items on phones (MOBILE_QUERY, max-width 768px), 40 wider. */
const PHONE_SIZE = 20;
const WIDE_SIZE = 40;

const text = localized({
  en: { label: (items: number) => `Array of ${items} items, not sorted yet.` },
  es: { label: (items) => `Arreglo de ${items} elementos, aún sin ordenar.` },
});

const RAINBOW_STOPS = 6;
const round = (value: number) => Math.round(value * 10) / 10;

/** An item's rainbow colour, like src/canvas/rainbow.ts: its place in the range, blended in OKLab between the theme's stops. */
const rainbow = (t: number) => {
  const at = t * (RAINBOW_STOPS - 1);
  const k = Math.min(Math.floor(at), RAINBOW_STOPS - 2);
  const share = Math.round((at - k) * 100);
  if (share === 0) return `var(--color-rainbow-${k + 1})`;
  if (share === 100) return `var(--color-rainbow-${k + 2})`;
  return `color-mix(in oklab,var(--color-rainbow-${k + 1}),var(--color-rainbow-${k + 2}) ${share}%)`;
};

/** One array's bars, laid out like the canvas: centred in at most 1200px, gaps of a quarter slot up to 12px, the tallest at 80%. */
const Bars = ({ size, className }: { size: number; className: string }) => {
  const values = generateItems(size, "random", seededRandom(FIRST_SEED));
  const max = Math.max(...values);
  const min = Math.min(...values);
  return (
    <div role="img" aria-label={text.label(size)} className={cn("mx-auto h-full max-w-[1200px] items-end *:flex-1 *:rounded-[4px]", className)}>
      {values.map((value, i) => (
        <span key={i} style={{ height: `${round((value / max) * 80)}%`, background: rainbow((value - min) / (max - min)) }} />
      ))}
    </div>
  );
};

/** Set once the canvas has taken over, so a snapshot shown again later (after switching pages) starts hidden. */
let replaced = false;

/**
 * Hides the snapshot once the stage's canvas has drawn (resize draws it at once, ArrayCanvas). It sets
 * `hidden` on the element itself: React never renders the attribute, so hydration still matches.
 */
const useReplaced = (ref: RefObject<HTMLDivElement | null>) => {
  useLayoutEffect(() => {
    const hide = () => {
      if (ref.current) ref.current.hidden = true;
    };
    if (replaced) return hide();
    let frame = 0;
    const look = () => {
      const canvas = document.querySelector<HTMLCanvasElement>('#stage [data-tour="bars"] canvas');
      if (canvas && canvas.width > 0) {
        replaced = true;
        hide();
      } else frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [ref]);
};

/**
 * The stage's first frame, in the same place as the canvas. The empty boxes stand in for the app's
 * top bar, step caption, side panel, dock and scroll hint, at their heights (src/App.tsx).
 */
export const StageSnapshot = () => {
  const ref = useRef<HTMLDivElement>(null);
  useReplaced(ref);
  return (
    <div ref={ref} data-stage-snapshot className="pointer-events-none absolute inset-x-0 top-0">
      <div className="mx-auto flex h-dvh w-full max-w-[1600px] flex-col gap-4 p-4 md:p-6 lg:gap-6 lg:px-8">
        {/* TopBar on wide screens, MobileTopBar below. */}
        <div className="hidden h-[46px] shrink-0 lg:block" />
        <div className="h-[110px] shrink-0 lg:hidden" />
        <div className="flex min-h-0 flex-1 gap-8">
          <div className="flex min-w-0 flex-1 flex-col gap-2 lg:px-4">
            {/* The step caption's row: two lines of room. */}
            <div className="h-12 shrink-0" />
            <div className="relative min-h-0 flex-1">
              {/* Each bar's side margin is half a gap: min(6px, 12.5% of a slot), as a share of the row's width. */}
              <Bars size={PHONE_SIZE} className="flex *:mx-[min(6px,0.625%)] min-[769px]:hidden" />
              <Bars size={WIDE_SIZE} className="hidden *:mx-[min(6px,0.3125%)] min-[769px]:flex" />
            </div>
          </div>
          {/* The side panel. */}
          <div className="hidden w-80 shrink-0 lg:block" />
        </div>
        {/* The playback dock, then the scroll hint. */}
        <div className="h-[146px] shrink-0 md:h-[82px]" />
        <div className="-my-2 h-6 shrink-0 lg:-my-3" />
      </div>
    </div>
  );
};
