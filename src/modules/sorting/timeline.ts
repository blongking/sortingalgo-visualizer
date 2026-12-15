import type { Frame, SortAlgorithm, Stats, Step } from "./types";

/** Everything the timeline tracks while replaying steps. Highlights hold item ids. */
type State = {
  values: number[]; // value at each position
  ids: number[]; // item id at each position
  active: number[];
  temp: number[];
  focus: number[];
  pivot: number | null;
  hop: number | null;
  line: number | null;
  done: Set<number>;
  stats: Stats;
};

/** Marks the end of a run: clears highlights and marks every item done. */
export type FinishStep = { type: "finish" };

/**
 * What a step does, for pacing playback. "line" is a highlight step that only
 * moves the pseudocode line, so nothing changes in the bars.
 */
export type StepKind = Step["type"] | "finish" | "line";

// A full copy of the state is kept every CHECKPOINT_EVERY steps, so any frame can
// be rebuilt by replaying at most that many steps. Playing forward costs one step.
const CHECKPOINT_EVERY = 512;

/**
 * At most this many steps per run, by default (see STEP_CAPS in ./generators.ts for the algorithms
 * that set their own). A capped run stops there, finishes, and says so (`Timeline.capped`).
 */
export const DEFAULT_STEP_CAP = 2_000_000;

const applyStep = (s: State, step: Step | FinishStep) => {
  s.hop = null;
  const idsAt = (positions: number[]) => positions.map((p) => s.ids[p]);

  switch (step.type) {
    case "compare":
      s.stats.comparisons++;
      s.active = idsAt([step.i, step.j]);
      break;
    case "swap": {
      s.stats.swaps++;
      const { i, j } = step;
      [s.values[i], s.values[j]] = [s.values[j], s.values[i]];
      [s.ids[i], s.ids[j]] = [s.ids[j], s.ids[i]];
      // The item that moved right hops over the other one.
      if (i !== j) s.hop = s.ids[Math.max(i, j)];
      break;
    }
    case "move": {
      s.stats.writes++;
      const { from, to } = step;
      if (from !== to) {
        const [value] = s.values.splice(from, 1);
        const [id] = s.ids.splice(from, 1);
        s.values.splice(to, 0, value);
        s.ids.splice(to, 0, id);
        s.hop = id;
      }
      break;
    }
    case "done":
      idsAt(step.indices).forEach((id) => s.done.add(id));
      break;
    case "highlight":
      break;
    case "finish":
      s.active = [];
      s.temp = [];
      s.focus = [];
      s.pivot = null;
      s.line = null;
      s.ids.forEach((id) => s.done.add(id));
      return;
  }

  if (step.active) s.active = idsAt(step.active);
  if (step.temp) s.temp = idsAt(step.temp);
  if (step.focus) s.focus = idsAt(step.focus);
  if (step.pivot !== undefined) s.pivot = step.pivot === null ? null : s.ids[step.pivot];
  if (step.line !== undefined) s.line = step.line;
};

const toFrame = (s: State): Frame => ({
  order: [...s.ids],
  // An item that just reached its final place stops being "compared".
  active: s.active.filter((id) => !s.done.has(id)),
  temp: s.temp,
  done: [...s.done],
  focus: s.focus,
  pivot: s.pivot,
  hop: s.hop,
  line: s.line,
  stats: { ...s.stats },
});

// ---- Packing ----------------------------------------------------------------------------------
// A run is stored as numbers in typed arrays rather than as objects, so a Web Worker can record it
// and hand it over without copying (./runs.ts), and a long run doesn't hold a million small objects.

const TYPES = ["compare", "swap", "move", "highlight", "done", "finish"] as const;
const TYPE_CODE: Record<(typeof TYPES)[number], number> = { compare: 0, swap: 1, move: 2, highlight: 3, done: 4, finish: 5 };
// Flags after the 3 bits of the type: which annotations the step carries.
const F_ACTIVE = 1 << 3;
const F_TEMP = 1 << 4;
const F_FOCUS = 1 << 5;
const F_PIVOT = 1 << 6;
const F_PIVOT_NULL = 1 << 7;
const F_LINE = 1 << 8;
const F_PLACE = 1 << 9;
/** Stands for null in packed checkpoints. */
const NONE = -0x80000000;

/** A growable list of 32-bit integers. */
class IntList {
  data = new Int32Array(1024);
  length = 0;
  push(value: number) {
    if (this.length === this.data.length) {
      const bigger = new Int32Array(this.data.length * 2);
      bigger.set(this.data);
      this.data = bigger;
    }
    this.data[this.length++] = value;
  }
  pushList(values: readonly number[]) {
    this.push(values.length);
    for (const v of values) this.push(v);
  }
  done() {
    return this.data.slice(0, this.length);
  }
}

const packStep = (out: IntList, step: Step | FinishStep) => {
  const a = step.type === "finish" ? {} : step;
  let header = TYPE_CODE[step.type];
  if ("active" in a && a.active) header |= F_ACTIVE;
  if ("temp" in a && a.temp) header |= F_TEMP;
  if ("focus" in a && a.focus) header |= F_FOCUS;
  if ("pivot" in a && a.pivot !== undefined) header |= a.pivot === null ? F_PIVOT | F_PIVOT_NULL : F_PIVOT;
  if ("line" in a && a.line !== undefined) header |= F_LINE;
  if ("place" in a && a.place !== undefined) header |= F_PLACE;
  out.push(header);
  if (step.type === "compare" || step.type === "swap") {
    out.push(step.i);
    out.push(step.j);
  } else if (step.type === "move") {
    out.push(step.from);
    out.push(step.to);
  } else if (step.type === "done") out.pushList(step.indices);
  if (step.type === "finish") return;
  if (step.active) out.pushList(step.active);
  if (step.temp) out.pushList(step.temp);
  if (step.focus) out.pushList(step.focus);
  if (step.pivot !== undefined && step.pivot !== null) out.push(step.pivot);
  if (step.line !== undefined) out.push(step.line);
  if (step.place !== undefined) out.push(step.place);
};

const unpackStep = (data: Int32Array, at: number): Step | FinishStep => {
  const header = data[at++];
  const type = TYPES[header & 7];
  const list = () => {
    const n = data[at++];
    const values = Array.from(data.subarray(at, at + n));
    at += n;
    return values;
  };
  let step: Step;
  switch (type) {
    case "finish":
      return { type };
    case "compare":
    case "swap":
      step = { type, i: data[at], j: data[at + 1] };
      at += 2;
      break;
    case "move":
      step = { type, from: data[at], to: data[at + 1] };
      at += 2;
      break;
    case "done":
      step = { type, indices: list() };
      break;
    default:
      step = { type };
  }
  if (header & F_ACTIVE) step.active = list();
  if (header & F_TEMP) step.temp = list();
  if (header & F_FOCUS) step.focus = list();
  if (header & F_PIVOT) step.pivot = header & F_PIVOT_NULL ? null : data[at++];
  if (header & F_LINE) step.line = data[at++];
  if (header & F_PLACE) step.place = data[at++];
  return step;
};

const packState = (out: IntList, s: State) => {
  // Values follow from ids (values[p] is always the input value of item ids[p]), so they aren't kept.
  out.pushList(s.ids);
  out.pushList([...s.done]);
  out.pushList(s.active);
  out.pushList(s.temp);
  out.pushList(s.focus);
  out.push(s.pivot ?? NONE);
  out.push(s.hop ?? NONE);
  out.push(s.line ?? NONE);
  out.push(s.stats.comparisons);
  out.push(s.stats.swaps);
  out.push(s.stats.writes);
};

const unpackState = (data: Int32Array, at: number, input: readonly number[]): State => {
  const list = () => {
    const n = data[at++];
    const values = Array.from(data.subarray(at, at + n));
    at += n;
    return values;
  };
  const ids = list();
  const done = new Set(list());
  const active = list();
  const temp = list();
  const focus = list();
  const orNull = (v: number) => (v === NONE ? null : v);
  const pivot = orNull(data[at++]);
  const hop = orNull(data[at++]);
  const line = orNull(data[at++]);
  const stats = { comparisons: data[at++], swaps: data[at++], writes: data[at++] };
  return { values: ids.map((id) => input[id]), ids, active, temp, focus, pivot, hop, line, done, stats };
};

/** A recorded run as plain data: what a Web Worker sends back (every array is transferable). */
export type PackedRun = {
  input: number[];
  steps: Int32Array;
  /** Where step k starts in `steps`. */
  offsets: Uint32Array;
  /** Operations done by frame k (cumulative). */
  opsAt: Uint32Array;
  checkpoints: Int32Array;
  /** Where checkpoint k starts in `checkpoints` (checkpoint k is the state at frame k × CHECKPOINT_EVERY). */
  checkpointAt: Uint32Array;
  /** The run hit its step cap and was cut short. */
  capped: boolean;
};

/** The buffers to transfer when posting a packed run. */
export const transferables = (run: PackedRun): ArrayBuffer[] =>
  [run.steps, run.offsets, run.opsAt, run.checkpoints, run.checkpointAt].map((a) => a.buffer as ArrayBuffer);

const initialState = (input: readonly number[]): State => ({
  values: [...input],
  ids: input.map((_, id) => id),
  active: [],
  temp: [],
  focus: [],
  pivot: null,
  hop: null,
  line: null,
  done: new Set(),
  stats: { comparisons: 0, swaps: 0, writes: 0 },
});

/**
 * Runs `algorithm` on `input` and records every step, stopping at `cap` steps. Pure computation:
 * the main thread calls it for small arrays, the run worker (./runs.worker.ts) for the rest.
 */
export const recordRun = (algorithm: SortAlgorithm, input: readonly number[], cap = DEFAULT_STEP_CAP): PackedRun => {
  const steps = new IntList();
  const offsets = new IntList();
  const ops = new IntList();
  const checkpoints = new IntList();
  const checkpointAt = new IntList();
  // The generator reads `working.values`, which each applied step updates.
  const working = initialState(input);
  checkpointAt.push(0);
  packState(checkpoints, working);
  ops.push(0);
  let count = 0;
  const record = (step: Step | FinishStep) => {
    applyStep(working, step);
    offsets.push(steps.length);
    packStep(steps, step);
    count++;
    const { comparisons, swaps, writes } = working.stats;
    ops.push(comparisons + swaps + writes);
    if (count % CHECKPOINT_EVERY === 0) {
      checkpointAt.push(checkpoints.length);
      packState(checkpoints, working);
    }
  };
  let capped = false;
  for (const step of algorithm(working.values)) {
    if (count >= cap) {
      capped = true;
      break;
    }
    record(step);
  }
  record({ type: "finish" });
  return {
    input: [...input],
    steps: steps.done(),
    offsets: Uint32Array.from(offsets.done()),
    opsAt: Uint32Array.from(ops.done()),
    checkpoints: checkpoints.done(),
    checkpointAt: Uint32Array.from(checkpointAt.done()),
    capped,
  };
};

/**
 * A recorded run. Frame 0 is the input; frame `length - 1` is the sorted result.
 * Frames are rebuilt on demand, and the last few are cached so repeated reads
 * return the same object (store selectors rely on that).
 *
 * A run can be pending: recorded in a Web Worker while the page carries on (./runs.ts). A pending
 * run is the input alone (one frame) until `ready` resolves with the whole run.
 */
export class Timeline {
  /** Value of each item, by id. */
  readonly values: readonly number[];
  readonly length: number;
  /** Comparisons + swaps + writes over the whole run. */
  readonly totalOps: number;
  /** The run hit its algorithm's step cap and stops early, unsorted. */
  readonly capped: boolean;
  /** While the run is being recorded elsewhere: the whole run, once it's there. */
  readonly ready: Promise<Timeline> | null;

  private readonly packed: PackedRun;
  private cursor: { index: number; state: State };
  private cache = new Map<number, Frame>();

  constructor(algorithm: SortAlgorithm, input: readonly number[], cap?: number);
  constructor(packed: PackedRun);
  constructor(source: SortAlgorithm | PackedRun, input?: readonly number[], cap?: number) {
    const packed = typeof source === "function" ? recordRun(source, input!, cap) : source;
    this.packed = packed;
    this.values = packed.input;
    this.length = packed.offsets.length + 1;
    this.totalOps = packed.opsAt[packed.opsAt.length - 1];
    this.capped = packed.capped;
    this.ready = null;
    this.cursor = { index: 0, state: this.checkpoint(0) };
  }

  /** A run still being recorded: just the input, as one frame, until `ready` gives the whole run. */
  static pending(input: readonly number[], ready: Promise<Timeline>): Timeline {
    const empty = new Timeline({
      input: [...input],
      steps: new Int32Array(0),
      offsets: new Uint32Array(0),
      opsAt: Uint32Array.of(0),
      checkpoints: (() => {
        const out = new IntList();
        packState(out, initialState(input));
        return out.done();
      })(),
      checkpointAt: Uint32Array.of(0),
      capped: false,
    });
    // One frame, the unsorted input: nothing to play until the whole run is there.
    (empty as { ready: Promise<Timeline> | null }).ready = ready;
    return empty;
  }

  private checkpoint(k: number): State {
    return unpackState(this.packed.checkpoints, this.packed.checkpointAt[k], this.packed.input);
  }

  private step(k: number): Step | FinishStep {
    return unpackStep(this.packed.steps, this.packed.offsets[k]);
  }

  frameAt(index: number): Frame {
    const i = Math.min(Math.max(index, 0), this.length - 1);
    const cached = this.cache.get(i);
    if (cached) return cached;

    // Replay from the cursor when moving forward a little (normal playback),
    // otherwise from the nearest checkpoint at or before `i`.
    const { cursor } = this;
    if (i < cursor.index || i - cursor.index > CHECKPOINT_EVERY) {
      const k = Math.floor(i / CHECKPOINT_EVERY);
      cursor.index = k * CHECKPOINT_EVERY;
      cursor.state = this.checkpoint(k);
    }
    while (cursor.index < i) {
      applyStep(cursor.state, this.step(cursor.index));
      cursor.index++;
    }

    const frame = toFrame(cursor.state);
    if (this.cache.size >= 8) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(i, frame);
    return frame;
  }

  /**
   * The frame showing the run after `ops` operations: the last frame with at
   * most that many, so frames that only move highlights pass instantly.
   */
  frameIndexAtOps(ops: number): number {
    if (ops >= this.totalOps) return this.length - 1;
    const { opsAt } = this.packed;
    let lo = 0;
    let hi = this.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (opsAt[mid] <= ops) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  /** The step that leads from frame `index - 1` to frame `index`. */
  stepAt(index: number): Step | FinishStep | null {
    if (index <= 0 || index >= this.length) return null;
    return this.step(index - 1);
  }

  /** The kind of step that leads from frame `index - 1` to frame `index`. */
  kindAt(index: number): StepKind | null {
    if (index <= 0 || index >= this.length) return null;
    const header = this.packed.steps[this.packed.offsets[index - 1]];
    const type = TYPES[header & 7];
    if (type !== "highlight") return type;
    const visible = (header & (F_ACTIVE | F_TEMP | F_FOCUS | F_PIVOT)) !== 0;
    return visible ? "highlight" : "line";
  }

  /** Values in array order for a frame. */
  valuesAt(index: number): number[] {
    return this.frameAt(index).order.map((id) => this.values[id]);
  }
}

export const range = (start: number, end: number) =>
  Array.from({ length: Math.max(0, end - start) }, (_, k) => start + k);
