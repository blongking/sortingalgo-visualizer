import { localized } from "@/i18n";
import type { ModuleManifest } from "@/routes";
import { graphAlgorithms } from "./algorithms";
import type { GraphAlgorithm } from "./types";

const text = localized({
  en: {
    title: "Graphs",
    summary: "Kruskal's minimum spanning tree and Kahn's topological sort, on nodes and edges you rearrange.",
    count: (n: number) => (n === 1 ? "1 algorithm" : `${n} algorithms`),
    moduleTitle: "Kruskal and Topological Sort, Step by Step on an Editable Graph",
    moduleDescription:
      "Run Kruskal's algorithm and topological sort on a graph you can drag and rewire, with the edge list, the ready list and each node's label updating as they go.",
    algorithmTitle: (name: string) => `${name} on a Graph, Visualized`,
    algorithmDescription: (title: string, structure: string) =>
      `${title}, one step at a time: move and rewire the nodes yourself, then follow the ${structure.toLowerCase()} and the pseudocode as it runs.`,
    section: "Graphs",
    onAGraph: (title: string) => `${title} on a graph`,
    about: "About graph algorithms",
  },
  es: {
    title: "Grafos",
    summary: "El árbol de expansión mínima de Kruskal y el orden topológico de Kahn en un grafo editable.",
    count: (n) => (n === 1 ? "1 algoritmo" : `${n} algoritmos`),
    moduleTitle: "Kruskal y orden topológico en vivo: edita el grafo y míralos avanzar",
    moduleDescription:
      "Ejecuta el algoritmo de Kruskal y el orden topológico en un grafo que puedes arrastrar y reconectar, con la lista de aristas, la lista de listos y la etiqueta de cada nodo al día.",
    algorithmTitle: (name) => `${name} en un grafo, visualizado`,
    algorithmDescription: (title, structure) =>
      `${title}, paso a paso en un grafo editable: mueve y reconecta nodos, y sigue la estructura (${structure.toLowerCase()}) y el pseudocódigo mientras avanza.`,
    section: "Grafos",
    onAGraph: (title) => `${title} en un grafo`,
    about: "Sobre los algoritmos de grafos",
  },
});

/** Graphs' pages, what search engines and hints say on them, and its landing card. */
export const graphsManifest = {
  pages: {
    base: "/learn",
    slugs: {
      kruskal: "kruskal",
      topo: "topological-sort",
    },
    start: false,
    race: false,
  },
  translated: true,
  landing: { title: text.title, summary: text.summary, count: text.count(Object.keys(graphAlgorithms).length) },
  seo: {
    section: text.section,
    start: { title: text.moduleTitle, description: text.moduleDescription },
    algorithm: (algorithm: GraphAlgorithm) => {
      const { title, short, structure, named } = graphAlgorithms[algorithm];
      // Acronyms people search for (BFS, DFS) go in brackets; other short names don't.
      const name = /^[A-Z]{2,4}$/.test(short) ? `${title} (${short})` : title;
      return {
        title: text.algorithmTitle(name),
        description: text.algorithmDescription(named, structure),
        crumb: text.onAGraph(title),
      };
    },
  },
  hints: {
    start: text.about,
    works: (algorithm: GraphAlgorithm) => graphAlgorithms[algorithm].named,
  },
  example: {
    algorithm: "kruskal",
    search:
      "?graph=ArQQAACSLU9ksGTVZB6bQ5uAm7CbyZvhmx7SNtJP0mfSgNKY0g8AAQUAAgkAAwMBBAgBBQcBBgYCBwEDCAUDCQMECgkFCwMFDAcGDQcGDgMGDwE&nodes=large&layout=tree&speed=2x",
  },
} as const satisfies ModuleManifest<GraphAlgorithm>;
