// Microsoft Clarity (session recordings and heatmaps), client only. Without a project ID
// (VITE_CLARITY_ID at build time) every call here does nothing, so local builds, tests, previews
// and the prerender never send anything. Only the production deploy sets it.
//
// Consent (Clarity Consent API v2): Clarity is told the visitor's answer to the cookie banner
// (src/consent.ts) when it loads and again when they answer. Until they answer it's denied, so
// Clarity sets no cookies. Ads storage is always denied. Microsoft requires this signal for
// visitors from the EEA, UK and Switzerland:
// https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2

import { storedConsent, type Consent } from "./consent";

type Clarity = ((...args: unknown[]) => void) & { q?: unknown[] };
declare global {
  interface Window {
    clarity?: Clarity;
  }
}

const ID = import.meta.env.VITE_CLARITY_ID;

/** Whether this build sends Clarity data at all (and so needs to ask about cookies). */
export const hasClarity = Boolean(ID);

let started = false;
/** Session tags set before Clarity loaded (the A/B variant), sent once it does. */
let tags: Record<string, string> = {};

const sendConsent = (consent: Consent) =>
  window.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: consent });

/** Loads Clarity once, after hydration. */
export const startClarity = () => {
  if (started || !ID || typeof window === "undefined") return;
  started = true;
  // Calls made before the tag loads wait in clarity.q, as in Microsoft's own snippet.
  window.clarity =
    window.clarity ??
    function clarity() {
      // Clarity reads real arguments objects off its queue, like gtag.js.
      // eslint-disable-next-line prefer-rest-params
      (window.clarity!.q = window.clarity!.q ?? []).push(arguments);
    };
  sendConsent(storedConsent() ?? "denied");
  for (const [key, value] of Object.entries(tags)) window.clarity("set", key, value);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(ID)}`;
  document.head.appendChild(script);
};

/** The visitor answered the cookie banner. */
export const updateClarityConsent = (consent: Consent) => {
  if (started) sendConsent(consent);
};

/** Tags the session, so recordings and heatmaps can be filtered by it (e.g. the A/B variant). */
export const tagClarity = (key: string, value: string) => {
  tags = { ...tags, [key]: value };
  if (started) window.clarity?.("set", key, value);
};
