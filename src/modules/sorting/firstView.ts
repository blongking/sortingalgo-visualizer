import type { DisplayMode } from "./types";

// The first-view A/B test: a visitor who arrives without a shape in the link sees the array as
// bars, a wheel or a spiral (always in rainbow colours), picked at random once and kept for later
// visits. Analytics reports split by it (see useSortingAnalytics).

export const FIRST_VIEW_VARIANTS = ["bars", "wheel", "spiral"] as const;
export type FirstViewVariant = (typeof FIRST_VIEW_VARIANTS)[number];

const KEY = "first-view-variant";

/**
 * The query string the visitor arrived with. Read when the bundle loads, before the address bar is
 * rewritten to the run's full link (src/urlSync.ts), which would always name a shape.
 */
export const ARRIVAL_SEARCH = typeof window === "undefined" ? "" : window.location.search;

const isVariant = (value: unknown): value is FirstViewVariant =>
  FIRST_VIEW_VARIANTS.includes(value as FirstViewVariant);

/**
 * Browsers driven by automation (our e2e tests) get no variant, so they see the same page every time.
 * `?variant=` still picks one, for testing it.
 */
export const isAutomated = () => typeof navigator !== "undefined" && navigator.webdriver === true;

/** Links that name how to draw the array (or open Show) keep it: the test only covers bare arrivals. */
const linkPicksShape = (params: URLSearchParams) => params.has("mode") || params.has("style") || params.has("view");

/**
 * The variant this arrival should show, or null when it isn't in the test.
 * `?variant=bars|wheel|spiral` forces one (and keeps it), for checking each by hand.
 */
export const firstViewVariant = (search: string, random = Math.random): FirstViewVariant | null => {
  const params = new URLSearchParams(search);
  const forced = params.get("variant");
  if (isVariant(forced)) {
    remember(forced);
    return forced;
  }
  if (linkPicksShape(params) || isAutomated()) return null;
  const kept = recall();
  if (kept) return kept;
  const picked = FIRST_VIEW_VARIANTS[Math.floor(random() * FIRST_VIEW_VARIANTS.length)];
  remember(picked);
  return picked;
};

/** Whether the run starts by itself on arrival: yes, unless the visitor asked for reduced motion. */
export const shouldAutoplay = () =>
  typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const variantShape = (variant: FirstViewVariant): DisplayMode => variant;

function recall(): FirstViewVariant | null {
  try {
    const kept = localStorage.getItem(KEY);
    return isVariant(kept) ? kept : null;
  } catch {
    return null;
  }
}

function remember(variant: FirstViewVariant) {
  try {
    localStorage.setItem(KEY, variant);
  } catch {
    // Storage can be blocked; the visitor then gets a fresh pick next visit.
  }
}
