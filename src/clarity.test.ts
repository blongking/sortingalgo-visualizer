import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Tests run in Node: give the module the few browser pieces it touches.
let appended: { src?: string }[] = [];
let storage: Record<string, string> = {};

beforeEach(() => {
  appended = [];
  storage = {};
  vi.resetModules();
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", {
    createElement: () => ({}),
    head: { appendChild: (el: { src?: string }) => appended.push(el) },
  });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, value: string) => (storage[key] = value),
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** What was queued for Clarity, as plain arrays. */
const queue = () => (window.clarity?.q ?? []).map((args) => Array.from(args as ArrayLike<unknown>));

describe("clarity", () => {
  it("does nothing without a project ID", async () => {
    vi.stubEnv("VITE_CLARITY_ID", "");
    const { hasClarity, startClarity, tagClarity, updateClarityConsent } = await import("./clarity");
    startClarity();
    tagClarity("variant", "wheel");
    updateClarityConsent("granted");
    expect(hasClarity).toBe(false);
    expect(window.clarity).toBeUndefined();
    expect(appended).toEqual([]);
  });

  it("loads the tag once and sends denied consent when the visitor hasn't answered", async () => {
    vi.stubEnv("VITE_CLARITY_ID", "abc123");
    const { hasClarity, startClarity } = await import("./clarity");
    startClarity();
    startClarity();
    expect(hasClarity).toBe(true);
    expect(appended.map((el) => el.src)).toEqual(["https://www.clarity.ms/tag/abc123"]);
    expect(queue()).toEqual([["consentv2", { ad_Storage: "denied", analytics_Storage: "denied" }]]);
  });

  it("sends the stored answer on load, the new answer later, and the session tags", async () => {
    vi.stubEnv("VITE_CLARITY_ID", "abc123");
    storage["analytics-consent"] = "granted";
    const { startClarity, tagClarity, updateClarityConsent } = await import("./clarity");
    tagClarity("variant", "spiral");
    startClarity();
    updateClarityConsent("denied");
    expect(queue()).toEqual([
      ["consentv2", { ad_Storage: "denied", analytics_Storage: "granted" }],
      ["set", "variant", "spiral"],
      ["consentv2", { ad_Storage: "denied", analytics_Storage: "denied" }],
    ]);
  });
});
