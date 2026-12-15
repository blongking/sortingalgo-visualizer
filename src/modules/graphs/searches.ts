import { indegrees, outEdges } from "./graph";
import type { GraphAlgorithm, GraphSearch } from "./types";

export const kruskalPseudocode = [
  "sort the edges, lightest first",
  "every node starts in a group of its own",
  "for each edge (a, b), lightest first:",
  "  if a and b are in the same group: skip it",
  "  else: add it to the tree, merge the groups",
];

/** Kruskal: takes edges lightest first, keeping each one that joins two separate groups. */
const kruskal: GraphSearch = function* (graph) {
  const order = graph.edges.map((_, k) => k).sort((p, q) => graph.edges[p].w - graph.edges[q].w || p - q);
  yield { type: "sort", edges: order, line: 0 };
  // Union-find; each group is named by its lowest letter, so names stay put as groups grow.
  const root = graph.nodes.map((_, k) => k);
  const find = (k: number): number => (root[k] === k ? k : (root[k] = find(root[k])));
  for (const edge of order) {
    yield { type: "consider", edge, line: 2 };
    const [ra, rb] = [find(graph.edges[edge].a), find(graph.edges[edge].b)];
    if (ra === rb) {
      yield { type: "reject", edge, line: 3 };
      continue;
    }
    const [into, from] = ra < rb ? [ra, rb] : [rb, ra];
    root[from] = into;
    yield { type: "join", edge, from, into, line: 4 };
  }
  yield { type: "done" };
};

export const topoPseudocode = [
  "count the edges coming into each node",
  "ready = every node with none coming in",
  "while ready isn't empty:",
  "  node = take the first ready node, place it next",
  "  for each edge (node, n):",
  "    one fewer edge comes into n",
  "    if none are left: add n to ready",
  "if some nodes weren't placed: there's a loop",
];

/** Kahn's topological sort: places a node once everything pointing to it is placed. */
const topo: GraphSearch = function* (graph) {
  const left = indegrees(graph);
  const ready: number[] = [];
  for (let node = 0; node < graph.nodes.length; node++) {
    if (left[node] > 0) continue;
    ready.push(node);
    yield { type: "push", node, edge: null, dist: 0, line: 1 };
  }
  while (ready.length) {
    const node = ready.shift()!;
    yield { type: "pop", node, line: 3 };
    for (const { edge, node: n } of outEdges(graph, node)) {
      yield { type: "edge", edge, line: 4 };
      left[n]--;
      yield { type: "lower", node: n, edge, line: 5 };
      if (left[n] > 0) continue;
      ready.push(n);
      yield { type: "push", node: n, edge: null, dist: 0, line: 6 };
    }
  }
  yield { type: "done", line: left.some((count) => count > 0) ? 7 : undefined };
};

export const graphSearches: Record<GraphAlgorithm, GraphSearch> = { kruskal, topo };

export const graphPseudocode: Record<GraphAlgorithm, string[]> = {
  kruskal: kruskalPseudocode,
  topo: topoPseudocode,
};
