import { useShallow } from "zustand/react/shallow";
import { useStore } from "@/store";
import type { ModuleId } from "@/routes";
import { sortingUI } from "./sorting/ui";
import type { ModuleUI } from "./types";

/**
 * Every module's interface, by id. Adding a module: an engine in ./engine.ts and an entry here.
 * Sorting is the site, so its interface ships with the app. The /learn modules' interfaces load
 * on demand, so a sorting page never downloads them (Phase 2 code splitting).
 */
const loaders: Record<ModuleId, () => Promise<ModuleUI>> = {
  sorting: () => Promise.resolve(sortingUI),
  graphs: () => import("./graphs/ui").then((m) => m.graphsUI),
  structures: () => import("./structures/ui").then((m) => m.structuresUI),
};

/** The interfaces loaded so far. */
const loaded: Partial<Record<ModuleId, ModuleUI>> = { sorting: sortingUI };
const pending: Partial<Record<ModuleId, Promise<ModuleUI>>> = {};

/** Loads a module's interface (once). main.tsx awaits the page's module before React starts. */
export const loadModuleUI = (module: ModuleId): Promise<ModuleUI> =>
  (pending[module] ??= loaders[module]().then(
    (ui) => (loaded[module] = ui),
    (error: unknown) => {
      // A failed download (offline, a stale deploy) is tried again the next time it's asked for.
      delete pending[module];
      throw error;
    }
  ));

/**
 * A module's interface. While it's still loading it suspends: the stage sits inside a Suspense
 * boundary (src/Root.tsx), so the page keeps its space and the stage comes in once it's there.
 */
export const moduleUIFor = (module: ModuleId): ModuleUI => {
  const ui = loaded[module];
  if (ui) return ui;
  throw loadModuleUI(module);
};

/** The interface of the module on stage. */
export const useModuleUI = () => moduleUIFor(useStore((s) => s.module));

/** The module's settings in a few words ("40 · Random"), for the buttons that open them. */
export const useSettingsSummary = () => {
  const { settingsSummary } = useModuleUI();
  return useStore(useShallow(settingsSummary));
};
