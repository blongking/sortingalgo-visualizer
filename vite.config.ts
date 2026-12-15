import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// vitest/config re-exports Vite's defineConfig with the `test` options typed.
import { configDefaults, defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import { prerender } from "./vite-plugin-prerender.ts";
import { langText, type Lang } from "./vite-plugin-lang.ts";

// The language this build carries. The main build is English; the prerender runs one more build per
// other language (SITE_LANG=es) and gives each page the bundle of its own language.
const SITE_LANG = (process.env.SITE_LANG ?? "en") as Lang;

/**
 * Everything a page needs before it starts goes in one chunk. Left alone, the bundler cuts code that
 * both the first load and a lazy chunk use into many small shared chunks (24 files on 17 Nov 2026),
 * and many small files compress worse than one: about 5 KB more brotli on the first load. This finds
 * the modules the entry imports statically, directly or not, and keeps them together; what's loaded
 * with import() keeps its own chunks.
 */
const firstLoad = new Set<string>();
const firstLoadChunk = (): Plugin => ({
  name: "first-load-chunk",
  apply: "build",
  buildEnd() {
    firstLoad.clear();
    const queue = [...this.getModuleIds()].filter((id) => this.getModuleInfo(id)?.isEntry);
    for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
      if (firstLoad.has(id)) continue;
      firstLoad.add(id);
      queue.push(...(this.getModuleInfo(id)?.importedIds ?? []));
    }
  },
});

export default defineConfig({
  plugins: [
    langText(SITE_LANG),
    react(),
    tailwindcss(),
    firstLoadChunk(),
    // The other languages' builds only make assets: the main build prerenders every page.
    SITE_LANG === "en" && prerender(),
  ],
  build: {
    // What a page loads first is checked by `make size` (scripts/bundle-size.mjs); the entry chunk alone is ~410 kB raw.
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: "app", test: (id: string) => firstLoad.has(id) }] } },
    },
  },
  test: {
    // Agent worktrees live under .claude/ and carry their own copy of the tests; e2e/ is Playwright.
    exclude: [...configDefaults.exclude, ".claude/**", "e2e/**"],
    // The /learn modules' slices load on demand in the app; tests get every module from the start.
    setupFiles: ["src/test-setup.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
