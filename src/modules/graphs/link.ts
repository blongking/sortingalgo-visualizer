import { graphPresets, graphSizes, type GraphPreset, type GraphSize } from "./graph";
import { GRAPH_ALGORITHMS, type GraphAlgorithm } from "./types";
import { isOneOf, isPacked, readRacers, speedParam, toQuery, type LinkCodec } from "@/modules/link";

/** A graph as a link carries it: the graph itself, plus the size and kind "new layout" makes. */
export type GraphsLink = {
  /** Nodes, edges and start, packed (see encodeGraph). Checked when the slice hydrates. */
  graph?: string;
  size?: GraphSize;
  preset?: GraphPreset;
  /**
   * Who raced on the graph. Graphs has no race page any more (its pages are /learn concept pages), so links no
   * longer write it; old links that carry it still read.
   */
  racers?: GraphAlgorithm[];
};

export const graphsLink: LinkCodec<GraphsLink> = {
  read: (params: URLSearchParams): GraphsLink => {
    const link: GraphsLink = {};
    const graph = params.get("graph");
    if (isPacked(graph)) link.graph = graph;
    const size = params.get("nodes");
    if (isOneOf(graphSizes, size)) link.size = size;
    const preset = params.get("layout");
    if (isOneOf(graphPresets, preset)) link.preset = preset;
    const racers = readRacers(params, GRAPH_ALGORITHMS);
    if (racers) link.racers = racers;
    return link;
  },
  write: (link, speed) =>
    toQuery({
      graph: link.graph,
      nodes: link.size,
      layout: link.preset,
      ...speedParam(speed),
    }),
};
