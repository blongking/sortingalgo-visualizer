/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** GA4 measurement ID (G-…). Unset: no analytics. */
  readonly VITE_GA_ID?: string;
  /** "granted" starts GA with analytics storage granted; anything else starts it denied. */
  readonly VITE_GA_CONSENT?: string;
  /** Microsoft Clarity project ID. Unset: no Clarity (only the production deploy sets it). */
  readonly VITE_CLARITY_ID?: string;
}
