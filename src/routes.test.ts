import { describe, expect, it } from "vitest";
import { LANGS } from "./i18n";
import { allRoutes, hasStart, HOME, moduleOf, modulePages, pathIn, routeFromPath, routePath, type ModuleId } from "./routes";

const MODULES = Object.keys(modulePages) as ModuleId[];

describe("routes", () => {
  it("lists every module's start page, every algorithm in its table, and its race if it has one", () => {
    for (const module of MODULES) {
      const { slugs, race } = modulePages[module];
      const pages = allRoutes.filter((route) => moduleOf(route) === module);
      expect(pages.filter((route) => route.page === "start")).toHaveLength(hasStart(module) ? 1 : 0);
      expect(pages.filter((route) => route.page === "race")).toHaveLength(race ? 1 : 0);
      expect(pages.flatMap((route) => (route.page === "algorithm" ? [route.algorithm] : []))).toEqual(Object.keys(slugs));
    }
    // One page per path: sorting's start page is home, so nothing else claims /.
    const paths = allRoutes.map(routePath);
    expect(new Set(paths).size).toBe(paths.length);
    expect(allRoutes.filter((route) => routePath(route) === "/")).toEqual([HOME]);
  });

  it.each(LANGS)("round-trips every page through its path in %s", (language) => {
    for (const route of allRoutes) expect(routeFromPath(pathIn(route, language))).toEqual(route);
  });

  it.each(LANGS)("rejects unknown slugs under every module in %s", (language) => {
    for (const module of MODULES) {
      const base = (language === "en" ? "" : "/es") + modulePages[module].base;
      expect(routeFromPath(`${base}/not-a-page`)).toBeNull();
      expect(routeFromPath(`${base}/race/extra`)).toBeNull();
      if (!modulePages[module].race) expect(routeFromPath(`${base}/race`)).toBeNull();
    }
  });

  it("ignores trailing slashes and rejects paths the site doesn't have", () => {
    expect(routeFromPath("/quick-sort/")).toEqual({ module: "sorting", page: "algorithm", algorithm: "quick" });
    expect(routeFromPath("/bogo-sort")).toBeNull();
    expect(routeFromPath("/about")).toBeNull();
    // Sorting's old paths are served by redirects (public/_redirects), not by the app.
    expect(routeFromPath("/sorting/quick-sort")).toBeNull();
    expect(routeFromPath("/sorting")).toBeNull();
    // Removed modules are gone.
    expect(routeFromPath("/pathfinding/a-star")).toBeNull();
    expect(routeFromPath("/dynamic-programming")).toBeNull();
    // A page that merely starts with "es" isn't Spanish.
    expect(routeFromPath("/estimate")).toBeNull();
  });

  it("writes sorting at the root and other modules under their base", () => {
    expect(routePath(HOME)).toBe("/");
    expect(routePath({ module: "sorting", page: "start" })).toBe("/");
    expect(routePath({ module: "sorting", page: "race" })).toBe("/race");
    expect(routePath({ module: "sorting", page: "algorithm", algorithm: "quick" })).toBe("/quick-sort");
    // The concept pages share /learn and have no start page: "start" lands on the first one.
    expect(routePath({ module: "graphs", page: "algorithm", algorithm: "topo" })).toBe("/learn/topological-sort");
    expect(routePath({ module: "structures", page: "algorithm", algorithm: "heap" })).toBe("/learn/binary-heap");
    expect(routePath({ module: "structures", page: "start" })).toBe("/learn/binary-search-tree");
    expect(routeFromPath("/learn")).toBeNull();
    expect(routeFromPath("/learn/kruskal")).toEqual({ module: "graphs", page: "algorithm", algorithm: "kruskal" });
    expect(routeFromPath("/learn/avl-tree")).toEqual({ module: "structures", page: "algorithm", algorithm: "avl" });
    expect(pathIn(HOME, "es")).toBe("/es");
    expect(pathIn({ module: "sorting", page: "race" }, "es")).toBe("/es/race");
    expect(pathIn({ module: "sorting", page: "algorithm", algorithm: "quick" }, "es")).toBe("/es/quick-sort");
  });

  it("types each module's algorithms", () => {
    // @ts-expect-error sorting has no bfs
    routePath({ module: "sorting", page: "algorithm", algorithm: "bfs" });
  });
});
