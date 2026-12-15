import { describe, expect, it } from "vitest";
import { sortAlgorithms } from "./generators";
import { recordRun, Timeline } from "./timeline";
import type { SortAlgorithm, Step } from "./types";
import { generateItems } from "./generateItems";
import { seededRandom } from "@/utils/random";

const items = generateItems(40, "random", seededRandom(7));

/** The algorithm, noting a copy of every step it yields while a Timeline records it. */
const watched = (algorithm: SortAlgorithm) => {
  const steps: Step[] = [];
  const wrapped: SortAlgorithm = function* (arr) {
    for (const step of algorithm(arr)) {
      steps.push(structuredClone(step));
      yield step;
    }
  };
  return { wrapped, steps };
};

describe.each(Object.entries(sortAlgorithms))("%s sort, packed", (_, algorithm) => {
  it("gives back every step exactly as the algorithm yielded it", () => {
    const { wrapped, steps: yielded } = watched(algorithm);
    const run = new Timeline(wrapped, items);
    expect(run.length).toBe(yielded.length + 2);
    for (let k = 0; k < yielded.length; k++) {
      // Packing drops `undefined` fields, so compare without them.
      expect(run.stepAt(k + 1)).toEqual(JSON.parse(JSON.stringify(yielded[k])));
    }
    expect(run.stepAt(run.length - 1)).toEqual({ type: "finish" });
  });

  it("rebuilds the same frame however it gets there", () => {
    const forward = new Timeline(algorithm, items);
    const frames = Array.from({ length: forward.length }, (_, i) => forward.frameAt(i));
    // Jumping straight to a frame (from a checkpoint) gives the same frame as playing up to it.
    const jumps = new Timeline(algorithm, items);
    for (const i of [forward.length - 1, 0, Math.floor(forward.length / 2), 1, forward.length - 2]) {
      expect(jumps.frameAt(i)).toEqual(frames[i]);
    }
    expect(jumps.valuesAt(forward.length - 1)).toEqual([...items].sort((a, b) => a - b));
  });
});

describe("a long run", () => {
  // 200 reversed items: insertion sort takes about 40,000 steps, 78 checkpoints, and records in a few ms.
  const big = generateItems(200, "reversed", seededRandom(1));

  it("crosses many checkpoints and still lands on the sorted array", () => {
    const run = new Timeline(sortAlgorithms.insertion, big);
    expect(run.length).toBeGreaterThan(512 * 50);
    expect(run.valuesAt(run.length - 1)).toEqual([...big].sort((a, b) => a - b));
    expect(run.capped).toBe(false);
  });

  it("stops at its step cap, finishes, and says it was cut short", () => {
    const run = new Timeline(sortAlgorithms.bubble, big, 1000);
    expect(run.length).toBe(1000 + 2);
    expect(run.capped).toBe(true);
    expect(run.stepAt(run.length - 1)).toEqual({ type: "finish" });
  });

  it("packs into typed arrays a worker can transfer", () => {
    // Merge sort: thousands of steps across several checkpoints, recorded in a few ms.
    const packed = recordRun(sortAlgorithms.merge, big);
    expect(packed.steps).toBeInstanceOf(Int32Array);
    expect(packed.offsets).toBeInstanceOf(Uint32Array);
    // Rebuilt from the packed data alone, it's the same run.
    const run = new Timeline(structuredClone(packed));
    const direct = new Timeline(sortAlgorithms.merge, big);
    expect(run.length).toBe(direct.length);
    expect(run.length).toBeGreaterThan(512 * 4);
    expect(run.totalOps).toBe(direct.totalOps);
    const middle = Math.floor(run.length / 2);
    expect(run.frameAt(middle)).toEqual(direct.frameAt(middle));
  });
});

describe("a pending run", () => {
  it("is the input alone until the whole run arrives", async () => {
    const whole = new Timeline(sortAlgorithms.merge, items);
    const pending = Timeline.pending(items, Promise.resolve(whole));
    expect(pending.length).toBe(1);
    expect(pending.totalOps).toBe(0);
    expect(pending.valuesAt(0)).toEqual(items);
    expect(pending.frameAt(5)).toEqual(whole.frameAt(0));
    expect(await pending.ready).toBe(whole);
    expect(whole.ready).toBeNull();
  });
});
