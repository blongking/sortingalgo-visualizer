import { beforeEach, describe, expect, it, vi } from "vitest";
import { firstViewVariant } from "./firstView";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  vi.stubGlobal("navigator", { webdriver: false });
});

describe("the first-view A/B test", () => {
  it("splits bare arrivals between bars, wheel and spiral", () => {
    expect(firstViewVariant("", () => 0)).toBe("bars");
    store.clear();
    expect(firstViewVariant("", () => 0.5)).toBe("wheel");
    store.clear();
    expect(firstViewVariant("", () => 0.99)).toBe("spiral");
  });

  it("keeps a visitor's variant on later visits", () => {
    expect(firstViewVariant("", () => 0.99)).toBe("spiral");
    expect(firstViewVariant("", () => 0)).toBe("spiral");
  });

  it("leaves links that name a shape or open Show alone", () => {
    for (const search of ["?mode=numbers", "?style=wheel", "?view=show"]) expect(firstViewVariant(search)).toBeNull();
  });

  it("can be forced with ?variant=, even under automation", () => {
    vi.stubGlobal("navigator", { webdriver: true });
    expect(firstViewVariant("?variant=wheel")).toBe("wheel");
    expect(firstViewVariant("")).toBeNull();
  });
});
