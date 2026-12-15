import { describe, expect, it } from "vitest";
import { allRoutes, HOME, type Route } from "@/routes";
import { renderPage, sitemap } from "./render";
import { existsSync, readFileSync } from "node:fs";
import { allContentDates, contentDate } from "./contentDates";
import { STATIC_PAGES } from "./staticPages";
import template from "../../index.html?raw";

type ListItem = { position: number; name: string; item: string };

const jsonLd = (html: string): { "@type": string; itemListElement?: ListItem[]; dateModified?: string }[] =>
  JSON.parse(html.match(/<script type="application\/ld\+json" id="structured-data">(.*?)<\/script>/s)![1]);

/** The names in the visible trail, in order. */
const visibleTrail = (html: string): string[] => {
  const nav = html.match(/<nav aria-label="Breadcrumb"[^>]*>(.*?)<\/nav>/s)?.[1];
  if (!nav) return [];
  return [...nav.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map((li) =>
    li[1].replace(/<span aria-hidden="true">›<\/span>/, "").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").trim()
  );
};

const isHome = (route: Route) => route.module === HOME.module && route.page === HOME.page;

describe("breadcrumb", () => {
  it("shows the same trail on the page as in its BreadcrumbList", () => {
    for (const route of allRoutes) {
      const html = renderPage(template, route);
      const list = jsonLd(html).find((d) => d["@type"] === "BreadcrumbList");
      if (isHome(route)) {
        expect(list).toBeUndefined();
        expect(visibleTrail(html)).toEqual([]);
        continue;
      }
      expect(list!.itemListElement!.length).toBeGreaterThanOrEqual(2);
      expect(visibleTrail(html)).toEqual(list!.itemListElement!.map((step) => step.name));
      expect(html).toMatch(/<span aria-current="page"/);
    }
  });

  it("starts every trail at home", () => {
    const html = renderPage(template, { module: "sorting", page: "algorithm", algorithm: "quick" });
    const list = jsonLd(html).find((d) => d["@type"] === "BreadcrumbList")!;
    expect(list.itemListElement!.map((step) => step.name)).toEqual(["SortingAlgo", "Quick Sort"]);
    expect(html).toMatch(/<nav aria-label="Breadcrumb"[^>]*>.*?<a[^>]*href="\/"[^>]*>SortingAlgo<\/a>/s);
  });
});

describe("content dates", () => {
  it("are real dates, none in the future", () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const date of [...allContentDates(), ...Object.values(STATIC_PAGES)]) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(date))).toBe(false);
      expect(date <= today).toBe(true);
    }
  });

  it("go into the sitemap and each page's dateModified", () => {
    const xml = sitemap();
    expect(xml).toContain(`<loc>https://sortingalgo.com/quick-sort</loc><lastmod>${contentDate({ module: "sorting", page: "algorithm", algorithm: "quick" })}</lastmod>`);
    const html = renderPage(template, { module: "structures", page: "algorithm", algorithm: "avl" });
    expect(jsonLd(html).find((d) => d["@type"] === "LearningResource")!.dateModified).toBe(contentDate({ module: "structures", page: "algorithm", algorithm: "avl" }));
  });

  it("list every static data page in the sitemap, at the URL its own canonical names", () => {
    const xml = sitemap();
    for (const [path, date] of Object.entries(STATIC_PAGES)) {
      const file = `public${path}index.html`;
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file, "utf8")).toContain(`<link rel="canonical" href="https://sortingalgo.com${path}" />`);
      expect(xml).toContain(`<loc>https://sortingalgo.com${path}</loc><lastmod>${date}</lastmod>`);
    }
  });
});
