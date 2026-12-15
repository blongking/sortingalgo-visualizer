import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_URL } from "@/routes";
import { STATIC_PAGES } from "./staticPages";

/** Every public/**\/index.html, as the path the site serves it at (with the trailing slash). */
const staticFiles = (dir = "public", out: string[] = []): string[] => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) staticFiles(full, out);
    else if (entry.name === "index.html") out.push(`/${path.relative("public", path.dirname(full)).split(path.sep).join("/")}/`);
  }
  return out;
};

describe("static pages' URL convention", () => {
  it("lists every static page in the sitemap's source, each with a trailing slash", () => {
    expect(Object.keys(STATIC_PAGES).sort()).toEqual(staticFiles().sort());
    for (const page of Object.keys(STATIC_PAGES)) expect(page.endsWith("/")).toBe(true);
  });

  it("gives each static page a canonical URL equal to its sitemap URL", () => {
    for (const page of Object.keys(STATIC_PAGES)) {
      const file = path.join("public", page, "index.html");
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file, "utf8")).toContain(`<link rel="canonical" href="${SITE_URL}${page}" />`);
    }
  });
});
