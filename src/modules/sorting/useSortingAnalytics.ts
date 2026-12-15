import { useEffect } from "react";
import { selectLastIndex, useStore, type StoreState } from "@/store";
import { track } from "@/analytics";
import { autoplaying, clearAutoplaying } from "./useArrival";

/** Manual steps come in bursts: at most one event per this many ms. */
const STEP_THROTTLE = 1000;

/** The settings whose changes are reported, by name. */
const settings = (s: StoreState) => ({
  algorithm: s.sorting.algorithm,
  view: s.view === "single" && s.sorting.show ? "show" : s.view,
  display: s.sorting.displayMode,
  show_shape: s.sorting.showShape,
  palette: s.sorting.show ? s.sorting.showPalette : s.sorting.palette,
  size: s.sorting.size,
  input: s.sorting.inputOrder,
  speed: s.speedPreset,
  guess: s.isGameOn,
});

/**
 * Reports what visitors do on the sorting stage to analytics: plays and pauses they start, steps,
 * scrubbing, finished runs, new arrays and every setting they change. GA4 measures engaged time itself.
 */
export const useSortingAnalytics = () => {
  useEffect(() => {
    let lastStep = 0;
    return useStore.subscribe((state, previous) => {
      if (state.module !== "sorting") return;

      if (state.isPlaying !== previous.isPlaying) {
        if (state.isPlaying && !autoplaying) track("play");
        if (!state.isPlaying) {
          // Stopping, by hand or at the end, hands the run back to the visitor.
          if (autoplaying && state.frameIndex < selectLastIndex(state)) track("autoplay_interrupted");
          clearAutoplaying();
          if (state.frameIndex < selectLastIndex(state)) track("pause");
        }
      }

      const last = selectLastIndex(state);
      if (state.frameIndex === last && previous.frameIndex !== last && last > 0) {
        track("run_complete", { by: autoplaying ? "autoplay" : "visitor" });
      }

      if (state.isScrubbing && !previous.isScrubbing) track("scrub");
      else if (!state.isPlaying && !state.isScrubbing && state.frameIndex !== previous.frameIndex) {
        const now = Date.now();
        if (now - lastStep > STEP_THROTTLE) track("step");
        lastStep = now;
      }

      const before = settings(previous);
      const after = settings(state);
      let changed = false;
      for (const key of Object.keys(after) as (keyof typeof after)[]) {
        if (after[key] !== before[key]) {
          changed = true;
          track("setting_change", { setting: key, value: String(after[key]) });
        }
      }
      if (!changed && state.sorting.inputId !== previous.sorting.inputId) track("new_array");
    });
  }, []);
};
