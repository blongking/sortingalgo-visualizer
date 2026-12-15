import { useEffect, useRef } from "react";
import { useStore } from "@/store";
import type { Frame } from "./types";
import { audioContext, restoreSoundPreference, useSoundPreference, wakeAudio } from "./soundPreference";
import type { TonePlayer } from "./sound";

// The finish plays a rising run of notes alongside the checking sweep (about 0.9s).
const FINISH_NOTES = 12;
const FINISH_LENGTH = 900;

/**
 * Show's sound: a note for each item in play as the run moves on. Silent while scrubbing,
 * while sound is off, and until a tap has woken the audio (never at page load).
 */
export const useShowSound = (enabled: boolean, frame: Frame, values: readonly number[], finished: boolean) => {
  const on = useSoundPreference((s) => s.on) && enabled;
  const isScrubbing = useStore((s) => s.isScrubbing);
  const player = useRef<TonePlayer | null>(null);
  // A value's place in the array's range (0 = lowest, 1 = highest), for its note's pitch.
  const place = useRef<(id: number) => number>(() => 0.5);

  useEffect(restoreSoundPreference, []);

  useEffect(() => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    place.current = (id: number) => (max > min ? (values[id] - min) / (max - min) : 0.5);
  }, [values]);

  // The audio wakes on the viewer's next tap anywhere (it was remembered as on, but a page can't start sound itself).
  useEffect(() => {
    if (!on) return;
    let cancelled = false;
    const load = () => {
      const context = audioContext();
      if (!context || player.current) return;
      import("./sound").then(({ createTonePlayer }) => {
        if (!cancelled && !player.current) player.current = createTonePlayer(context);
      });
    };
    const onTap = () => {
      wakeAudio();
      // resume() settles a moment after the tap.
      setTimeout(load, 50);
    };
    load();
    window.addEventListener("pointerdown", onTap);
    window.addEventListener("keydown", onTap);
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", onTap);
      window.removeEventListener("keydown", onTap);
      player.current?.dispose();
      player.current = null;
    };
  }, [on]);

  useEffect(() => {
    if (!on || isScrubbing || !player.current) return;
    for (const id of frame.active.slice(0, 2)) player.current.play(place.current(id));
  }, [frame, on, isScrubbing]);

  useEffect(() => {
    if (!on || !finished || !player.current) return;
    const timers = Array.from({ length: FINISH_NOTES }, (_, i) =>
      setTimeout(() => player.current?.play(i / (FINISH_NOTES - 1)), (i * FINISH_LENGTH) / FINISH_NOTES),
    );
    return () => timers.forEach(clearTimeout);
  }, [finished, on]);
};
