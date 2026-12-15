import { useEffect } from "react";
import { useStore } from "@/store";
import { tagVisitor, track } from "@/analytics";
import { tagClarity } from "@/clarity";
import { ARRIVAL_SEARCH, firstViewVariant, shouldAutoplay, variantShape } from "./firstView";

/** How long the array sits still before it starts, so the eye lands on it first. */
const AUTOPLAY_DELAY = 600;

let arrived = false;

/**
 * Once per page load, on the sorting stage: puts the visitor's first-view variant on stage
 * (bars, wheel or spiral, in rainbow colours), then starts the run by itself.
 */
export const useArrival = () => {
  useEffect(() => {
    if (arrived) return;
    arrived = true;
    const store = useStore.getState();
    if (store.view !== "single") return;

    const variant = store.sorting.show ? null : firstViewVariant(ARRIVAL_SEARCH);
    if (variant) {
      store.actions.sorting.setDisplayMode(variantShape(variant));
      store.actions.sorting.setPalette("rainbow");
      tagVisitor({ first_view: variant });
      tagClarity("variant", variant);
      track("first_view", { variant });
    }

    if (!shouldAutoplay()) return;
    const timer = window.setTimeout(() => {
      const now = useStore.getState();
      // A visitor who already pressed something, or turned on guess mode, keeps control.
      if (now.isPlaying || now.frameIndex > 0 || now.isGameOn || now.view !== "single") return;
      autoplaying = true;
      now.play();
      track("autoplay");
    }, AUTOPLAY_DELAY);
    return () => window.clearTimeout(timer);
  }, []);
};

/** True while the run playing was started by the page, not the visitor (analytics counts plays by people). */
export let autoplaying = false;
export const clearAutoplaying = () => {
  autoplaying = false;
};
