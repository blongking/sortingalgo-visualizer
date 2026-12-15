import { create } from "zustand";

// The single-key shortcuts (Space, arrows, R, ?): on until the learner turns them off, and remembered
// per browser from then on. WCAG 2.1.4 asks that one-key shortcuts can be turned off, since speech
// control and stray key presses can set them off by accident.

const KEY = "keyboard-shortcuts";

const remembered = () => {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
};

export const useShortcutsPreference = create<{ on: boolean; set: (on: boolean) => void }>((set) => ({
  on: true,
  set: (on) => {
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {
      // Private windows can refuse storage; the choice still holds for this visit.
    }
    set({ on });
  },
}));

/** Reads the remembered choice once on the client; the prerendered page always starts with them on. */
export const restoreShortcutsPreference = () => {
  if (!remembered()) useShortcutsPreference.setState({ on: false });
};
