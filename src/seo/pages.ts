import { lang, localized } from "@/i18n";
import { manifests } from "@/modules/manifests";
import { hasStart, HOME, href, SITE_URL, type Meta, type Route } from "@/routes";
import { contentDate } from "./contentDates";

export const SITE_NAME = "SortingAlgo";

/** Every page title ends with it; manifests and the pages here give only their own part. */
const BRAND = "SortingAlgo";

const text = localized({
  en: { race: "Race", alternateName: "Sorting Algorithm Visualizer" },
  es: { race: "Carrera", alternateName: "Visualizador de algoritmos de ordenamiento" },
});

const isHome = (route: Route) => route.module === HOME.module && route.page === HOME.page;

/** What search engines and social cards see for a page. */
export type PageMeta = {
  path: string;
  url: string;
  title: string;
  description: string;
};

/** A page's meta, and its own name in the breadcrumb trail (a module's start page has none). */
const metaOf = (route: Route): Meta & { crumb?: string } => {
  // Each manifest's types hold where it's declared; here they're read through one shape.
  const seo = manifests[route.module].seo as {
    start: Meta;
    algorithm: (algorithm: string) => Meta & { crumb: string };
    race?: Meta;
  };
  if (route.page === "algorithm") return seo.algorithm(route.algorithm);
  if (route.page === "race") return { ...seo.race!, crumb: text.race };
  return seo.start;
};

export const pageMeta = (route: Route): PageMeta => {
  const path = href(route);
  const url = SITE_URL + (path === "/" ? "/" : path);
  const { title, description } = metaOf(route);
  return { path, url, title: `${title} · ${BRAND}`, description };
};

/** One step of the breadcrumb trail: the page's name in it, and the page. */
export type Crumb = { name: string; route: Route };

/**
 * Home › (module ›) page: the trail the page shows above its article and gives search engines as a
 * BreadcrumbList, so the two always match. Sorting's start page is home, so its pages hang straight under
 * it; a module with a start page of its own adds that as a section. The /learn concept pages have none, so
 * they hang straight under home too. Home itself has no trail.
 */
export const breadcrumbTrail = (route: Route): Crumb[] => {
  if (isHome(route)) return [];
  const start = { module: route.module, page: "start" } as Route;
  const section = isHome(start) || !hasStart(route.module) ? [] : [{ name: manifests[route.module].seo.section, route: start }];
  const name = metaOf(route).crumb;
  // A module's own start page stops at the module.
  return [{ name: SITE_NAME, route: HOME }, ...section, ...(name ? [{ name, route }] : [])];
};

/** Structured data (JSON-LD) so search engines know what each page is. */
export const structuredData = (route: Route): object[] => {
  const meta = pageMeta(route);
  const publisher = { "@type": "Organization", name: BRAND, url: `${SITE_URL}/` };
  if (isHome(route)) {
    return [
      // WebSite gives search engines the site's name ("SortingAlgo") for results.
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        alternateName: text.alternateName,
        url: meta.url,
        inLanguage: lang,
        publisher,
      },
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: SITE_NAME,
        url: meta.url,
        description: meta.description,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher,
      },
    ];
  }
  const trail = breadcrumbTrail(route).map(({ name, route: step }) => ({ name, url: pageMeta(step).url }));
  return [
    {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: meta.title,
      description: meta.description,
      url: meta.url,
      learningResourceType: "Interactive visualization",
      dateModified: contentDate(route),
      educationalLevel: "Beginner",
      publisher,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: trail.map((step, k) => ({ "@type": "ListItem", position: k + 1, name: step.name, item: step.url })),
    },
  ];
};
