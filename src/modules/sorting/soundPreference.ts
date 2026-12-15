import { create } from "zustand";

// Show's sound: off until the viewer turns it on, and remembered per browser from then on.
// It never plays at page load: browsers only let audio start from a tap, so the tap that
// turns it on is also the one that wakes the audio up.

const KEY = "show-sound";

const remembered = () => {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
};

let context: AudioContext | null = null;

/** The page's one audio context, created and woken inside a tap (Safari needs that). */
export const wakeAudio = () => {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
  } catch {
    context = null;
  }
  return context;
};

/** The audio context, if a tap has already woken it; null otherwise (sound waits for a tap). */
export const audioContext = () => (context?.state === "running" ? context : null);

export const useSoundPreference = create<{ on: boolean; toggle: () => void }>((set, get) => ({
  on: false,
  toggle: () => {
    const on = !get().on;
    if (on) wakeAudio();
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {
      // Private windows can refuse storage; the choice still holds for this visit.
    }
    set({ on });
  },
}));

/** Reads the remembered choice once on the client; the prerendered page always starts silent. */
export const restoreSoundPreference = () => {
  if (remembered()) useSoundPreference.setState({ on: true });
};
