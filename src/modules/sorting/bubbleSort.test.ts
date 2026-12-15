import { describe, expect, it } from "vitest";
import { createAppStore } from "@/appStore";
import { href } from "@/routes";
import { readLocation } from "@/urlState";
import { seededRandom } from "@/utils/random";
import { bubbleSortWith } from "./bubbleSort";
import { generateItems } from "./generateItems";
import { sortingLink } from "./link";
import { Timeline } from "./timeline";
import type { InputOrder } from "./types";

const orders: InputOrder[] = ["random", "nearlySorted", "reversed", "sorted", "fewUnique"];
const run = (earlyExit: boolean, items: readonly number[]) => new Timeline(bubbleSortWith(earlyExit), items);
const comparisons = (timeline: Timeline) => timeline.frameAt(timeline.length - 1).stats.comparisons;
const open = (search: string) =>
  createAppStore({ url: readLocation(href({ module: "sorting", page: "algorithm", algorithm: "bubble" }), search), isMobile: false, isPortrait: false, theme: "dark" });

describe.each([true, false])("bubble sort with early exit %s", (earlyExit) => {
  it.each(orders)("sorts %s input", (order) => {
    const items = generateItems(30, order, seededRandom(5));
    const timeline = run(earlyExit, items);
    const last = timeline.frameAt(timeline.length - 1);
    expect(last.order.map((id) => timeline.values[id])).toEqual([...items].sort((a, b) => a - b));
    expect(last.done).toHaveLength(items.length);
  });
});

describe("what early exit changes", () => {
  const n = 40;
  const sorted = generateItems(n, "sorted", seededRandom(1));

  it("ends a sorted array after one pass, or makes every pass when it is off", () => {
    expect(comparisons(run(true, sorted))).toBe(n - 1);
    expect(comparisons(run(false, sorted))).toBe((n * (n - 1)) / 2);
  });

  it("changes nothing on a reversed array, which never has a pass without swaps", () => {
    const reversed = generateItems(n, "reversed", seededRandom(1));
    expect(comparisons(run(true, reversed))).toBe(comparisons(run(false, reversed)));
  });
});

describe("early exit in a link and in state", () => {
  it("reads and writes early=off, leaving the default out", () => {
    expect(sortingLink.read(new URLSearchParams("early=off"))).toEqual({ earlyExit: false });
    expect(sortingLink.read(new URLSearchParams("early=on"))).toEqual({});
    expect(sortingLink.write({ earlyExit: false }, { speed: 1 } as never)).toContain("early=off");
  });

  it("sorts the same array again when the setting changes, and a link opens with it off", () => {
    const app = open("input=sorted&size=40&seed=1");
    const before = app.getState().sorting;
    expect(before.earlyExit).toBe(true);
    app.getState().actions.sorting.setEarlyExit(false);
    const after = app.getState().sorting;
    expect(after.earlyExit).toBe(false);
    expect(after.run.values).toEqual(before.run.values);
    expect(comparisons(after.run)).toBeGreaterThan(comparisons(before.run));
    expect(open("early=off&seed=1&size=40").getState().sorting.earlyExit).toBe(false);
  });
});
