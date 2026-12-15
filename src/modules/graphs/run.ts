import { graphSearches } from "./searches";
import { GraphTimeline, type Structure } from "./timeline";
import type { Graph, GraphAlgorithm } from "./types";

/** What each algorithm keeps its nodes in. */
export const graphStructure: Record<GraphAlgorithm, Structure> = {
  kruskal: "edges",
  topo: "ready",
};

export const graphTimelineFor = (algorithm: GraphAlgorithm, graph: Graph) =>
  new GraphTimeline(graphSearches[algorithm], graph, graphStructure[algorithm]);
