// Google Analytics 4, client only. Without a measurement ID (VITE_GA_ID at build time) every
// call here does nothing, so local builds, tests and the prerender never send anything.
//
// Consent (Consent Mode v2): analytics storage follows the visitor's answer to the cookie banner
// (src/consent.ts). Until they answer it's denied, so GA sends cookieless pings and sets no cookies.
// VITE_GA_CONSENT=granted would start it granted for visitors who haven't answered; leave it unset
// while the site has UK and EU visitors.

import { storedConsent, type Consent } from "./consent";

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

const ID = import.meta.env.VITE_GA_ID;
const DEFAULT_CONSENT: Consent = import.meta.env.VITE_GA_CONSENT === "granted" ? "granted" : "denied";

/** Whether this build sends analytics at all (and so needs to ask about cookies). */
export const hasAnalytics = Boolean(ID);

let started = false;
/** Sent with every event, so reports can be split by them (the A/B variant). */
let common: Record<string, string> = {};

/** Loads GA once, after hydration. */
export const startAnalytics = () => {
  if (started || !ID || typeof window === "undefined") return;
  started = true;
  window.dataLayer = window.dataLayer ?? [];
  // gtag.js reads the arguments object itself, not an array.
  window.gtag = function gtag() {
    // gtag.js only reads a real arguments object off the data layer, not an array of rest params.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: storedConsent() ?? DEFAULT_CONSENT,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("config", ID);
  if (Object.keys(common).length) window.gtag("set", "user_properties", common);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`;
  document.head.appendChild(script);
};

/** The visitor answered the cookie banner. */
export const updateConsent = (consent: Consent) => {
  if (started) window.gtag?.("consent", "update", { analytics_storage: consent });
};

/** Adds params to every later event and to the visitor (user properties), e.g. the A/B variant. */
export const tagVisitor = (params: Record<string, string>) => {
  common = { ...common, ...params };
  if (started) window.gtag?.("set", "user_properties", params);
};

/** One GA4 event, with the visitor's tags. */
export const track = (name: string, params: Record<string, string | number | boolean> = {}) => {
  if (!started) return;
  window.gtag?.("event", name, { ...common, ...params });
};
