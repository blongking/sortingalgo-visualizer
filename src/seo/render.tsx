import { renderToString } from "react-dom/server";
import { Page } from "@/Page";
import { allRoutes, href, isTranslated, MODULES, pathIn, SITE_URL, type Route } from "@/routes";
import { manifests } from "@/modules/manifests";
import { contentDate } from "./contentDates";
import { STATIC_PAGES } from "./staticPages";
import { renderHead } from "./head";
import { SITE_NAME } from "./pages";
import { loadModuleContent } from "@/modules/contents";

// The prerender renders every module's pages, so it loads every module's content first (#70).
await Promise.all(MODULES.map(loadModuleContent));

/**
 * Build-time entry (see vite-plugin-prerender.ts): one static HTML file per
 * page. The build loads it once per language; `href` gives each page's path
 * in that language.
 */

export { allRoutes, href };

const ROOT = '<div id="root"></div>';

/**
 * The page's HTML: its own head, plus inside #root the same tree the app
 * renders first (src/Page.tsx), so the app hydrates it in place (#140): a
 * visualizer page has an empty stage with its article below it, and the
 * landing page is all content.
 */
export const renderPage = (template: string, route: Route): string => {
  if (!template.includes(ROOT)) throw new Error(`index.html is missing ${ROOT}`);
  return renderHead(template, route).replace(ROOT, `<div id="root">${renderToString(<Page route={route} />)}</div>`);
};

export const sitemap = (): string => {
  // Spanish pages are listed once their module is translated.
  const pages = [
    ...allRoutes.map((route) => ({ route, path: pathIn(route, "en") })),
    ...allRoutes.filter((route) => isTranslated(route)).map((route) => ({ route, path: pathIn(route, "es") })),
  ];
  const urls = pages
    // No <priority>: Google ignores it.
    // <lastmod> is when the page's content changed (./contentDates.ts), not the build date.
    .map(({ route, path }) => `  <url><loc>${SITE_URL}${path === "/" ? "/" : path}</loc><lastmod>${contentDate(route)}</lastmod></url>`)
    .concat(Object.entries(STATIC_PAGES).map(([path, date]) => `  <url><loc>${SITE_URL}${path}</loc><lastmod>${date}</lastmod></url>`))
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

export const robots = (): string => `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * 404.html: Cloudflare Pages serves it, with status 404, for any path the build didn't write. Without it,
 * Pages falls back to SPA mode and answers unknown URLs with the home page and a 200. It is plain HTML
 * styled with the app's stylesheet and theme tokens, without the app's script, so it never hydrates into
 * another page. It lists every sorting algorithm so a mistyped or old link is one click from the right page.
 */
export const notFoundPage = (template: string): string => {
  const sorts = allRoutes.flatMap((route) => {
    if (route.page !== "algorithm" || route.module !== "sorting") return [];
    const { crumb } = manifests.sorting.seo.algorithm(route.algorithm);
    return [`<li><a href="${pathIn(route, "en")}" style="color:var(--color-primary)">${escapeHtml(crumb)}</a></li>`];
  });
  const body = `<main style="max-width:36rem;margin:0 auto;padding:4rem 1.5rem;line-height:1.6">
      <p style="color:var(--color-muted);margin:0">404</p>
      <h1 style="font-size:2rem;margin:.25rem 0 1rem">This page doesn't exist</h1>
      <p style="color:var(--color-muted)">The link may be mistyped or out of date. Pick a sorting algorithm, or start from the <a href="/" style="color:var(--color-primary);text-decoration:underline;text-underline-offset:3px">home page</a>.</p>
      <ul style="columns:2;padding-left:1.25rem;margin-top:1.5rem">${sorts.join("")}</ul>
    </main>`;
  return template
    .replace(/<title>[^<]*<\/title>/, `<title>Page not found · ${SITE_NAME}</title>`)
    .replace(/\s*<link rel="canonical"[^>]*>/, "")
    .replace(/\s*<script type="application\/ld\+json"[\s\S]*?<\/script>/, "")
    .replace(/\s*<script type="module"[^>]*><\/script>/g, "")
    .replace("</head>", '    <meta name="robots" content="noindex" />\n  </head>')
    .replace(ROOT, `<div id="root">${body}</div>`);
};
