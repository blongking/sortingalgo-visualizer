// Show's tones: each item compared or moved plays a short note whose pitch rises with its value,
// so a sorted array sounds like a rising scale. Loaded only once the viewer turns sound on.

const LOW = 200; // Hz, the lowest value
const OCTAVES = 3; // the highest value sounds this many octaves up
const LENGTH = 0.07; // seconds per note
const VOLUME = 0.06; // quiet: a classroom may have several screens going
/** Fast runs would turn into a buzz: at most one note this often. */
const MIN_GAP = 0.03;

export const createTonePlayer = (context: AudioContext) => {
  const out = context.createGain();
  out.gain.value = VOLUME;
  out.connect(context.destination);
  let last = 0;

  return {
    /** A note for a value's place in the range (0 = lowest, 1 = highest). Dropped if one just played. */
    play(t: number) {
      const now = context.currentTime;
      if (now - last < MIN_GAP) return;
      last = now;
      const osc = context.createOscillator();
      const env = context.createGain();
      osc.type = "triangle";
      osc.frequency.value = LOW * 2 ** (Math.min(1, Math.max(0, t)) * OCTAVES);
      env.gain.setValueAtTime(0, now);
      env.gain.linearRampToValueAtTime(1, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.001, now + LENGTH);
      osc.connect(env).connect(out);
      osc.start(now);
      osc.stop(now + LENGTH + 0.01);
    },
    dispose() {
      out.disconnect();
    },
  };
};

export type TonePlayer = ReturnType<typeof createTonePlayer>;
