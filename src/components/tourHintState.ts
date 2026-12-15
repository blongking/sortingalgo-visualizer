import { useEffect } from "react";
import { create } from "zustand";
import { tourDone, useStore } from "@/store";

// The ✕ hides the tip on every page of the site, once: it's about the site ("New here?"), and someone
// who said no on one page shouldn't be asked again on the next. Each module's tour stays one tap away
// under About ("Take the tour") and in the shortcuts help.
const KEY = "tour-hint-hidden";

const remembered = () => {
  try {
    return localStorage.getItem(KEY) === "true";
  } catch {
    return false;
  }
};

const useHidden = create<{ hidden: boolean; hide: () => void }>((set) => ({
  // Hidden until the client has read storage, so the prerendered page (which can't know) never shows it.
  hidden: true,
  hide: () => {
    try {
      localStorage.setItem(KEY, "true");
    } catch {
      // Private windows can refuse storage; the tip stays hidden for this visit.
    }
    set({ hidden: true });
  },
}));

/**
 * Whether a first-time visitor gets the tip: not hidden with its ✕, and the tour of the module on stage
 * not taken yet (each module has its own tour, remembered by its `tourKey`).
 */
export const useTourHint = () => {
  const hidden = useHidden((s) => s.hidden);
  const module = useStore((s) => s.module);
  // Read again when the tour closes, since closing it is what marks it taken.
  const isTourOpen = useStore((s) => s.isTourOpen);
  useEffect(() => {
    useHidden.setState({ hidden: remembered() });
  }, []);
  return { show: !hidden && !isTourOpen && !tourDone(module), hide: useHidden.getState().hide };
};
