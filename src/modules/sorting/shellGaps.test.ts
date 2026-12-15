import { describe, expect, it } from "vitest";
import { createAppStore } from "@/appStore";
import { href } from "@/routes";
import { readLocation } from "@/urlState";
import { seededRandom } from "@/utils/random";
import { generateItems } from "./generateItems";
import { sortingLink } from "./link";
import { gapRules, gapsFor } from "./shellGaps";
import { shellSortWith } from "./shellSort";
import { Timeline } from "./timeline";
import type { InputOrder } from "./types";

const orders: InputOrder[] = ["random", "nearlySorted", "reversed", "sorted", "fewUnique"];
const swaps = (t: Timeline) => t.frameAt(t.length - 1).stats.swaps;
const open = (search: string) =>
  createAppStore({ url: readLocation(href({ module: "sorting", page: "algorithm", algorithm: "shell" }), search), isMobile: false, isPortrait: false, theme: "dark" });

describe("gap sequences", () => {
  it("are largest first, below n, and end at 1", () => {
    for (const rule of gapRules) {
      for (const n of [2, 3, 10, 40, 200, 1000]) {
        const gaps = gapsFor(rule, n);
        expect(gaps[gaps.length - 1]).toBe(1);
        expect(gaps[0]).toBeLessThan(n);
        expect([...gaps].sort((a, b) => b - a)).toEqual(gaps);
      }
    }
  });

  it("match the published sequences", () => {
    expect(gapsFor("halving", 40)).toEqual([20, 10, 5, 2, 1]);
    expect(gapsFor("knuth", 200)).toEqual([121, 40, 13, 4, 1]);
    expect(gapsFor("ciura", 200)).toEqual([132, 57, 23, 10, 4, 1]);
  });
});

describe.each(gapRules)("shell sort with %s gaps", (rule) => {
  it.each(orders)("sorts %s input", (order) => {
    const items = generateItems(60, order, seededRandom(3));
    const t = new Timeline(shellSortWith(rule), items);
    const last = t.frameAt(t.length - 1);
    expect(last.order.map((id) => t.values[id])).toEqual([...items].sort((a, b) => a - b));
  });
});

describe("gaps in a link and in state", () => {
  it("reads and writes gaps=, leaving halving out", () => {
    expect(sortingLink.read(new URLSearchParams("gaps=ciura"))).toEqual({ gaps: "ciura" });
    expect(sortingLink.read(new URLSearchParams("gaps=nope"))).toEqual({});
  });

  it("sorts the same array again when the sequence changes, and a link opens with it", () => {
    const app = open("size=200&seed=2");
    const before = app.getState().sorting;
    expect(before.gaps).toBe("halving");
    app.getState().actions.sorting.setGaps("ciura");
    const after = app.getState().sorting;
    expect(after.run.values).toEqual(before.run.values);
    expect(swaps(after.run)).toBeLessThan(swaps(before.run));
    expect(open("gaps=knuth&size=50&seed=2").getState().sorting.gaps).toBe("knuth");
  });
});
