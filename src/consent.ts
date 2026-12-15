import { create } from "zustand";

// The visitor's answer to the cookie banner, kept per browser. Until they answer, analytics runs
// with storage denied (cookieless pings); "granted" lets GA set its cookies. Reject is as easy as
// accept, and the footer's "Cookie settings" brings the banner back to change it.

export type Consent = "granted" | "denied";

const KEY = "analytics-consent";
/** Fired by the footer's "Cookie settings" link (the footer is prerendered and can't import this). */
export const OPEN_CONSENT_EVENT = "open-cookie-settings";

export const storedConsent = (): Consent | null => {
  try {
    const value = localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
};

export const useConsent = create<{ choice: Consent | null; open: boolean; choose: (c: Consent) => void; reopen: () => void }>(
  (set) => ({
    choice: null,
    open: false,
    choose: (choice) => {
      try {
        localStorage.setItem(KEY, choice);
      } catch {
        // Storage blocked: the answer holds for this visit, and the banner asks again next time.
      }
      set({ choice, open: false });
    },
    reopen: () => set({ open: true }),
  }),
);
