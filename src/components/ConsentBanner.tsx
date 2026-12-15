import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { hasAnalytics, track, updateConsent } from "@/analytics";
import { hasClarity, updateClarityConsent } from "@/clarity";
import { OPEN_CONSENT_EVENT, storedConsent, useConsent } from "@/consent";
import { localized } from "@/i18n";
import { Button } from "./ui/button";
import { canFocus } from "./ui/focus-trap";

const text = localized({
  en: {
    label: "Cookies",
    body: "We'd like to use Google Analytics cookies to learn which views people use, so we can improve the site. No ads, nothing sold.",
    bodyBoth:
      "We'd like to use cookies from Google Analytics, to learn which views people use, and Microsoft Clarity, for anonymised recordings and heatmaps of how the page is used (what you type is masked). It helps us improve the site. No ads, nothing sold.",
    bodyClarity:
      "We'd like to use Microsoft Clarity cookies for anonymised recordings and heatmaps of how the page is used (what you type is masked), so we can improve the site. No ads, nothing sold.",
    reject: "Reject",
    accept: "Allow",
  },
  es: {
    label: "Cookies",
    body: "Nos gustaría usar cookies de Google Analytics para saber qué vistas se usan y mejorar el sitio. Sin anuncios ni venta de datos.",
    bodyBoth:
      "Nos gustaría usar cookies de Google Analytics, para saber qué vistas se usan, y de Microsoft Clarity, para grabaciones anónimas y mapas de calor de cómo se usa la página (lo que escribes queda oculto). Nos ayuda a mejorar el sitio. Sin anuncios ni venta de datos.",
    bodyClarity:
      "Nos gustaría usar cookies de Microsoft Clarity para grabaciones anónimas y mapas de calor de cómo se usa la página (lo que escribes queda oculto) y mejorar el sitio. Sin anuncios ni venta de datos.",
    reject: "Rechazar",
    accept: "Permitir",
  },
});

/**
 * Asks once about analytics cookies (Google Analytics and Microsoft Clarity, whichever this build
 * sends), with Reject as easy as Allow (UK and EU rules). A small, non-modal card in the corner:
 * the run keeps playing behind it, and nothing on stage is blocked. Shown only in builds that send
 * one of them. The footer's "Cookie settings" opens it again.
 */

/**
 * Keyboard and screen readers (WAI-ARIA APG): it's a labelled region, not a dialog. It doesn't trap
 * focus, since nothing behind it waits on the answer and trapping would hold the whole site back for
 * a question about analytics. Instead it comes first in the tab order (rendered at the start of
 * <body>), Escape inside it hides it for this visit without an answer (so nothing is stored or
 * allowed), and when it goes, focus goes back to the "Cookie settings" button that opened it, or
 * else to the start of the page, where Tab carries on.
 */

/** A host at the very start of <body>, so the banner is the first thing Tab reaches. */
const firstInBody = () => {
  let host = document.getElementById("consent-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "consent-host";
    document.body.prepend(host);
  }
  return host;
};

/** Whether this build sends anything that needs the visitor's answer. */
const asks = hasAnalytics || hasClarity;
/** The banner names only the tools this build actually loads. */
const body = hasClarity ? (hasAnalytics ? text.bodyBoth : text.bodyClarity) : text.body;
export const ConsentBanner = () => {
  const { choice, open, choose, reopen } = useConsent();
  // Only ever rendered on the client, after hydration (Root's client slot), so document is there.
  const [host] = useState(() => (asks ? firstInBody() : null));
  const banner = useRef<HTMLElement>(null);
  /** The "Cookie settings" button, when that's what opened it. */
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!asks) return;
    const stored = storedConsent();
    if (stored) useConsent.setState({ choice: stored });
    else reopen();
    const onOpen = () => {
      opener.current = document.activeElement;
      reopen();
      // Asked for: take the keyboard to it.
      requestAnimationFrame(() => banner.current?.querySelector("button")?.focus());
    };
    window.addEventListener(OPEN_CONSENT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, onOpen);
  }, [reopen]);

  if (!asks || !open || !host) return null;

  /** Closes it; if focus was in it, gives focus back to what opened it, or the start of the page. */
  const close = (then: () => void) => {
    const hadFocus = banner.current?.contains(document.activeElement) ?? false;
    then();
    if (!hadFocus) return;
    const back = opener.current;
    opener.current = null;
    if (canFocus(back)) (back as HTMLElement).focus({ preventScroll: true });
    else {
      // Tab carries on from the top of the page, where the banner was.
      (document.activeElement as HTMLElement | null)?.blur();
    }
  };
  const answer = (consent: "granted" | "denied") =>
    close(() => {
      choose(consent);
      updateConsent(consent);
      updateClarityConsent(consent);
      track("consent", { choice: consent });
    });
  return createPortal(
    <section
      ref={banner}
      role="region"
      aria-label={text.label}
      onKeyDown={(event) => {
        if (event.key === "Escape") close(() => useConsent.setState({ open: false }));
      }}
      className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-lg flex-col gap-3 rounded-3xl border border-edge bg-surface p-4 text-sm text-foreground shadow-dock sm:inset-x-auto sm:right-4 sm:top-4"
    >
      <p>{body}</p>
      <div className="flex justify-end gap-2">
        <Button variant={choice === "denied" ? "primary" : "secondary"} onClick={() => answer("denied")}>
          {text.reject}
        </Button>
        <Button variant={choice === "granted" ? "primary" : "secondary"} onClick={() => answer("granted")}>
          {text.accept}
        </Button>
      </div>
    </section>,
    host,
  );
};
