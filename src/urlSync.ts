import { applyRoute, routeFor, searchFor } from "./navigation";
import { isContentLoaded, loadModuleContent } from "./modules/contents";
import { isLoaded, loadSlice } from "./modules/engine";
import { HOME, href, routeFromPath, routePath, type Route } from "./routes";
import { applyHead } from "./seo/head";
import { useStore, type StoreState } from "./store";

const pageChanged = (a: StoreState, b: StoreState) => routePath(routeFor(a)) !== routePath(routeFor(b));

// Playback moves these every frame; nothing in them belongs in a link.
const PLAYBACK: ReadonlySet<string> = new Set(["frameIndex", "isPlaying", "isScrubbing"]);

/**
 * Whether the link should change: something besides playback changed, and the
 * module's query string comes out different. Whatever an engine puts in its
 * link is followed, with no list here to keep up to date.
 */
const settingsChanged = (a: StoreState, b: StoreState) => {
  const keys = Object.keys(a) as (keyof StoreState)[];
  if (keys.every((key) => PLAYBACK.has(key) || a[key] === b[key])) return false;
  return searchFor(a) !== searchFor(b);
};

// Set while applying a Back/Forward navigation, so it isn't pushed again.
let fromHistory = false;
// Set while a navigation runs: it can take a few store updates, but makes one history entry.
let batching = false;
// Writes the store's page into the address bar; set up by startUrlSync.
let write: (mode: "push" | "replace") => void = () => {};

/** Switches the app to a page, as a link click would, with one history entry for it. */
export const navigate = (route: Route) => {
  // A /learn module's slice and article load on demand: load them, give the store its state, then go.
  if (!isLoaded(route.module) || !isContentLoaded(route.module)) {
    const history = fromHistory;
    Promise.all([loadSlice(route.module), loadModuleContent(route.module)]).then(
      () => {
        useStore.getState().addModule(route.module);
        fromHistory = history;
        navigate(route);
        fromHistory = false;
      },
      // The module didn't load (offline, a stale deploy): open the page the plain way instead.
      () => window.location.assign(href(route)),
    );
    return;
  }
  // Loaded by something else (a test, an earlier visit) but not in the store yet: nothing happens if it is.
  useStore.getState().addModule(route.module);
  const before = useStore.getState();
  batching = true;
  try {
    applyRoute(useStore, route);
  } finally {
    batching = false;
  }
  const after = useStore.getState();
  if (!fromHistory) {
    if (pageChanged(after, before)) write("push");
    else if (settingsChanged(after, before)) write("replace");
  }
};

/**
 * Keeps the address bar in sync with the store, so the current URL is always
 * a shareable link. Changing page (algorithm or view) adds a history entry, so
 * Back works; changing settings replaces the current one.
 */
export const startUrlSync = () => {
  let timeout = 0;

  write = (mode) => {
    window.clearTimeout(timeout);
    const state = useStore.getState();
    const route = routeFor(state);
    const url = href(route) + searchFor(state);
    if (mode === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
    applyHead(route);
  };

  // Normalizes old ?algo=…&view=… links and shared links to their page's path and query. A clean URL with
  // nothing to carry (a plain /quick-sort) stays clean until the learner changes something: writing the
  // defaults and a random seed into every address on load made links long and noisy.
  if (window.location.search || window.location.pathname !== href(routeFor(useStore.getState()))) write("replace");
  else applyHead(routeFor(useStore.getState()));

  useStore.subscribe((state, previous) => {
    if (fromHistory || batching) return;
    if (pageChanged(state, previous)) {
      write("push");
    } else if (settingsChanged(state, previous)) {
      // Playback changes the store every frame; only settings get here, debounced.
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => write("replace"), 150);
    }
  });

  window.addEventListener("popstate", () => {
    const route = routeFromPath(window.location.pathname) ?? HOME;
    fromHistory = true;
    navigate(route);
    fromHistory = false;
    applyHead(route);
  });
};
