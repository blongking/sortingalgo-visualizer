import type { ComponentType } from "react";
import { localized } from "@/i18n";
import { moduleContent } from "@/modules/contents";
import type { Nav } from "@/modules/types";
import { HOME, type Route } from "@/routes";
import { breadcrumbTrail } from "@/seo/pages";
import { PageLink } from "./PageLink";

/**
 * The page's written content, below the visualizer: what search engines index
 * and what readers scroll to for the details. Each module's articles come from
 * its content (src/modules/contents.ts). Pure (no store, no browser APIs),
 * because the build also renders it to static HTML for each page.
 */

type Props = Nav & { route: Route };

const text = localized({
  en: {
    allModules: "All sorting algorithms",
    cookies: "Cookie settings",
    breadcrumb: "Breadcrumb",
  },
  es: {
    allModules: "Todos los algoritmos de ordenamiento",
    cookies: "Ajustes de cookies",
    breadcrumb: "Ruta de navegación",
  },
});

const LINK = "tap-target relative underline decoration-line underline-offset-4 hover:text-foreground";

/** Where the page sits: the same trail its BreadcrumbList gives search engines. Home has none. */
const Breadcrumb = ({ route, onNavigate }: Props) => {
  const trail = breadcrumbTrail(route);
  if (trail.length === 0) return null;
  return (
    // The article's gap-12 is for sections; the trail sits close above the title.
    <nav aria-label={text.breadcrumb} className="-mb-9 text-sm text-foreground/60">
      <ol className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {trail.map((crumb, k) => (
          <li key={k} className="flex items-baseline gap-x-2">
            {k > 0 && <span aria-hidden="true">›</span>}
            {k === trail.length - 1 ? (
              <span aria-current="page" className="text-foreground/80">
                {crumb.name}
              </span>
            ) : (
              <PageLink to={crumb.route} onNavigate={onNavigate} className={LINK}>
                {crumb.name}
              </PageLink>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};

/** The page's article. */
const PageArticle = ({ route, onNavigate }: Props) => {
  // TypeScript can't pair route.module with its own articles here; the registry's type checks each module's set.
  const pages = moduleContent(route.module).articles as {
    start: ComponentType<Nav>;
    algorithm: ComponentType<Nav & { algorithm: string }>;
    race?: ComponentType<Nav>;
  };
  if (route.page === "algorithm") return <pages.algorithm algorithm={route.algorithm} onNavigate={onNavigate} />;
  const Article = route.page === "race" ? pages.race! : pages.start;
  return <Article onNavigate={onNavigate} />;
};

export const About = ({ route, onNavigate }: Props) => (
  <article id="about" className="mx-auto flex w-full max-w-3xl flex-col gap-12 px-4 pb-20 pt-16 text-foreground md:px-6">
    <Breadcrumb route={route} onNavigate={onNavigate} />
    <PageArticle route={route} onNavigate={onNavigate} />
    <footer className="border-t border-edge pt-6 text-sm text-foreground/60">
      <PageLink
        to={HOME}
        onNavigate={onNavigate}
        className={LINK}
      >
        {text.allModules}
      </PageLink>{" "}
      · SortingAlgo
      {/* Only builds with analytics or Clarity ask about cookies. The banner listens for this event: the footer is
          prerendered, so it can't import the banner's client-only code. */}
      {(import.meta.env.VITE_GA_ID || import.meta.env.VITE_CLARITY_ID) && (
        <>
          {" "}
          ·{" "}
          <button type="button" className={LINK} onClick={() => window.dispatchEvent(new Event("open-cookie-settings"))}>
            {text.cookies}
          </button>
        </>
      )}
    </footer>
  </article>
);
