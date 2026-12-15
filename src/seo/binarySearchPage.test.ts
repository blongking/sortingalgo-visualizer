import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The stepper on /learn/binary-search/ is a plain browser script (public/learn/binary-search/demo.js).
// Load its pure functions the way a CommonJS module would, and check them on every small array.
type Demo = {
  VALUES: number[];
  start: (values: number[]) => { done: boolean; probes: number; found: number };
  step: (s: ReturnType<Demo["start"]>, values: number[], target: number) => ReturnType<Demo["start"]>;
  maxProbes: (n: number) => number;
  linearProbes: (values: number[], target: number) => number;
};
const load = (): Demo => {
  const mod = { exports: {} as unknown };
  new Function("module", readFileSync("public/learn/binary-search/demo.js", "utf8"))(mod);
  return mod.exports as Demo;
};
const run = (d: Demo, values: number[], target: number) => {
  let s = d.start(values);
  while (!s.done) s = d.step(s, values, target);
  return s;
};

describe("binary search page", () => {
  const d = load();

  it("finds every present value and rules out every absent one, within log2 n + 1 probes", () => {
    for (let n = 1; n <= 300; n++) {
      const values = Array.from({ length: n }, (_, i) => 2 * i + 1);
      for (let target = 0; target <= 2 * n; target++) {
        const s = run(d, values, target);
        const present = target % 2 === 1;
        expect(s.found >= 0).toBe(present);
        if (present) expect(values[s.found]).toBe(target);
        expect(s.probes).toBeLessThanOrEqual(d.maxProbes(n));
      }
    }
  });

  it("states the page's numbers: 30 probes for a billion values, linear counts the position or every value", () => {
    expect([10, 100, 1000, 1e6, 1e9].map(d.maxProbes)).toEqual([4, 7, 10, 20, 30]);
    expect(d.linearProbes(d.VALUES, 3)).toBe(1);
    expect(d.linearProbes(d.VALUES, 50)).toBe(d.VALUES.length);
  });

  it("gives both languages the same demo text keys", () => {
    const keys = (path: string) => {
      const m = readFileSync(path, "utf8").match(/<script type="application\/json" id="demo-text">(.*?)<\/script>/s);
      return Object.keys(JSON.parse(m![1])).sort();
    };
    expect(keys("public/es/learn/binary-search/index.html")).toEqual(keys("public/learn/binary-search/index.html"));
  });
});
