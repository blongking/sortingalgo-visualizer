import { generatorFor } from "./generatorFor";
import { DEFAULT_OPTIONS } from "./pivotRules";
import { DEFAULT_STEP_CAP, Timeline, type PackedRun } from "./timeline";
import type { Algorithm, SortOptions } from "./types";

/**
 * Most steps a run of each algorithm may take before it's cut short (Timeline.capped). Algorithms
 * that can run for ever or close to it (bogo sort, stooge sort; Phase 3) set their own, lower cap.
 */
export const STEP_CAPS: Partial<Record<Algorithm, number>> = {};

export const stepCapFor = (algorithm: Algorithm) => STEP_CAPS[algorithm] ?? DEFAULT_STEP_CAP;

/**
 * Arrays up to this size are recorded on the spot: at most a few ms, and a run that's there at once
 * is simpler for everything that reads it (guess mode plays only up to 20 items). Bigger arrays are
 * recorded in a Web Worker, so the page never freezes while a run of 400 items is worked out
 * (reversed quick sort at 400 took 630 ms on the main thread).
 */
export const SYNC_MAX_SIZE = 100;

type Request = { id: number; algorithm: Algorithm; input: number[]; cap: number; options: SortOptions };
type Reply = { id: number; run: PackedRun };

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, { resolve: (run: Timeline) => void; request: Request }>();

/** Records on the main thread, a moment later: when the worker can't be used. */
const recordHere = ({ algorithm, input, cap, options }: Request) =>
  new Promise<Timeline>((resolve) => setTimeout(() => resolve(new Timeline(generatorFor(algorithm, options), input, cap)), 0));

const workerFor = (): Worker | null => {
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./runs.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    const entry = waiting.get(data.id);
    waiting.delete(data.id);
    entry?.resolve(new Timeline(data.run));
  };
  // A worker that fails (a blocked script, an old browser) is dropped: what it had queued, and
  // every run after it, is recorded on the main thread instead.
  worker.onerror = () => {
    worker?.terminate();
    worker = null;
    workerBroken = true;
    for (const { resolve, request } of waiting.values()) void recordHere(request).then(resolve);
    waiting.clear();
  };
  return worker;
};
let workerBroken = false;

const recordInWorker = (request: Request): Promise<Timeline> => {
  const target = workerBroken ? null : workerFor();
  if (!target) return recordHere(request);
  return new Promise((resolve) => {
    waiting.set(request.id, { resolve, request });
    target.postMessage(request);
  });
};

/**
 * The run of `algorithm` on `items`: recorded right away for small arrays, otherwise pending
 * (the input alone, see Timeline.pending) until the worker sends the whole run.
 */
export const runFor = (algorithm: Algorithm, items: readonly number[], options: SortOptions = DEFAULT_OPTIONS): Timeline => {
  const cap = stepCapFor(algorithm);
  if (items.length <= SYNC_MAX_SIZE || typeof Worker === "undefined") return new Timeline(generatorFor(algorithm, options), items, cap);
  const request: Request = { id: nextId++, algorithm, input: [...items], cap, options };
  return Timeline.pending(items, recordInWorker(request));
};
