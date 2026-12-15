/**
 * Each module's link, through its own code and no browser: the link is read,
 * the module's state is built from it, and the link is written back from that
 * state (#128). Every expected query here is what the app wrote before the
 * link codecs moved into the modules, so old shared links keep opening the same run.
 */
import { describe, expect, it } from "vitest";
import { createAppStore, type StoreState } from "@/appStore";
import { searchFor } from "@/navigation";
import { readLocation } from "@/urlState";
import { MODULES, moduleOf, modulePages, routeFromPath, type ModuleId } from "@/routes";

// A phone held upright: the size every captured link was made on.
const open = (path: string, query = "") =>
  createAppStore({ url: readLocation(path, query), isMobile: true, isPortrait: true, theme: "dark" }).getState();

/** Opens a link and writes the link back from the state it opened. */
const reopened = (path: string, query: string) => searchFor(open(path, query));

/** The state a page opens on without a query, to compare fallbacks with. */
const defaults = (path: string): StoreState => open(path);

/**
 * Full links each module writes, as the app wrote them before #128: an algorithm page,
 * and the race if the module has one. A module in the registry without them fails below.
 */
const ROUND_TRIPS: Partial<Record<ModuleId, [path: string, query: string][]>> = {
  sorting: [
    ["/heap-sort", "?size=20&input=reversed&mode=bars&speed=2x&seed=1lka0qk&race=shell%2Cquick%2Cheap"],
    ["/race", "?size=10&input=fewUnique&mode=bars&seed=35afkg&race=insertion%2Cmerge"],
    ["/quick-sort", "?size=40&input=random&mode=dots&palette=state&seed=35afkg&race=insertion%2Cmerge"],
    ["/quick-sort", "?size=100&input=random&mode=bars&view=show&style=dots&seed=35afkg&race=insertion%2Cmerge"],
  ],
  graphs: [
    ["/learn/topological-sort", "?graph=AloGAABCW1G2gj67j9M66NMJAAIHBAIHBQMFBAMDAAEHAwIBAQMFAQIDAQUD&nodes=small&layout=random&speed=2x"],
  ],
  structures: [
    ["/learn/avl-tree", "?ops=i50.i30.i20.i70.i80.i75.i40&values=large&order=ascending&speed=2x"],
  ],
};

describe.each(MODULES)("%s link", (module) => {
  it("round-trips a full link of every page kind it writes", () => {
    const links = ROUND_TRIPS[module];
    expect(links, `${module} needs round-trip links in ROUND_TRIPS`).toBeDefined();
    const pages = new Set(links!.map(([path]) => routeFromPath(path)).map((route) => moduleOf(route!) === module && route!.page));
    expect(pages.has("algorithm"), `${module} needs an algorithm page in ROUND_TRIPS`).toBe(true);
    expect(pages.has("race"), `${module} needs its race page in ROUND_TRIPS`).toBe(modulePages[module].race);
    for (const [path, query] of links!) expect(reopened(path, query), path + query).toBe(query);
  });
});

describe("sorting link", () => {
  it("falls back to the defaults on values it doesn't have", () => {
    const s = open("/heap-sort", "?size=37&input=shuffled&mode=blobs&speed=4&seed=-1&race=quick");
    const d = defaults("/heap-sort");
    expect(s.sorting).toMatchObject({ size: d.sorting.size, inputOrder: "random", displayMode: "bars", racers: d.sorting.racers });
    expect(s.speedPreset).toBe(d.speedPreset);
  });

  it("keeps racers unique and in order, and rejects too few or too many", () => {
    const racers = (race: string) => open("/race", `?race=${race}`).sorting.racers;
    const d = defaults("/race").sorting.racers;
    expect(racers("merge,bubble,merge")).toEqual(["bubble", "merge"]);
    expect(racers("quick")).toEqual(d);
    expect(racers("selection,insertion,bubble,cocktail,shell")).toEqual(d);
    expect(racers("bfs,dfs")).toEqual(d);
  });
});

describe("graphs link", () => {
  it("falls back to the defaults on values it doesn't have", () => {
    const s = open("/learn/kruskal", "?graph=***&nodes=huge&layout=star&race=prim");
    const d = defaults("/learn/kruskal");
    expect(s.graphs).toMatchObject({ size: d.graphs.size, preset: "random", racers: d.graphs.racers });
  });
});

describe("structures link", () => {
  it("falls back to the defaults on values it doesn't have", () => {
    const s = open("/learn/avl-tree", "?ops=x1&values=huge&order=shuffled");
    expect(s.structures).toMatchObject({ size: defaults("/learn/avl-tree").structures.size, preset: "example" });
  });
});

