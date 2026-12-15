import { describe, expect, it } from "vitest";
import { readLocation } from "./urlState";

// Each module's own link.test.ts checks how its pages and params read.
describe("url state", () => {
  it("treats / as sorting's start page unless an old link picked an algorithm", () => {
    expect(readLocation("/", "")).toMatchObject({ isModuleStart: true, module: "sorting" });
    expect(readLocation("/", "?algo=quick")).toMatchObject({ link: { algorithm: "quick" }, isModuleStart: false, module: "sorting" });
  });

  it("opens a concept page on its algorithm, never at a start", () => {
    expect(readLocation("/learn/kruskal", "")).toMatchObject({ isModuleStart: false, module: "graphs", link: { algorithm: "kruskal" } });
  });

  it("lets the path win over legacy query parameters", () => {
    expect(readLocation("/merge-sort", "?algo=quick&view=race")).toMatchObject({
      link: { algorithm: "merge" },
      view: "single",
    });
  });

  it("ignores unknown or malformed values", () => {
    const location = readLocation("/", "?algo=bogo&size=37&input=shuffled&mode=blobs&speed=4&seed=-1&view=grid&race=quick");
    expect(location.link).toEqual({ params: {} });
    expect(location.speed).toBeUndefined();
    expect(location.view).toBeUndefined();
  });

  it("moves links with a dropped speed preset to the nearest kept one", () => {
    const speed = (query: string) => readLocation("/", query).speed;
    expect(speed("?speed=0.25x")).toBe("0.5x");
    expect(speed("?speed=16x")).toBe("8x");
    expect(speed("?speed=max")).toBe("8x");
    expect(speed("?speed=4x")).toBe("4x");
  });

  it("ignores a speed that was never a preset", () => {
    const speed = (query: string) => readLocation("/", query).speed;
    expect(speed("?speed=3x")).toBeUndefined();
    expect(speed("?speed=constructor")).toBeUndefined();
    expect(speed("?speed=toString")).toBeUndefined();
  });

  it("keeps the valid values when some are wrong", () => {
    expect(readLocation("/", "?algo=quick&size=abc").link).toEqual({ algorithm: "quick", params: {} });
  });

  it("only lets the open module read the query", () => {
    // Sorting's params (size, seed) mean nothing to graphs, which is open here.
    expect(readLocation("/learn/kruskal", "?size=10&seed=1").link.params).toEqual({});
  });
});
