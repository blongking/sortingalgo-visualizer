/**
 * Data structures: you operate on them (insert, search, delete) and each
 * operation plays step by step. The run is every operation so far, recorded
 * frame by frame, so playback can go back and forth through all of it.
 */

/** Every data structure, in the picker's order. */
export const STRUCTURE_ALGORITHMS = ["bst", "avl", "heap"] as const;
export type StructureAlgorithm = (typeof STRUCTURE_ALGORITHMS)[number];
/** The two search trees: the ones that race. */
export type TreeAlgorithm = "bst" | "avl";

/** What a new run starts from, and how many values it inserts. */
export type StructurePreset = "random" | "ascending" | "example";
export type StructureSize = "small" | "medium" | "large";

export type OperationKind = "insert" | "search" | "delete";
export type Operation = { kind: OperationKind; value: number };

/** Values go from 1 to 99, so they fit in a node and a link. */
export const MIN_VALUE = 1;
export const MAX_VALUE = 99;
/** Enough to show the shapes trees take, few enough to read. */
export const MAX_NODES = 31;

/** A node as a frame shows it. `id` stays with the node through rotations, so it can glide to its new place. */
export type NodeView = {
  id: number;
  value: number;
  left: number | null;
  right: number | null;
  height: number;
  /** Height of the left subtree minus the right: AVL keeps it between −1 and 1. */
  balance: number;
};

/** What happened in a frame, for the stage to highlight and the narration to tell. */
export type TreeEvent =
  | { type: "start"; op: Operation }
  | { type: "compare"; node: number; value: number; go: "left" | "right" | "here" }
  | { type: "place"; node: number; parent: number | null; side: "left" | "right" | null }
  | { type: "duplicate"; node: number }
  | { type: "found"; node: number }
  | { type: "missing"; value: number }
  /** Deleting `node`, which has 0, 1 or 2 children. */
  | { type: "remove"; node: number; value: number; children: 0 | 1 | 2 }
  /** The node is gone; `child` (if any) took its place. */
  | { type: "removed"; value: number; child: number | null }
  /** Two children: `node` takes the value of its successor, the smallest node on its right. */
  | { type: "successor"; node: number; from: number; value: number }
  /** AVL, on the way back up: `node`'s height and balance, fixed. */
  | { type: "height"; node: number; balance: number }
  /** AVL: a rotation at `pivot`, which moves down; `up` takes its place. */
  | { type: "rotate"; direction: "left" | "right"; pivot: number; up: number }
  /** Heap: `node` was added at the end of the array, at `index`. */
  | { type: "append"; node: number; index: number }
  /** Heap: `node` compared with its parent (up) or its smaller child (down); `swap` if they're out of order. */
  | { type: "sift"; node: number; other: number; swap: boolean; direction: "up" | "down" }
  /** Heap: `node` and `other` traded places. */
  | { type: "swap"; node: number; other: number; direction: "up" | "down" }
  /** Heap: checking slot `index` while looking for `value`. */
  | { type: "scan"; node: number; value: number; index: number; match: boolean }
  /** Heap: taking `value` out of `node`'s slot. */
  | { type: "take"; node: number; value: number }
  /** Heap: the last value, `node`, moved into the hole. */
  | { type: "lift"; node: number; value: number }
  | { type: "done"; op: Operation };

export type TreeFrame = {
  shape: "tree";
  nodes: NodeView[];
  root: number | null;
  event: TreeEvent;
  /** The node the step is about, if any. */
  focus: number | null;
  /** Nodes the current operation has passed through. */
  path: number[];
  line: number | null;
  /** Which operation this frame belongs to. */
  opIndex: number;
  stats: StructureStats;
  /** Edges on the longest way down from the root (−1 for an empty tree). */
  height: number;
};

export type StructureStats = { comparisons: number; rotations: number; swaps: number };

export type StructureFrame = TreeFrame;

/** Every frame of every operation so far, for any structure. */
export type StructureRun = {
  readonly algorithm: StructureAlgorithm;
  readonly frames: StructureFrame[];
  /** The frame each operation starts at. */
  readonly opStarts: number[];
};

/** The values a frame holds, in no particular order. */
export const valuesIn = (frame: StructureFrame): number[] => frame.nodes.map((n) => n.value);
