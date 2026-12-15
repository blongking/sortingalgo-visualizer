import type { AppStore, StoreState } from "./appStore";
import { engines, type SliceAlgorithm } from "./modules/engine";
import { resolveRoute, type Route } from "./routes";

/** The page the store is showing. */
export const routeFor = (s: StoreState): Route => engines[s.module].route(s);

export const searchFor = (s: StoreState) => engines[s.module].search(s);

/**
 * Moves the store to a page: the module with the page's algorithm (or the one it
 * last had), in the page's view. A page already on screen keeps its run.
 */
export const applyRoute = (app: AppStore, input: Route) => {
  const route = resolveRoute(input);
  const store = app.getState();
  const { module } = route;
  const current = engines[module].current(store);
  const algorithm = (route.page === "algorithm" ? route.algorithm : current) as SliceAlgorithm<typeof module>;
  if (route.page === "race") {
    if (store.module !== module) store.pick(module, algorithm);
    if (app.getState().view !== "race") store.setView("race");
  } else if (store.module !== module || store.view !== "single" || current !== algorithm) {
    store.pick(module, algorithm);
  }
  app.setState({ isModuleStart: route.page === "start" });
};
