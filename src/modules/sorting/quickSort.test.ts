import { describe, expect, it } from "vitest";
import { createAppStore } from "@/appStore";
import { engines } from "@/modules/engine";
import { href } from "@/routes";
import { readLocation } from "@/urlState";
import { EXAMPLE_SPEED, stateFor, within } from "@/modules/testing";
import { seededRandom } from "@/utils/random";
import { generateItems } from "./generateItems";
import { sortingLink } from "./link";
import { pivotRules } from "./pivotRules";
import { quickSortWith } from "./quickSort";
import { Timeline } from "./timeline";
import type { InputOrder } from "./types";

const orders: InputOrder[] = ["random", "nearlySorted", "reversed", "sorted", "fewUnique"];
const run = (rule: (typeof pivotRules)[number], items: readonly number[]) => new Timeline(quickSortWith(rule), items);
const comparisons = (timeline: Timeline) => timeline.frameAt(timeline.length - 1).stats.comparisons;

describe.each(pivotRules)("quick sort with the %s pivot", (rule) => {
  it.each(orders)("sorts %s input, with every value in its final place", (order) => {
    const items = generateItems(40, order, seededRandom(7));
    const timeline = run(rule, items);
    const last = timeline.frameAt(timeline.length - 1);
    expect(last.order.map((id) => timeline.values[id])).toEqual([...items].sort((a, b) => a - b));
    expect(last.done).toHaveLength(items.length);
  });

  it("replays the same run for the same array", () => {
    const items = generateItems(40, "random", seededRandom(3));
    expect(run(rule, items).stepAt(5)).toEqual(run(rule, items).stepAt(5));
    expect(comparisons(run(rule, items))).toBe(comparisons(run(rule, items)));
  });
});

describe("what the pivot rule changes", () => {
  const sorted = generateItems(40, "sorted", seededRandom(1));

  it("makes sorted input quadratic for the first and last values, and near n log n for the others", () => {
    const worst = (40 * 39) / 2;
    expect(comparisons(run("last", sorted))).toBe(worst);
    expect(comparisons(run("first", sorted))).toBe(worst);
    for (const rule of ["middle", "median", "random"] as const) expect(comparisons(run(rule, sorted))).toBeLessThan(worst / 3);
  });

  it("marks the pivot, then swaps it to the end of its range, only when it isn't already there", () => {
    const items = generateItems(10, "random", seededRandom(2));
    const last = run("last", items);
    expect(last.stepAt(1)).toMatchObject({ type: "highlight", pivot: 9 });
    expect(last.stepAt(2)?.type).toBe("compare");
    const first = run("first", items);
    expect(first.stepAt(1)).toMatchObject({ type: "highlight", pivot: 0 });
    expect(first.stepAt(2)).toMatchObject({ type: "swap", i: 0, j: 9 });
  });
});

describe("the pivot in a link and in state", () => {
  it("reads and writes pivot=, leaving the default out", () => {
    expect(sortingLink.read(new URLSearchParams("pivot=median"))).toEqual({ pivot: "median" });
    expect(sortingLink.read(new URLSearchParams("pivot=nonsense"))).toEqual({});
    expect(sortingLink.write({ pivot: "random" }, EXAMPLE_SPEED)).toContain("pivot=random");
  });

  it("goes in the link only on quick sort, and only when it isn't the default", () => {
    const state = (algorithm: "quick" | "heap", pivot: "last" | "median") =>
      within("sorting", { algorithm, pivot })(stateFor("sorting", "single", false));
    expect(engines.sorting.search(state("quick", "median"))).toContain("pivot=median");
    expect(engines.sorting.search(state("quick", "last"))).not.toContain("pivot");
    expect(engines.sorting.search(state("heap", "median"))).not.toContain("pivot");
  });

  it("sorts the same array again when the rule changes, and a link opens with the rule", () => {
    const app = createAppStore({ url: readLocation(href({ module: "sorting", page: "algorithm", algorithm: "quick" }), "input=sorted&size=40"), isMobile: false, isPortrait: false, theme: "dark" });
    const before = app.getState().sorting;
    const lastRule = comparisons(before.run);
    app.getState().actions.sorting.setPivot("median");
    const after = app.getState().sorting;
    expect(after.pivot).toBe("median");
    expect([after.seed, after.inputId]).toEqual([before.seed, before.inputId]);
    expect(after.run.values).toEqual(before.run.values);
    expect(comparisons(after.run)).toBeLessThan(lastRule);

    const reopened = createAppStore({ url: readLocation(href({ module: "sorting", page: "algorithm", algorithm: "quick" }), "pivot=first&seed=1&size=40"), isMobile: false, isPortrait: false, theme: "dark" });
    expect(reopened.getState().sorting.pivot).toBe("first");
  });
});
