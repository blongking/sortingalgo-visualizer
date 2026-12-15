import { Explanation, Section } from "@/components/Article";
import { articleText } from "@/components/articleText";
import { PageLink } from "@/components/PageLink";
import { localized } from "@/i18n";
import type { Nav } from "@/modules/types";
import { graphAlgorithms } from "./algorithms";
import { graphPseudocode } from "./searches";
import type { GraphAlgorithm } from "./types";

const graphText = localized({
  en: {
    badge: {
      distance: "Its distance from the start",
      order: "When it was visited",
      key: "The cheapest edge that would add it to the tree",
      group: "The group it's in, named by one of its nodes",
      indegree: "Its remaining in-degree, then its position once placed",
    },
    moduleTitle: "Graph algorithms",
    moduleIntro:
      "Two graph algorithms that turn up far beyond graph theory: Kruskal's minimum spanning tree, the cheapest way to wire every node together, and topological sort, the order that respects every dependency.",
    all: "All graph algorithms",
    makeYourOwn: "Make your own",
    makeIntro:
      "Reshape the graph yourself: drag a node to move it, tap one node and then another to add or remove the edge between them, double-tap to choose the start. Presets give you a network, a tree, a grid or a DAG.",
    keepsIn: "Keeps the nodes to visit in",
    badgeRow: "The badge on each node",
    usesWeights: "Uses edge weights",
    cheapestRoute: "Yes: the cheapest route, not the fewest edges",
    sameEdge: "No: every edge counts the same",
    time: "Time",
    atAGlance: "At a glance",
    compare: "Compare",
    runAnother: "Run another algorithm on the same graph:",
  },
  es: {
    badge: {
      distance: "Su distancia desde el inicio",
      order: "Cuándo se visitó",
      key: "La arista más barata que lo sumaría al árbol",
      group: "El grupo en el que está, con el nombre de uno de sus nodos",
      indegree: "Su grado de entrada restante y, una vez ubicado, su posición",
    },
    moduleTitle: "Algoritmos de grafos",
    moduleIntro:
      "Dos algoritmos de grafos que aparecen mucho más allá de la teoría de grafos: el árbol de expansión mínima de Kruskal, la forma más barata de conectar todos los nodos, y el orden topológico, el orden que respeta cada dependencia.",
    all: "Todos los algoritmos de grafos",
    makeYourOwn: "Arma el tuyo",
    makeIntro:
      "Cambia el grafo tú mismo: arrastra un nodo para moverlo, toca un nodo y después otro para agregar o quitar la arista entre ellos, y toca dos veces para elegir el inicio. Los ajustes listos traen una red, un árbol, una malla o un DAG.",
    keepsIn: "Guarda los nodos por visitar en",
    badgeRow: "La etiqueta de cada nodo",
    usesWeights: "Usa el peso de las aristas",
    cheapestRoute: "Sí: la ruta más barata, no la de menos aristas",
    sameEdge: "No: todas las aristas cuentan igual",
    time: "Tiempo",
    atAGlance: "De un vistazo",
    compare: "Compara",
    runAnother: "Ejecuta otro algoritmo en el mismo grafo:",
  },
});

const graphOrder = Object.keys(graphAlgorithms) as GraphAlgorithm[];

const BADGE_MEANING = graphText.badge;

/** The graph algorithms, linking to their pages. */
const GraphIndex = ({ current, onNavigate }: { current?: GraphAlgorithm; onNavigate?: Nav["onNavigate"] }) => (
  <ul className="tap-rows flex flex-wrap gap-x-6 gap-y-2">
    {graphOrder.map((algorithm) => (
      <li key={algorithm}>
        {algorithm === current ? (
          <span className="font-semibold">{graphAlgorithms[algorithm].title}</span>
        ) : (
          <PageLink to={{ module: "graphs", page: "algorithm", algorithm }} onNavigate={onNavigate}>
            {graphAlgorithms[algorithm].title}
          </PageLink>
        )}
      </li>
    ))}
  </ul>
);

export const GraphsArticle = ({ onNavigate }: { onNavigate?: Nav["onNavigate"] }) => (
  <>
    <header className="flex flex-col gap-3">
      <h1 className="text-display font-semibold">{graphText.moduleTitle}</h1>
      <p className="text-lg text-foreground/80">{graphText.moduleIntro}</p>
    </header>
    <Section title={graphText.all}>
      <ul className="tap-rows flex flex-col divide-y divide-edge">
        {graphOrder.map((algorithm) => (
          <li key={algorithm} className="flex flex-col gap-1 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <PageLink to={{ module: "graphs", page: "algorithm", algorithm }} onNavigate={onNavigate}>
                {graphAlgorithms[algorithm].title}
              </PageLink>
              <span className="font-mono text-xs text-foreground/60">{graphAlgorithms[algorithm].structure}</span>
            </div>
            <p className="text-sm text-foreground/75">{graphAlgorithms[algorithm].shortDescription}</p>
          </li>
        ))}
      </ul>
    </Section>
    <Explanation title={graphText.makeYourOwn}>
      <p className="leading-relaxed text-foreground/80">{graphText.makeIntro}</p>
    </Explanation>
  </>
);

export const GraphArticle = ({ algorithm, onNavigate }: { algorithm: GraphAlgorithm; onNavigate?: Nav["onNavigate"] }) => {
  const { title, shortDescription, longDescription, structure, label, weighted, timeComplexity } =
    graphAlgorithms[algorithm];
  const rows: [string, string][] = [
    [graphText.keepsIn, structure],
    [graphText.badgeRow, BADGE_MEANING[label]],
    [graphText.usesWeights, weighted ? graphText.cheapestRoute : graphText.sameEdge],
    [graphText.time, timeComplexity],
  ];
  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-display font-semibold">{title}</h1>
        <p className="text-lg text-foreground/80">{shortDescription}</p>
      </header>
      <Explanation title={articleText.howItWorks(graphAlgorithms[algorithm].named)}>
        <p className="leading-relaxed text-foreground/80">{longDescription}</p>
      </Explanation>
      <Section title={graphText.atAGlance}>
        <table className="w-full max-w-lg text-sm">
          <tbody>
            {rows.map(([name, value]) => (
              <tr key={name} className="border-b border-edge last:border-0">
                <th scope="row" className="py-2.5 pr-6 text-left align-top font-normal text-foreground/70">
                  {name}
                </th>
                <td className="py-2.5">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
      <Explanation title={articleText.pseudocode}>
        <pre className="overflow-x-auto rounded-2xl border border-edge bg-surface p-5 font-mono text-[13px] leading-6">
          {graphPseudocode[algorithm].join("\n")}
        </pre>
      </Explanation>
      <Section title={graphText.compare}>
        <p className="leading-relaxed text-foreground/80">{graphText.runAnother}</p>
        <GraphIndex current={algorithm} onNavigate={onNavigate} />
      </Section>
    </>
  );
};


