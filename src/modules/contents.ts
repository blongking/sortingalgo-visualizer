import type { ModuleId } from "@/routes";
import { sortingContent } from "./sorting/content";
import type { ModuleContent } from "./types";

type Contents = { [M in ModuleId]: ModuleContent<M> };

/**
 * Every module's content: what the prerendered pages show of it (articles, landing thumbnail).
 * The prerender loads it in Node, so nothing here reaches the store, an interface or a slice.
 * Adding a module: a content.tsx and an entry in `loaders`.
 *
 * Sorting is the site, so its content ships with the app. The /learn modules' content loads on demand,
 * like their interfaces (./index.ts), so a sorting page never downloads their articles (#70). Whoever
 * renders a page loads its module's content first: the prerender all of it (src/seo/render.tsx), the app
 * the page's module before it hydrates (src/main.tsx) and before navigating to another (src/urlSync.ts).
 */
const loaders: { [M in ModuleId]: () => Promise<ModuleContent<M>> } = {
  sorting: () => Promise.resolve(sortingContent),
  graphs: () => import("./graphs/content").then((m) => m.graphsContent),
  structures: () => import("./structures/content").then((m) => m.structuresContent),
};

const loaded: Partial<Contents> = { sorting: sortingContent };

/** Whether a module's content is here already. */
export const isContentLoaded = (module: ModuleId): boolean => module in loaded;

/** Loads a module's content (once). */
export const loadModuleContent = async (module: ModuleId): Promise<void> => {
  if (isContentLoaded(module)) return;
  const content = await loaders[module]();
  (loaded as Record<ModuleId, unknown>)[module] = content;
};

/** A loaded module's content. Throws if nobody loaded it first: that's a bug in the caller. */
export const moduleContent = <M extends ModuleId>(module: M): ModuleContent<M> => {
  const content = loaded[module];
  if (!content) throw new Error(`The ${module} module's content hasn't loaded: call loadModuleContent("${module}") first.`);
  return content as ModuleContent<M>;
};
