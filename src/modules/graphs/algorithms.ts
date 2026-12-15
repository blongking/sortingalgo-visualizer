import { localized } from "@/i18n";
import type { GraphAlgorithm } from "./types";

type GraphAlgorithmText = {
  title: string;
  /** How the name reads mid-sentence ("How … works"), when that differs from the title. */
  named?: string;
  /** Short name for tight spots (pickers on phones). */
  short: string;
  shortDescription: string;
  longDescription: string;
  /** What it keeps the nodes to visit in, as the strip under the graph calls it. */
  structure: string;
};

type GraphAlgorithmData = {
  /**
   * What the badge on each node says: its distance from the start, when it was
   * visited, the cheapest edge that would add it to the tree, which group it's
   * in, or how many edges still come into it (then where it was placed).
   */
  label: "distance" | "order" | "key" | "group" | "indegree";
  /** Uses edge weights (shows them on the edges). */
  weighted: boolean;
  timeComplexity: string;
};

type GraphAlgorithmDetails = GraphAlgorithmText & GraphAlgorithmData & { named: string };

// Key order is the order shown in the UI.
const data: Record<GraphAlgorithm, GraphAlgorithmData> = {
  kruskal: { label: "group", weighted: true, timeComplexity: "O(E log E)" },
  topo: { label: "indegree", weighted: false, timeComplexity: "O(V + E)" },
};

const text = localized<Record<GraphAlgorithm, GraphAlgorithmText>>({
  en: {
    kruskal: {
      title: "Kruskal's Algorithm",
      short: "Kruskal",
      shortDescription: "Sorts every edge by weight and adds the lightest one that doesn't close a cycle, until the forest of single nodes has merged into one minimum spanning tree.",
      longDescription: "Joseph Kruskal described it in 1956. The goal is a minimum spanning tree: the cheapest set of edges that still connects every node. Kruskal's greedy rule is to sort all edges from lightest to heaviest and consider them in that order. At the start each node is its own one-node tree. An edge joining two different trees is accepted, merging them; an edge whose endpoints already share a tree would form a cycle, so it is rejected. A union-find (disjoint-set) structure answers “same tree?” in nearly constant time, which leaves the initial sort as the main cost, O(E log E). The run stops once V − 1 edges are accepted. If several edges share a weight the tree may differ from Prim's, but its total weight is always the same.",
      structure: "Edges, lightest first",
    },
    topo: {
      title: "Topological Sort",
      short: "Topo sort",
      shortDescription: "Lines up a DAG's nodes so each one comes after everything it depends on. Kahn's method peels off nodes with no incoming edges, one wave at a time.",
      longDescription: "Any schedule with dependencies needs this: a course after its prerequisites, a build step after the files it compiles, a spreadsheet cell after the cells it reads. This page runs Kahn's algorithm (1962). It first counts each node's in-degree, the number of edges arriving at it. Every node with in-degree zero depends on nothing, so it goes into a ready list. Repeatedly take a node from that list, append it to the output, and delete its outgoing edges, decrementing each target's in-degree; any target that drops to zero joins the ready list. If the list runs dry while nodes remain, those nodes sit on a cycle and no valid order exists, which makes this a cycle detector too. Each node and edge is handled once, so it runs in O(V + E). On an undirected graph this page points each edge from the earlier letter to the later one.",
      structure: "Ready list",
    },
  },
  es: {
    kruskal: {
      title: "Algoritmo de Kruskal",
      named: "el algoritmo de Kruskal",
      short: "Kruskal",
      shortDescription: "Ordena todas las aristas por peso y agrega la más liviana que no cierre un ciclo, hasta que el bosque de nodos sueltos se funde en un solo árbol de expansión mínima.",
      longDescription: "Joseph Kruskal lo describió en 1956. El objetivo es un árbol de expansión mínima: el conjunto de aristas más barato que todavía conecta todos los nodos. La regla voraz de Kruskal es ordenar todas las aristas de la más liviana a la más pesada y revisarlas en ese orden. Al principio cada nodo es su propio árbol de un nodo. Una arista que une dos árboles distintos se acepta y los fusiona; una arista cuyos extremos ya comparten árbol formaría un ciclo, así que se rechaza. Una estructura union-find (conjuntos disjuntos) responde “¿mismo árbol?” en tiempo casi constante, y eso deja al ordenamiento inicial como el costo principal, O(E log E). La ejecución termina cuando acepta V − 1 aristas. Si varias aristas tienen el mismo peso, el árbol puede ser distinto del de Prim, pero su peso total siempre es el mismo.",
      structure: "Aristas, la más liviana primero",
    },
    topo: {
      title: "Orden topológico",
      named: "el orden topológico",
      short: "Topológico",
      shortDescription: "Pone en fila los nodos de un DAG para que cada uno quede después de todo aquello de lo que depende. Kahn va quitando, ola tras ola, los nodos sin aristas entrantes.",
      longDescription: "Cualquier calendario con dependencias lo necesita: una materia después de sus correlativas, un paso de compilación después de los archivos que compila, una celda de planilla después de las celdas que lee. Esta página ejecuta el algoritmo de Kahn (1962). Primero cuenta el grado de entrada de cada nodo, la cantidad de aristas que llegan a él. Cada nodo con grado de entrada cero no depende de nada, así que entra a una lista de listos. Una y otra vez se toma un nodo de esa lista, se agrega a la salida y se borran sus aristas salientes, restando uno al grado de entrada de cada destino; todo destino que llega a cero se suma a la lista de listos. Si la lista se vacía y todavía quedan nodos, esos nodos están en un ciclo y no existe un orden válido, así que también sirve para detectar ciclos. Cada nodo y cada arista se procesan una vez, así que tarda O(V + E). En un grafo no dirigido, esta página orienta cada arista de la letra anterior a la posterior.",
      structure: "Lista de listos",
    },
  },
});

export const graphAlgorithms = Object.fromEntries(
  (Object.keys(data) as GraphAlgorithm[]).map((id) => [id, { ...text[id], ...data[id], named: text[id].named ?? text[id].title }])
) as Record<GraphAlgorithm, GraphAlgorithmDetails>;

