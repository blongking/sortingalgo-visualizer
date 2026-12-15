import { describe, expect, it } from "vitest";
import { createAppStore, selectLastIndex } from "@/appStore";
import { engines } from "@/modules/engine";
import { applyRoute, routeFor } from "@/navigation";
import { allRoutes, HOME, href, moduleOf, type Route } from "@/routes";
import { readLocation } from "@/urlState";

const storeAt = (route: Route) =>
  createAppStore({ url: readLocation(href(route), ""), isMobile: false, isPortrait: false, theme: "dark" });

const modulePages = allRoutes;
// Each page is opened from somewhere else: home (sorting's start page), and a page of another module.
const elsewhere = (route: Route): Route =>
  allRoutes.find((other) => other.page === "algorithm" && other.module !== moduleOf(route))!;

const label = (route: Route) => href(route);

describe.each(["home", "another module"])("applyRoute from %s", (from) => {
  it.each(modulePages.map((route) => [label(route), route] as const))("opens %s", (_, route) => {
    const app = storeAt(from === "home" ? HOME : elsewhere(route));
    applyRoute(app, route);
    const s = app.getState();
    expect(routeFor(s)).toEqual(route);
    expect(s.isModuleStart).toBe(route.page === "start");
    expect(s.module).toBe(route.module);
    expect(s.view).toBe(route.page === "race" ? "race" : "single");
    if (route.page === "algorithm") expect(engines[route.module].current(s)).toBe(route.algorithm);
  });
});

describe("applyRoute", () => {
  it.each(modulePages.map((route) => [label(route), route] as const))(
    "leaves the run alone when %s is already on screen",
    (_, route) => {
      const app = storeAt(route);
      const last = selectLastIndex(app.getState());
      app.getState().seek(Math.floor(last / 2));
      const frame = app.getState().frameIndex;
      expect(frame).toBeGreaterThan(0);
      applyRoute(app, route);
      expect(app.getState().frameIndex).toBe(frame);
      expect(routeFor(app.getState())).toEqual(route);
    },
  );

  it("goes back home (sorting's start page) from any page", () => {
    for (const route of modulePages) {
      const app = storeAt(route);
      applyRoute(app, HOME);
      expect(app.getState().module, href(route)).toBe("sorting");
      expect(app.getState().isModuleStart).toBe(true);
      expect(app.getState().view).toBe("single");
      expect(routeFor(app.getState())).toEqual(HOME);
    }
  });

  it("opens a module's start page with the algorithm it last had", () => {
    const app = storeAt({ module: "sorting", page: "algorithm", algorithm: "heap" });
    applyRoute(app, { module: "graphs", page: "algorithm", algorithm: "topo" });
    applyRoute(app, { module: "sorting", page: "start" });
    expect(app.getState().sorting.algorithm).toBe("heap");
    expect(app.getState().isModuleStart).toBe(true);
  });

  it("sends a concept module's start (it has none) to its first page", () => {
    const app = storeAt({ module: "sorting", page: "algorithm", algorithm: "quick" });
    applyRoute(app, { module: "structures", page: "start" });
    expect(routeFor(app.getState())).toEqual({ module: "structures", page: "algorithm", algorithm: "bst" });
    expect(app.getState().isModuleStart).toBe(false);
  });
});
