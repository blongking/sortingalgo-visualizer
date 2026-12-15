import { describe, expect, it } from "vitest";
import { engines } from "@/modules/engine";
import { EXAMPLE_SPEED, stateFor, within } from "@/modules/testing";
import { routePath } from "@/routes";
import { readLocation } from "@/urlState";
import { seededRandom } from "@/utils/random";
import { decodeGraph, encodeGraph, makeGraph } from "./graph";
import { graphsLink } from "./link";
import { graphsManifest } from "./manifest";

describe("graphs' link", () => {
  it("opens its example link with every setting the link carries", () => {
    // A link rounds node positions to 1/255, so the slice holds the graph as the link brings it back.
    const tree = decodeGraph(encodeGraph(makeGraph("tree", "large", false, seededRandom(5))))!;
    expect(graphsManifest.example.search).toBe(
      graphsLink.write({ graph: encodeGraph(tree), size: "large", preset: "tree", racers: ["kruskal", "topo"] }, EXAMPLE_SPEED),
    );
    expect(stateFor("graphs", "single", false).graphs).toMatchObject({
      algorithm: "kruskal",
      size: "large",
      preset: "tree",
      graph: tree,
      racers: ["kruskal", "topo"],
    });
  });

  it("puts every setting it shares in its link, so editing it changes the link", () => {
    const changes = [
      within("graphs", { graph: makeGraph("grid", "large", false, seededRandom(2)) }),
      within("graphs", { preset: "dag" }),
    ];
    for (const change of changes) {
      const state = stateFor("graphs", "single", false);
      expect(engines.graphs.search(change(state))).not.toBe(engines.graphs.search(state));
    }
  });

  describe("url state", () => {
    it("round-trips a graph page", () => {
      const graph = {
        graph: "AQEC_-9",
        size: "large" as const,
        preset: "tree" as const,
      };
      const query = graphsLink.write(graph, "1x");
      expect(readLocation(routePath({ module: "graphs", page: "algorithm", algorithm: "topo" }), query)).toMatchObject({
        module: "graphs",
        link: { algorithm: "topo", params: graph },
      });
      // Racers aren't written any more (no race page), but an old link that has them still reads.
      expect(readLocation("/learn/topological-sort", "?race=kruskal,topo").link.params).toEqual({ racers: ["kruskal", "topo"] });
      // Concept pages have no start page of their own: /learn isn't a page.
      expect(routePath({ module: "graphs", page: "start" })).toBe("/learn/kruskal");
    });
  });
});
